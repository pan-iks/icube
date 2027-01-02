import { createContext, useContext, useRef, type ReactNode } from 'react'
import { createStore, useStore } from 'zustand'
import type { Object3D } from 'three'
import type { SceneConfig, SceneObjectConfig, ModelAsset, ModuleConfigs, Vec3 } from '../types/config'
import { normalizeObjects, normalizeAssets } from '../utils/config.normalize'

// ─── Store shape ───────────────────────────────────────────────────────────────

export interface SceneState {
  config: SceneConfig
  /** Flat map of all scene object instances */
  objectsMap: Record<string, SceneObjectConfig>
  /** Flat map of all assets (models), with modelType filled in */
  assetsMap: Record<string, ModelAsset>
  selectedId: string | null
  hoveredId: string | null
  /** Currently active controls preset ID (runtime state, independent of config) */
  activeControlsId: string | null
  /** Id of the active camera OBJECT (type 'camera'); null = the standalone config.camera */
  activeCameraId: string | null
  /**
   * ID of the object whose tooltip is currently hovered.
   * Non-null → controls are paused; tooltip stays visible even when 3D hover ends.
   */
  lockedTooltipId: string | null
  /** True while Three.js LoadingManager is active (models downloading) */
  isLoading: boolean
  /** Loading progress 0–100 */
  loadingProgress: number
  /** True during an AR/VR session (set by the xr module), when the device takes over rendering */
  isPresenting: boolean
  /** Three.js Object3D refs registered as objects mount */
  objectRefs: Map<string, Object3D>
  /** Container DOM element — set by SceneConfigurator, used to dispatch object events */
  containerEl: HTMLElement | null
  /**
   * Current camera look-at target — drives OrbitControls pivot.
   * Animated by CameraController via GSAP; initialized from config.camera.target.
   */
  cameraTarget: Vec3

  setSelected: (id: string | null) => void
  setHovered: (id: string | null) => void
  setActiveControls: (id: string | null) => void
  setActiveCamera: (id: string | null) => void
  setLockedTooltipId: (id: string | null) => void
  setLoadingState: (isLoading: boolean, progress: number) => void
  setPresenting: (isPresenting: boolean) => void
  setContainerEl: (el: HTMLElement | null) => void
  setCameraTarget: (target: Vec3) => void
  registerRef: (id: string, ref: Object3D) => void
  unregisterRef: (id: string) => void
  patchConfig: (patch: Partial<SceneConfig>) => void
  patchObject: (id: string, patch: Partial<SceneObjectConfig>) => void
  /** Merges settings of a module; null turns it off. Leaves the scene objects alone. */
  patchModule: <K extends keyof ModuleConfigs>(id: K, patch: Partial<ModuleConfigs[K]> | null) => void
  resetConfig: () => void
}

// ─── Store factory ─────────────────────────────────────────────────────────────

export type SceneStoreApi = ReturnType<typeof createSceneStore>

/**
 * Applies `patch` to the object with the given id anywhere in the (possibly nested) config
 * tree, returning a new node. Merges only the patch — inline children are preserved (unlike
 * writing back a normalized object, which would flatten `children` to bare id strings and
 * drop the nested definitions).
 */
function patchObjectInTree(
  obj: SceneObjectConfig,
  id: string,
  patch: Partial<SceneObjectConfig>,
): SceneObjectConfig {
  const self = obj.id === id ? ({ ...obj, ...patch } as SceneObjectConfig) : obj
  if (!self.children) return self
  return {
    ...self,
    children: self.children.map((child) =>
      typeof child === 'string' ? child : patchObjectInTree(child, id, patch),
    ),
  } as SceneObjectConfig
}

