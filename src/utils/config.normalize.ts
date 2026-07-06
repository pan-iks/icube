import type {
  SceneConfig,
  SceneObjectConfig,
  ModelAsset,
  ModelType,
  ConfigValidation,
  DanglingChildRef,
} from '../types/config'

export function detectModelType(src: string): ModelType {
  const ext = src.split('.').pop()?.toLowerCase()
  if (ext === 'glb' || ext === 'gltf') return 'gltf'
  if (ext === 'fbx') return 'fbx'
  console.warn(`[icube] Cannot auto-detect model type from "${src}", defaulting to 'gltf'`)
  return 'gltf'
}

/** Builds a flat assetsMap from config.assets, filling in missing modelType. */
export function normalizeAssets(config: SceneConfig): Record<string, ModelAsset> {
  const map: Record<string, ModelAsset> = {}
  for (const asset of config.assets ?? []) {
    if (map[asset.id]) console.warn(`[icube] Duplicate asset id: "${asset.id}"`)
    map[asset.id] = {
      ...asset,
      modelType: asset.modelType ?? detectModelType(asset.src),
    }
  }
  return map
}

/** Resolves a `children` entry to its id — a bare id string, or a nested object's id. */
function childRefId(child: string | SceneObjectConfig): string | undefined {
  return typeof child === 'string' ? child : child.id
}

interface FlattenResult {
  /** Flat map keyed by id; every value has a string id and `children` as `string[]`. */
  map: Record<string, SceneObjectConfig>
  /** Ids seen more than once during flattening (config error). */
  duplicateIds: string[]
}

/**
 * Flattens the (possibly nested) object tree into a flat map keyed by id.
 *
 * `children` may mix bare id references (`string`) with inline nested objects
 * (`SceneObjectConfig`). Inline objects are hoisted into the map; anonymous ones get a
 * deterministic id from their tree path (`<parentId>/<index>`). The stored objects always
 * carry `children` as `string[]`, so the render layer never sees nested configs.
 */
function flattenObjects(objects: SceneObjectConfig[] | undefined): FlattenResult {
  const map: Record<string, SceneObjectConfig> = {}
  const duplicateIds: string[] = []

  const register = (obj: SceneObjectConfig, autoId: string): string => {
    const id = obj.id ?? autoId
    const childIds: string[] = []
    obj.children?.forEach((child, i) => {
      if (typeof child === 'string') {
        childIds.push(child)
      } else {
        childIds.push(register(child, `${id}/${i}`))
      }
    })
    const normalized = {
      ...obj,
      id,
      ...(obj.children ? { children: childIds } : {}),
    } as SceneObjectConfig
    if (map[id]) duplicateIds.push(id)
    map[id] = normalized // last definition wins, matching the flat-list behavior
    return id
  }

  objects?.forEach((obj, i) => register(obj, `object-${i}`))
  return { map, duplicateIds }
}

/** Child references pointing at ids that no object defines. */
function findDanglingRefs(map: Record<string, SceneObjectConfig>): DanglingChildRef[] {
  const out: DanglingChildRef[] = []
  for (const [parentId, obj] of Object.entries(map)) {
    for (const child of obj.children ?? []) {
      const childId = childRefId(child)
      if (childId && !map[childId]) out.push({ parentId, childId })
    }
  }
  return out
}

/**
 * Detects cycles in the children graph via a DFS coloring pass and returns each one as an
 * ordered id path (e.g. `['a','b','a']`). A cycle would otherwise cause infinite recursion
 * when SceneObject renders its children; SceneObject also skips back-edges at render time.
 */
function findCycles(map: Record<string, SceneObjectConfig>): string[][] {
  // DFS coloring: 'gray' = on the current path (a back-edge to it is a cycle), 'black' = done.
  const state: Record<string, 'gray' | 'black'> = {}
  const stack: string[] = []
  const cycles: string[][] = []

  const visit = (id: string): void => {
    state[id] = 'gray'
    stack.push(id)
    for (const child of map[id]?.children ?? []) {
      const childId = childRefId(child)
      if (!childId || !map[childId]) continue
      if (state[childId] === 'gray') {
        const from = stack.indexOf(childId)
        cycles.push([...stack.slice(from), childId])
      } else if (state[childId] !== 'black') {
        visit(childId)
      }
    }
    stack.pop()
    state[id] = 'black'
  }

  for (const id of Object.keys(map)) {
    if (state[id] !== 'black') visit(id)
  }
  return cycles
}

/**
 * Validates a SceneConfig's object graph without side effects, returning a structured
 * report. Use this in tooling (e.g. an editor) to surface problems in UI; the runtime
 * `normalizeObjects` reports the same issues via `console.warn`.
 */
export function validateConfig(config: SceneConfig): ConfigValidation {
  const { map, duplicateIds } = flattenObjects(config.objects)
  const danglingRefs = findDanglingRefs(map)
  const cycles = findCycles(map)
  return {
    valid: duplicateIds.length === 0 && danglingRefs.length === 0 && cycles.length === 0,
    duplicateIds,
    danglingRefs,
    cycles,
  }
}

/**
 * Builds a flat objectsMap from config.objects, hoisting nested children and validating the
 * graph. Duplicate ids, dangling refs, and cycles are reported via `console.warn`; for a
 * structured result use `validateConfig`.
 */
export function normalizeObjects(config: SceneConfig): Record<string, SceneObjectConfig> {
  const { map, duplicateIds } = flattenObjects(config.objects)
  for (const id of duplicateIds) {
    console.warn(`[icube] Duplicate object id: "${id}"`)
  }
  for (const { parentId, childId } of findDanglingRefs(map)) {
    console.warn(`[icube] Object "${parentId}" references unknown child "${childId}"`)
  }
  for (const cycle of findCycles(map)) {
    console.warn(`[icube] Cyclic child reference detected: ${cycle.join(' → ')} — skipped at render time`)
  }
  return map
}

/** Returns IDs of top-level objects (not referenced as children of any other object). */
export function getRootObjectIds(objectsMap: Record<string, SceneObjectConfig>): string[] {
  const childIds = new Set<string>()
  for (const obj of Object.values(objectsMap)) {
    for (const child of obj.children ?? []) {
      const id = childRefId(child)
      if (id) childIds.add(id)
    }
  }
  return Object.keys(objectsMap).filter((id) => !childIds.has(id))
}
