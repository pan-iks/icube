import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
} from 'react'
import { Box3 } from 'three'
import { SceneStoreProvider, useSceneStore } from '../store/scene.store'
import type {
  SceneConfig,
  SceneObjectConfig,
  Vec3,
  ObjectSelectEvent,
  ObjectHoverEvent,
  CameraChangeEvent,
  AnimationLifecycleEvent,
  CmdAnimateDetail,
  CmdCameraDetail,
  CmdUpdateObjectDetail,
  CmdUpdateConfigDetail,
  CmdUpdateModuleDetail,
  ModuleConfigs,
  CmdSetControlsDetail,
  CmdSetCameraDetail,
  ModelErrorDetail,
} from '../types/config'
import type { IcubeModule } from '../modules/types'
import { SceneCanvas } from './SceneCanvas'

// ─── Public imperative handle ──────────────────────────────────────────────────

export interface SceneConfiguratorHandle {
  select(id: string | null): void
  update(patch: Partial<SceneConfig>): void
  updateObject(id: string, patch: Partial<SceneObjectConfig>): void
  /** Merge settings of a module (config.modules[id]); null turns the module off */
  updateModule<K extends keyof ModuleConfigs>(id: K, patch: Partial<ModuleConfigs[K]> | null): void
  setControls(id: string | null): void
  /** Switch to a camera scene object by id; null returns to config.camera */
  setCamera(id: string | null): void
  /** Animate the camera to a new position/target — same options as icube:cmd:camera */
  flyTo(detail: CmdCameraDetail): void
  reset(): void
  /**
   * Measures an object's own visual content (NOT its children) in its natural local
   * frame — the same units `pivot` is authored in — so e.g. an editor can offer "snap
   * pivot to bottom/center/top" presets. Returns null if the object isn't mounted, has
   * no content of its own (camera/group), or content hasn't finished loading yet
   * (model/text still async) — the caller should let the user retry in that case.
   */
  getObjectBounds(id: string): { min: Vec3; max: Vec3 } | null
}

// ─── Inner component (has store access) ───────────────────────────────────────

interface InnerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  grid?: boolean
  modules?: IcubeModule[]
  onObjectSelect?: (e: ObjectSelectEvent) => void
  onObjectHover?: (e: ObjectHoverEvent) => void
  onCameraChange?: (e: CameraChangeEvent) => void
  onAnimationEvent?: (e: AnimationLifecycleEvent) => void
  onReady?: () => void
  onLoading?: (isLoading: boolean, progress: number) => void
  onError?: (detail: ModelErrorDetail) => void
  imperativeRef: React.Ref<SceneConfiguratorHandle>
}

