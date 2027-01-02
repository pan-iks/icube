import { createRef, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { SceneConfigurator, type SceneConfiguratorHandle } from './components/SceneConfigurator'
import type {
  SceneConfig,
  SceneObjectConfig,
  ObjectSelectEvent,
  ObjectHoverEvent,
  CameraChangeEvent,
  AnimationLifecycleEvent,
  ModelErrorDetail,
  FogConfig,
  LightConfig,
  ConfigValidation,
  DanglingChildRef,
  ModuleConfigs,
} from './types/config'
import type { IcubeModule } from './modules/types'

export { validateConfig } from './utils/config.normalize'
export type {
  SceneConfig,
  SceneObjectConfig,
  ObjectSelectEvent,
  ObjectHoverEvent,
  CameraChangeEvent,
  AnimationLifecycleEvent,
  ModelErrorDetail,
  FogConfig,
  LightConfig,
  ConfigValidation,
  DanglingChildRef,
  ModuleConfigs,
  IcubeModule,
}

// ─── Public API ────────────────────────────────────────────────────────────────

export interface MountOptions {
  /** SceneConfig object or URL string pointing to a JSON config file */
  config: SceneConfig | string
  /** Optional modules, e.g. `[daylight]`; settings are in config.modules */
  modules?: IcubeModule[]
  onObjectSelect?: (e: ObjectSelectEvent) => void
  onObjectHover?: (e: ObjectHoverEvent) => void
  onCameraChange?: (e: CameraChangeEvent) => void
  onAnimationEvent?: (e: AnimationLifecycleEvent) => void
  onReady?: () => void
  onLoading?: (isLoading: boolean, progress: number) => void
  onError?: (detail: ModelErrorDetail) => void
}

export type IcubeEventType = 'select' | 'hover' | 'ready' | 'camera' | 'animation' | 'xr'

export interface IcubeInstance {
  /** Replace the whole config (triggers re-render, no remount) */
  update(patch: Partial<SceneConfig>): void
  /** Patch a single object's config */
  updateObject(id: string, patch: Partial<SceneObjectConfig>): void
  /** Merge settings of a module (config.modules[id]); null turns the module off */
  updateModule<K extends keyof ModuleConfigs>(id: K, patch: Partial<ModuleConfigs[K]> | null): void
  /** Programmatically select / deselect an object */
  select(id: string | null): void
  /** Switch controls preset by id (null = disable) */
  setControls(id: string | null): void
  /** Switch to a camera scene object by id; null returns to config.camera */
  setCamera(id: string | null): void
  /** Trigger an animation by ID */
  playAnimation(id: string): void
  pauseAnimation(id: string): void
  stopAnimation(id: string): void
  /** Reset the scene to the initial config (objects, fog, selection) and fly camera back */
  reset(): void
  /** Subscribe to icube events; returns an unsubscribe function */
  on(event: IcubeEventType, handler: (data: unknown) => void): () => void
  /** Destroy the scene and clean up */
  unmount(): void
}

// ─── mount ─────────────────────────────────────────────────────────────────────

export async function mount(
  element: HTMLElement,
  options: MountOptions,
): Promise<IcubeInstance> {
  // If config is a URL, fetch it first
  let config: SceneConfig
  if (typeof options.config === 'string') {
    const res = await fetch(options.config)
    if (!res.ok) throw new Error(`[icube] Failed to load config from ${options.config}`)
    config = (await res.json()) as SceneConfig
  } else {
    config = options.config
  }

  const handleRef = createRef<SceneConfiguratorHandle>()
  const root = createRoot(element)

  root.render(
    createElement(SceneConfigurator, {
      ref: handleRef,
      config,
      modules: options.modules,
      onObjectSelect: options.onObjectSelect,
      onObjectHover: options.onObjectHover,
      onCameraChange: options.onCameraChange,
      onAnimationEvent: options.onAnimationEvent,
      onReady: options.onReady,
      onLoading: options.onLoading,
      onError: options.onError,
    }),
  )

  // Commands must be dispatched on SceneConfigurator's own container div, not on the
  // mount element — events bubble up, so dispatching on the parent never reaches
  // listeners registered on the child container. By the time any instance method is
  // called (after mount() resolves), React has completed its initial render.
  const getContainer = (): HTMLElement =>
    (element.firstElementChild as HTMLElement | null) ?? element

  const dispatchCmd = (eventName: string, detail: unknown) => {
    getContainer().dispatchEvent(new CustomEvent(eventName, { detail, bubbles: true }))
  }

  const instance: IcubeInstance = {
    update: (patch) => dispatchCmd('icube:cmd:update-config', patch),
    updateObject: (id, patch) => dispatchCmd('icube:cmd:update-object', { id, ...patch }),
    updateModule: (id, patch) => dispatchCmd('icube:cmd:update-module', { id, patch }),
    select: (id) => dispatchCmd('icube:cmd:select', { id }),
    setControls: (id) => dispatchCmd('icube:cmd:set-controls', { id }),
    setCamera: (id) => dispatchCmd('icube:cmd:set-camera', { id }),
    playAnimation: (id) => dispatchCmd('icube:cmd:animate', { id, action: 'play' }),
    pauseAnimation: (id) => dispatchCmd('icube:cmd:animate', { id, action: 'pause' }),
    stopAnimation: (id) => dispatchCmd('icube:cmd:animate', { id, action: 'stop' }),
    reset: () => dispatchCmd('icube:cmd:reset', {}),

    on: (event, handler) => {
      const domEvent = `icube:${event}`
      const listener = (e: Event) => handler((e as CustomEvent).detail)
      element.addEventListener(domEvent, listener)
      return () => element.removeEventListener(domEvent, listener)
    },

    unmount: () => {
      root.unmount()
    },
  }

  return instance
}
