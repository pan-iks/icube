import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
} from 'react'
import { SceneStoreProvider, useSceneStore } from '../store/scene.store'
import type {
  SceneConfig,
  SceneObjectConfig,
  ObjectSelectEvent,
  ObjectHoverEvent,
  CmdAnimateDetail,
  CmdCameraDetail,
  CmdUpdateObjectDetail,
  CmdUpdateConfigDetail,
  CmdSetControlsDetail,
  ModelErrorDetail,
} from '../types/config'
import { SceneCanvas } from './SceneCanvas'

// ─── Public imperative handle ──────────────────────────────────────────────────

export interface SceneConfiguratorHandle {
  select(id: string | null): void
  update(patch: Partial<SceneConfig>): void
  updateObject(id: string, patch: Partial<SceneObjectConfig>): void
  setControls(id: string | null): void
  reset(): void
}

// ─── Inner component (has store access) ───────────────────────────────────────

interface InnerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  onObjectSelect?: (e: ObjectSelectEvent) => void
  onObjectHover?: (e: ObjectHoverEvent) => void
  onReady?: () => void
  onLoading?: (isLoading: boolean, progress: number) => void
  onError?: (detail: ModelErrorDetail) => void
  imperativeRef: React.Ref<SceneConfiguratorHandle>
}

function SceneConfiguratorInner({
  containerRef,
  onObjectSelect,
  onObjectHover,
  onReady,
  onLoading,
  onError,
  imperativeRef,
}: InnerProps) {
  const setSelected = useSceneStore((s) => s.setSelected)
  const objectsMap = useSceneStore((s) => s.objectsMap)
  const patchConfig = useSceneStore((s) => s.patchConfig)
  const patchObject = useSceneStore((s) => s.patchObject)
  const setActiveControls = useSceneStore((s) => s.setActiveControls)
  const setContainerEl = useSceneStore((s) => s.setContainerEl)
  const resetConfig = useSceneStore((s) => s.resetConfig)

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
      setControls: (id) => setActiveControls(id),
      reset: () => resetConfig(),
    }),
    [setSelected, patchConfig, patchObject, setActiveControls, resetConfig],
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
    const onSetControls = (e: CustomEvent<CmdSetControlsDetail>) => {
      setActiveControls(e.detail.id)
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
    el.addEventListener('icube:cmd:set-controls', onSetControls as EventListener)
    el.addEventListener('icube:cmd:reset', onReset)

    return () => {
      el.removeEventListener('icube:cmd:select', onSelect as EventListener)
      el.removeEventListener('icube:cmd:animate', onAnimate as EventListener)
      el.removeEventListener('icube:cmd:camera', onCamera as EventListener)
      el.removeEventListener('icube:cmd:update-object', onUpdateObject as EventListener)
      el.removeEventListener('icube:cmd:update-config', onUpdateConfig as EventListener)
      el.removeEventListener('icube:cmd:set-controls', onSetControls as EventListener)
      el.removeEventListener('icube:cmd:reset', onReset)
    }
  }, [containerRef, setSelected, patchConfig, patchObject, setActiveControls, resetConfig])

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

  return <SceneCanvas containerRef={containerRef} />
}

// ─── Public component ──────────────────────────────────────────────────────────

export interface SceneConfiguratorProps {
  config: SceneConfig
  onObjectSelect?: (e: ObjectSelectEvent) => void
  onObjectHover?: (e: ObjectHoverEvent) => void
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
  { config, onObjectSelect, onObjectHover, onReady, onLoading, onError, className, style },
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
          onObjectSelect={onObjectSelect}
          onObjectHover={onObjectHover}
          onReady={onReady}
          onLoading={onLoading}
          onError={onError}
          imperativeRef={ref}
        />
      </SceneStoreProvider>
    </div>
  )
})