function SceneConfiguratorInner({
  containerRef,
  grid,
  modules,
  onObjectSelect,
  onObjectHover,
  onCameraChange,
  onAnimationEvent,
  onReady,
  onLoading,
  onError,
  imperativeRef,
}: InnerProps) {
  const setSelected = useSceneStore((s) => s.setSelected)
  const objectsMap = useSceneStore((s) => s.objectsMap)
  const patchConfig = useSceneStore((s) => s.patchConfig)
  const patchObject = useSceneStore((s) => s.patchObject)
  const patchModule = useSceneStore((s) => s.patchModule)
  const setActiveControls = useSceneStore((s) => s.setActiveControls)
  const setActiveCamera = useSceneStore((s) => s.setActiveCamera)
  const setContainerEl = useSceneStore((s) => s.setContainerEl)
  const resetConfig = useSceneStore((s) => s.resetConfig)
  const objectRefs = useSceneStore((s) => s.objectRefs)

  // Capture initial camera + controls at mount — used by the reset handler to fly back
  const initialCameraRef = useRef(useSceneStore((s) => s.config.camera))
  const initialControlsRef = useRef(useSceneStore((s) => s.activeControlsId))

  // Expose imperative API
  useImperativeHandle(
    imperativeRef,
    () => ({
      select: (id) => setSelected(id),
      update: (patch) => patchConfig(patch),
      updateObject: (id, patch) => patchObject(id, patch),
      updateModule: (id, patch) => patchModule(id, patch),
      setControls: (id) => setActiveControls(id),
      setCamera: (id) => setActiveCamera(id),
      flyTo: (detail) => {
        containerRef.current?.dispatchEvent(new CustomEvent('icube:internal:camera', { detail }))
      },
      reset: () => resetConfig(),
      getObjectBounds: (id) => {
        const outer = objectRefs.get(id)
        const content = outer?.getObjectByName('icube-pivot-content')
        if (!content) return null
        content.updateWorldMatrix(true, true)
        const box = new Box3().setFromObject(content)
        if (box.isEmpty()) return null
        // Back out content's own matrixWorld (ancestors + this object's TRS + its pivot
        // shift) — what's left is the box in the content's natural, pivot-independent frame.
        box.applyMatrix4(content.matrixWorld.clone().invert())
        return {
          min: [box.min.x, box.min.y, box.min.z],
          max: [box.max.x, box.max.y, box.max.z],
        }
      },
    }),
    [containerRef, setSelected, patchConfig, patchObject, patchModule, setActiveControls, setActiveCamera, resetConfig, objectRefs],
  )

  // Listen for incoming DOM command events on the container element
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const onSelect = (e: CustomEvent<{ id: string | null }>) => {
      setSelected(e.detail.id)
    }
    const onAnimate = (e: CustomEvent<CmdAnimateDetail>) => {
      el.dispatchEvent(
        new CustomEvent('icube:internal:animate', { detail: e.detail }),
      )
    }
    const onCamera = (e: CustomEvent<CmdCameraDetail>) => {
      el.dispatchEvent(
        new CustomEvent('icube:internal:camera', { detail: e.detail }),
      )
    }
    const onUpdateObject = (e: CustomEvent<CmdUpdateObjectDetail>) => {
      const { id, ...patch } = e.detail
      patchObject(id, patch as Partial<SceneObjectConfig>)
    }
    const onUpdateConfig = (e: CustomEvent<CmdUpdateConfigDetail>) => {
      patchConfig(e.detail)
    }
    const onUpdateModule = (e: CustomEvent<CmdUpdateModuleDetail>) => {
      patchModule(e.detail.id, e.detail.patch)
    }
    const onSetControls = (e: CustomEvent<CmdSetControlsDetail>) => {
      setActiveControls(e.detail.id)
    }
    const onSetCamera = (e: CustomEvent<CmdSetCameraDetail>) => {
      setActiveCamera(e.detail.id)
    }
    const onReset = () => {
      resetConfig()
      const cam = initialCameraRef.current
      el.dispatchEvent(
        new CustomEvent('icube:internal:camera', {
          detail: {
            position: cam.position,
            target: cam.target ?? ([0, 0, 0] as [number, number, number]),
            duration: 0.8,
            // undefined → CameraController defaults to 'orbit'; named ID → exact preset
            controls: initialControlsRef.current ?? undefined,
          },
        }),
      )
    }

    el.addEventListener('icube:cmd:select', onSelect as EventListener)
    el.addEventListener('icube:cmd:animate', onAnimate as EventListener)
    el.addEventListener('icube:cmd:camera', onCamera as EventListener)
    el.addEventListener('icube:cmd:update-object', onUpdateObject as EventListener)
    el.addEventListener('icube:cmd:update-config', onUpdateConfig as EventListener)
    el.addEventListener('icube:cmd:update-module', onUpdateModule as EventListener)
    el.addEventListener('icube:cmd:set-controls', onSetControls as EventListener)
    el.addEventListener('icube:cmd:set-camera', onSetCamera as EventListener)
    el.addEventListener('icube:cmd:reset', onReset)

    return () => {
      el.removeEventListener('icube:cmd:select', onSelect as EventListener)
      el.removeEventListener('icube:cmd:animate', onAnimate as EventListener)
      el.removeEventListener('icube:cmd:camera', onCamera as EventListener)
      el.removeEventListener('icube:cmd:update-object', onUpdateObject as EventListener)
      el.removeEventListener('icube:cmd:update-config', onUpdateConfig as EventListener)
      el.removeEventListener('icube:cmd:update-module', onUpdateModule as EventListener)
      el.removeEventListener('icube:cmd:set-controls', onSetControls as EventListener)
      el.removeEventListener('icube:cmd:set-camera', onSetCamera as EventListener)
      el.removeEventListener('icube:cmd:reset', onReset)
    }
  }, [containerRef, setSelected, patchConfig, patchObject, patchModule, setActiveControls, setActiveCamera, resetConfig])

  // Register container element in store so SceneObject can dispatch custom events on it
  useEffect(() => {
    setContainerEl(containerRef.current)
    return () => setContainerEl(null)
  }, [containerRef, setContainerEl])

  // Fire icube:ready on mount
  useEffect(() => {
    const el = containerRef.current
    onReady?.()
    el?.dispatchEvent(new CustomEvent('icube:ready', { detail: {} }))
  }, [containerRef, onReady])

  // Forward model errors as callback (DOM event is dispatched by SceneObject directly)
  useEffect(() => {
    const el = containerRef.current
    if (!el || !onError) return
    const onModelError = (e: CustomEvent<ModelErrorDetail>) => onError(e.detail)
    el.addEventListener('icube:error', onModelError as EventListener)
    return () => el.removeEventListener('icube:error', onModelError as EventListener)
  }, [containerRef, onError])

  // Forward animation lifecycle as callback (DOM event is dispatched by AnimationController directly)
  useEffect(() => {
    const el = containerRef.current
    if (!el || !onAnimationEvent) return
    const onAnimation = (e: CustomEvent<AnimationLifecycleEvent>) => onAnimationEvent(e.detail)
    el.addEventListener('icube:animation', onAnimation as EventListener)
    return () => el.removeEventListener('icube:animation', onAnimation as EventListener)
  }, [containerRef, onAnimationEvent])

  // Forward loading state as callback + DOM event
  const isLoading = useSceneStore((s) => s.isLoading)
  const loadingProgress = useSceneStore((s) => s.loadingProgress)
  useEffect(() => {
    onLoading?.(isLoading, loadingProgress)
    containerRef.current?.dispatchEvent(
      new CustomEvent('icube:loading', {
        bubbles: true,
        detail: { isLoading, progress: loadingProgress },
      }),
    )
  }, [isLoading, loadingProgress, onLoading, containerRef])

  // Forward select/hover events outward as both callbacks and DOM events
  const handleSelect = (event: ObjectSelectEvent) => {
    onObjectSelect?.(event)
    containerRef.current?.dispatchEvent(
      new CustomEvent('icube:select', { detail: event, bubbles: true }),
    )
  }

  const handleHover = (event: ObjectHoverEvent) => {
    onObjectHover?.(event)
    containerRef.current?.dispatchEvent(
      new CustomEvent('icube:hover', { detail: event, bubbles: true }),
    )
  }

  // Sync selectedId → dispatch icube:select
  const selectedId = useSceneStore((s) => s.selectedId)
  const prevSelectedRef = useRef<string | null>(null)
  useEffect(() => {
    if (selectedId === prevSelectedRef.current) return
    prevSelectedRef.current = selectedId
    handleSelect({
      objectId: selectedId,
      objectConfig: selectedId ? objectsMap[selectedId] : undefined,
    })
  })

  const hoveredId = useSceneStore((s) => s.hoveredId)
  const prevHoveredRef = useRef<string | null>(null)
  useEffect(() => {
    if (hoveredId === prevHoveredRef.current) return
    prevHoveredRef.current = hoveredId
    handleHover({
      objectId: hoveredId,
      objectConfig: hoveredId ? objectsMap[hoveredId] : undefined,
    })
  })

  // Sync activeCameraId → dispatch icube:camera. Catches EVERY switch source: the
  // icube:cmd:set-camera event, the imperative/vanilla setCamera() call, and an object's
  // declarative `interactions` setCamera action — the store is the single source of truth.
  const activeCameraId = useSceneStore((s) => s.activeCameraId)
  const prevCameraRef = useRef<string | null>(null)
  const cameraInitRef = useRef(false)
  useEffect(() => {
    // Skip the very first run — this fires the initial value (usually null) as a "change"
    // even when config.activeCamera set it intentionally; that's not a switch, it's the start.
    if (!cameraInitRef.current) {
      cameraInitRef.current = true
      prevCameraRef.current = activeCameraId
      return
    }
    if (activeCameraId === prevCameraRef.current) return
    prevCameraRef.current = activeCameraId
    const event: CameraChangeEvent = { cameraId: activeCameraId }
    onCameraChange?.(event)
    containerRef.current?.dispatchEvent(
      new CustomEvent('icube:camera', { detail: event, bubbles: true }),
    )
  })

  return <SceneCanvas containerRef={containerRef} grid={grid} modules={modules} />
}

