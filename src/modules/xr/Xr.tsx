import { useCallback, useEffect, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import type { CmdXrDetail, XrMode } from '../../types/config'
import { useSceneStore } from '../api'
import { showButtons, type XrButton } from './buttons'
import { hasQuickLook, openQuickLook } from './quickLook'
import { XrScene } from './XrScene'
import type { XrConfig, XrLabels } from './types'

const LABELS: XrLabels = {
  ar: 'AR',
  vr: 'VR',
  exit: 'Exit',
  move: 'Move',
  place: 'Point at the floor or a table and tap',
}

const isSupported = async (mode: XrMode) => {
  try {
    return (await navigator.xr?.isSessionSupported(`immersive-${mode}`)) ?? false
  } catch {
    return false // blocked by the permissions policy, e.g. in an iframe
  }
}

/** Starts and ends sessions; everything that happens during one is in XrScene */
export function Xr({ config }: { config: XrConfig }) {
  const get = useThree((s) => s.get)
  const containerEl = useSceneStore((s) => s.containerEl)
  const setPresenting = useSceneStore((s) => s.setPresenting)
  const [device, setDevice] = useState({ ar: false, vr: false })
  const [active, setActive] = useState<{ mode: XrMode; session: XRSession } | null>(null)
  const [quickLook] = useState(hasQuickLook)
  const [placing, setPlacing] = useState(false)
  const sessionRef = useRef<XRSession | null>(null)
  const startingRef = useRef(false)
  // Emulators of headsets move the canvas elsewhere during a session
  const [parent] = useState(() => get().gl.domElement.parentElement)
  const mountedRef = useRef(false)

  const usdz = typeof config.ar === 'object' ? config.ar.usdz : undefined
  /** Set when AR means the viewer of iOS instead of a session */
  const quickLookSrc = quickLook && !device.ar ? usdz : undefined
  const ar = (device.ar || !!quickLookSrc) && config.ar !== false
  const vr = device.vr && config.vr !== false
  const mode = active?.mode ?? null

  useEffect(() => {
    let current = true
    const detect = async () => {
      const [ar, vr] = await Promise.all([isSupported('ar'), isSupported('vr')])
      if (current) setDevice({ ar, vr })
    }
    void detect()
    // A headset was plugged in or out
    navigator.xr?.addEventListener('devicechange', detect)
    return () => {
      current = false
      navigator.xr?.removeEventListener('devicechange', detect)
    }
  }, [])

  const end = useCallback(() => {
    // Rejects when the session has ended by itself in the meantime
    sessionRef.current?.end().catch(() => {})
  }, [])

  // Browsers allow this only as a direct result of a click: nothing may be awaited before requestSession
  const start = useCallback(
    async (mode: XrMode) => {
      if (startingRef.current || sessionRef.current) return
      if (mode === 'ar' && quickLookSrc) return openQuickLook(quickLookSrc)
      if (!navigator.xr) {
        console.warn('[icube] xr: this browser has no WebXR (it also needs https)')
        return
      }
      startingRef.current = true
      const { gl } = get()
      try {
        const session = await navigator.xr.requestSession(
          `immersive-${mode}`,
          mode === 'ar'
            ? {
                optionalFeatures: ['hit-test', 'dom-overlay'],
                ...(containerEl && { domOverlay: { root: containerEl } }),
              }
            : { requiredFeatures: ['local-floor'] },
        )
        sessionRef.current = session
        session.addEventListener('end', () => {
          sessionRef.current = null
        })
        if (!mountedRef.current) return end()
        gl.xr.setReferenceSpaceType(mode === 'ar' ? 'local' : 'local-floor')
        // XrScene does it, for its own camera. Until that is there, Three would write the pose of
        // the viewer into the camera of the scene.
        gl.xr.cameraAutoUpdate = false
        await gl.xr.setSession(session)
        if (!mountedRef.current) return end()
        if (sessionRef.current !== session) return
        setPlacing(mode === 'ar')
        setPresenting(true)
        setActive({ mode, session })
      } catch (error) {
        console.warn(`[icube] xr: could not start ${mode.toUpperCase()}:`, error)
        gl.xr.cameraAutoUpdate = true
        end()
      } finally {
        startingRef.current = false
      }
    },
    [containerEl, end, get, quickLookSrc, setPresenting],
  )

  useEffect(() => {
    mountedRef.current = true
    const { gl } = get()
    // Three's own event: comes after it has put the renderer back
    const onEnd = () => {
      gl.xr.cameraAutoUpdate = true
      setActive(null)
      setPlacing(false)
      setPresenting(false)
    }
    gl.xr.addEventListener('sessionend', onEnd)
    return () => {
      mountedRef.current = false
      gl.xr.removeEventListener('sessionend', onEnd)
      setPresenting(false)
      end()
    }
  }, [end, get, setPresenting])

  useEffect(() => {
    if (!containerEl) return
    const onCommand = ({ detail }: CustomEvent<CmdXrDetail>) => {
      if (detail.mode) void start(detail.mode)
      else end()
    }
    containerEl.addEventListener('icube:cmd:xr', onCommand)
    return () => containerEl.removeEventListener('icube:cmd:xr', onCommand)
  }, [containerEl, end, start])

  useEffect(() => {
    containerEl?.dispatchEvent(new CustomEvent('icube:xr', { bubbles: true, detail: { mode, ar, vr } }))
  }, [containerEl, mode, ar, vr])

  const showBar = config.buttons !== false
  // By value: the settings are a new object after every patch
  const labels = JSON.stringify({ ...LABELS, ...config.labels })
  useEffect(() => {
    if (!showBar || !parent) return
    const text = JSON.parse(labels) as XrLabels
    const buttons: XrButton[] = []
    if (mode) {
      if (mode === 'ar' && !placing) buttons.push({ label: text.move, onClick: () => setPlacing(true) })
      buttons.push({ label: text.exit, onClick: end })
    } else {
      if (ar) buttons.push({ label: text.ar, onClick: () => void start('ar') })
      if (vr) buttons.push({ label: text.vr, onClick: () => void start('vr') })
    }
    if (!buttons.length) return
    return showButtons(parent, placing ? text.place : null, buttons)
  }, [parent, showBar, labels, mode, placing, ar, vr, start, end])

  if (!active) return null
  return (
    <XrScene
      session={active.session}
      mode={active.mode}
      ar={typeof config.ar === 'object' ? config.ar : {}}
      vr={typeof config.vr === 'object' ? config.vr : {}}
      placing={placing}
      onPlaced={() => setPlacing(false)}
    />
  )
}
