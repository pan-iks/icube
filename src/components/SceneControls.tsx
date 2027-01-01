import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { OrbitControls, TrackballControls, FlyControls } from '@react-three/drei'
import { useSceneStore } from '../store/scene.store'
import type {
  ControlsConfig,
  OrbitControlsConfig,
  TrackballControlsConfig,
  FlyControlsConfig,
} from '../types/config'

// Minimal duck-typed interface — avoids the three/examples import path fragility
interface OrbitLike {
  target: Vector3
  update(): void
}

/** Stable ID for a controls config — falls back to its type. */
function resolveId(c: ControlsConfig): string {
  return c.id ?? c.type ?? 'orbit'
}

/** Normalize controls field to always be an array. */
function toList(controls: ControlsConfig | ControlsConfig[] | undefined): ControlsConfig[] {
  if (!controls) return [{ type: 'orbit' }]
  return Array.isArray(controls) ? controls : [controls]
}

function Orbit({ cfg, enabled }: { cfg: OrbitControlsConfig; enabled: boolean }) {
  const orbitRef = useRef<OrbitLike>(null)
  const cameraTarget = useSceneStore((s) => s.cameraTarget)
  // Drei creates new controls, aimed at the origin, whenever the default camera changes –
  // that includes the start, when config.camera replaces the one from the Canvas
  const camera = useThree((s) => s.camera)

  // Sync animated cameraTarget → OrbitControls.target imperatively (no prop re-render)
  useEffect(() => {
    if (!orbitRef.current) return
    orbitRef.current.target.set(cameraTarget[0], cameraTarget[1], cameraTarget[2])
    orbitRef.current.update()
  }, [cameraTarget, camera])

  if (cfg.enabled === false) return null

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <OrbitControls ref={orbitRef as any}
      makeDefault
      enabled={enabled}
      enablePan={cfg.enablePan ?? true}
      enableZoom={cfg.enableZoom ?? true}
      minDistance={cfg.minDistance}
      maxDistance={cfg.maxDistance}
      minPolarAngle={cfg.minPolarAngle}
      maxPolarAngle={cfg.maxPolarAngle}
      autoRotate={cfg.autoRotate ?? false}
      autoRotateSpeed={cfg.autoRotateSpeed ?? 2}
      enableDamping={cfg.enableDamping ?? true}
      dampingFactor={cfg.dampingFactor ?? 0.05}
    />
  )
}

function Trackball({ cfg, enabled }: { cfg: TrackballControlsConfig; enabled: boolean }) {
  const trackballRef = useRef<OrbitLike>(null)
  const cameraTarget = useSceneStore((s) => s.cameraTarget)
  // Drei creates new controls, aimed at the origin, whenever the default camera changes –
  // that includes the start, when config.camera replaces the one from the Canvas
  const camera = useThree((s) => s.camera)

  // TrackballControls also has a .target pivot — keep it in sync with the animated
  // cameraTarget (e.g. after a camera fly-to) so it doesn't snap back on first drag.
  useEffect(() => {
    if (!trackballRef.current) return
    trackballRef.current.target.set(cameraTarget[0], cameraTarget[1], cameraTarget[2])
    trackballRef.current.update()
  }, [cameraTarget, camera])

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <TrackballControls ref={trackballRef as any}
      enabled={enabled}
      rotateSpeed={cfg.rotateSpeed ?? 1}
      zoomSpeed={cfg.zoomSpeed ?? 1.2}
      panSpeed={cfg.panSpeed ?? 0.8}
      noZoom={cfg.noZoom ?? false}
      noPan={cfg.noPan ?? false}
      staticMoving={cfg.staticMoving ?? false}
      dynamicDampingFactor={cfg.dynamicDampingFactor ?? 0.2}
    />
  )
}

function Fly({ cfg, enabled }: { cfg: FlyControlsConfig; enabled: boolean }) {
  // FlyControls has no `enabled` prop — unmount it while locked to pause interaction
  if (!enabled) return null
  return (
    <FlyControls
      movementSpeed={cfg.movementSpeed ?? 1}
      rollSpeed={cfg.rollSpeed ?? 0.005}
      dragToLook={cfg.dragToLook ?? true}
    />
  )
}

export function SceneControls() {
  const controls = useSceneStore((s) => s.config.controls)
  const activeControlsId = useSceneStore((s) => s.activeControlsId)
  const lockedTooltipId = useSceneStore((s) => s.lockedTooltipId)
  const cameraObjectActive = useSceneStore(
    (s) => s.activeCameraId !== null && s.objectsMap[s.activeCameraId]?.type === 'camera',
  )

  // Camera OBJECTS are authored viewpoints (parented/animated/config-positioned) — user
  // controls would fight their transform (OrbitControls writes camera.position directly,
  // in LOCAL space). Controls re-enable when switching back to the standalone camera.
  if (cameraObjectActive) return null

  const list = toList(controls)
  const defaultId = resolveId(list[0] ?? { type: 'orbit' })
  const currentId = activeControlsId ?? defaultId

  const active: ControlsConfig = list.find((c) => resolveId(c) === currentId) ?? list[0] ?? { type: 'orbit' }
  const type = active.type ?? 'orbit'
  const enabled = lockedTooltipId === null

  if (type === 'none') return null
  if (type === 'trackball') return <Trackball cfg={active as TrackballControlsConfig} enabled={enabled} />
  if (type === 'fly') return <Fly cfg={active as FlyControlsConfig} enabled={enabled} />

  return <Orbit cfg={active as OrbitControlsConfig} enabled={enabled} />
}