function createSceneStore(initialConfig: SceneConfig) {
  return createStore<SceneState>((set) => ({
    config: initialConfig,
    objectsMap: normalizeObjects(initialConfig),
    assetsMap: normalizeAssets(initialConfig),
    selectedId: null,
    hoveredId: null,
    activeControlsId: initialConfig.activeControls ?? null,
    activeCameraId: initialConfig.activeCamera ?? null,
    lockedTooltipId: null,
    isLoading: false,
    loadingProgress: 0,
    isPresenting: false,
    objectRefs: new Map(),
    containerEl: null,
    cameraTarget: initialConfig.camera.target ?? [0, 0, 0],

    setSelected: (id) => set({ selectedId: id }),
    setHovered: (id) => set({ hoveredId: id }),
    setActiveControls: (id) => set({ activeControlsId: id }),
    setActiveCamera: (id) => set({ activeCameraId: id }),
    setLockedTooltipId: (id) => set({ lockedTooltipId: id }),
    setLoadingState: (isLoading, progress) => set({ isLoading, loadingProgress: progress }),
    setPresenting: (isPresenting) => set({ isPresenting }),
    setContainerEl: (el) => set({ containerEl: el }),
    setCameraTarget: (target) => set({ cameraTarget: target }),

    registerRef: (id, ref) =>
      set((s) => {
        const next = new Map(s.objectRefs)
        next.set(id, ref)
        return { objectRefs: next }
      }),

    unregisterRef: (id) =>
      set((s) => {
        const next = new Map(s.objectRefs)
        next.delete(id)
        return { objectRefs: next }
      }),

    patchConfig: (patch) =>
      set((s) => {
        const next = { ...s.config, ...patch }
        return {
          config: next,
          objectsMap: normalizeObjects(next),
          assetsMap: normalizeAssets(next),
        }
      }),

    patchObject: (id, patch) =>
      set((s) => {
        const existing = s.objectsMap[id]
        if (!existing) return {}
        const merged = { ...existing, ...patch } as SceneObjectConfig
        // Write through to config.objects too — objectsMap is derived from it, so a later
        // patchConfig() (which re-normalizes) would otherwise discard this runtime change.
        // Walk the tree so nested objects are reached, and apply the raw patch (not the
        // normalized `merged`) so inline child definitions survive.
        return {
          objectsMap: { ...s.objectsMap, [id]: merged },
          config: {
            ...s.config,
            objects: (s.config.objects ?? []).map((o) => patchObjectInTree(o, id, patch)),
          },
        }
      }),

    // Unlike patchConfig this doesn't rebuild objectsMap, so it is cheap enough for sliders
    patchModule: (id, patch) =>
      set((s) => {
        const current = s.config.modules
        const next = patch === null ? undefined : { ...current?.[id], ...patch }
        return { config: { ...s.config, modules: { ...current, [id]: next } } }
      }),

    resetConfig: () =>
      set(() => ({
        config: initialConfig,
        objectsMap: normalizeObjects(initialConfig),
        assetsMap: normalizeAssets(initialConfig),
        selectedId: null,
        hoveredId: null,
        activeControlsId: initialConfig.activeControls ?? null,
        activeCameraId: initialConfig.activeCamera ?? null,
        cameraTarget: initialConfig.camera.target ?? [0, 0, 0],
      })),
  }))
}

// ─── React context ─────────────────────────────────────────────────────────────

const SceneStoreContext = createContext<SceneStoreApi | null>(null)

export function SceneStoreProvider({
  config,
  children,
}: {
  config: SceneConfig
  children: ReactNode
}) {
  const storeRef = useRef<SceneStoreApi | null>(null)
  if (storeRef.current == null) {
    storeRef.current = createSceneStore(config)
  }
  // Lazy init pattern — deliberate ref read during render (once, before first paint)
  // eslint-disable-next-line react-hooks/refs
  const store = storeRef.current
  return (
    <SceneStoreContext.Provider value={store}>
      {children}
    </SceneStoreContext.Provider>
  )
}

export function useSceneStore<T>(selector: (state: SceneState) => T): T {
  const store = useContext(SceneStoreContext)
  if (!store) throw new Error('useSceneStore must be used inside SceneStoreProvider')
  return useStore(store, selector)
}