// ─── Public component ──────────────────────────────────────────────────────────

export interface SceneConfiguratorProps {
  config: SceneConfig
  /**
   * Show a floor grid overlay — a rendering/authoring aid (e.g. for an editor), not scene
   * content: it's a prop of this component, not a SceneConfig field, so it's never
   * exported/serialized along with the scene. Default: false.
   */
  grid?: boolean
  /** Optional modules, e.g. `[daylight]` from 'icube/modules/daylight'; settings are in config.modules */
  modules?: IcubeModule[]
  onObjectSelect?: (e: ObjectSelectEvent) => void
  onObjectHover?: (e: ObjectHoverEvent) => void
  /** Called whenever the active camera changes — cmd event, setCamera(), or a declarative interactions setCamera action */
  onCameraChange?: (e: CameraChangeEvent) => void
  /** Called on every animations[] timeline start/complete/repeat/reverseComplete. */
  onAnimationEvent?: (e: AnimationLifecycleEvent) => void
  onReady?: () => void
  /** Called whenever loading state changes. progress is 0–100. */
  onLoading?: (isLoading: boolean, progress: number) => void
  /** Called when a model fails to load (bad URL, network error, parse error). */
  onError?: (detail: ModelErrorDetail) => void
  className?: string
  style?: CSSProperties
}

export const SceneConfigurator = forwardRef<
  SceneConfiguratorHandle,
  SceneConfiguratorProps
>(function SceneConfigurator(
  {
    config,
    grid,
    modules,
    onObjectSelect,
    onObjectHover,
    onCameraChange,
    onAnimationEvent,
    onReady,
    onLoading,
    onError,
    className,
    style,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null)

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: '100%', height: '100%', ...style }}
    >
      <SceneStoreProvider config={config}>
        <SceneConfiguratorInner
          containerRef={containerRef}
          grid={grid}
          modules={modules}
          onObjectSelect={onObjectSelect}
          onObjectHover={onObjectHover}
          onCameraChange={onCameraChange}
          onAnimationEvent={onAnimationEvent}
          onReady={onReady}
          onLoading={onLoading}
          onError={onError}
          imperativeRef={ref}
        />
      </SceneStoreProvider>
    </div>
  )
})
