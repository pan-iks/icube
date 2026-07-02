import type { SceneConfig, SceneObjectConfig, ModelAsset, ModelType } from '../types/config'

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

/** Builds a flat objectsMap from config.objects, validates child references. */
export function normalizeObjects(config: SceneConfig): Record<string, SceneObjectConfig> {
  const map: Record<string, SceneObjectConfig> = {}
  for (const obj of config.objects ?? []) {
    if (map[obj.id]) console.warn(`[icube] Duplicate object id: "${obj.id}"`)
    map[obj.id] = obj
  }
  for (const obj of Object.values(map)) {
    for (const childId of obj.children ?? []) {
      if (!map[childId]) {
        console.warn(`[icube] Object "${obj.id}" references unknown child "${childId}"`)
      }
    }
  }
  warnOnCycles(map)
  return map
}

/**
 * Detects cycles in the children graph via a DFS coloring pass and warns about each one.
 * A cycle (e.g. A → B → A) would otherwise cause infinite recursion when SceneObject
 * renders its children; SceneObject also skips back-edges at render time as a safety net.
 */
function warnOnCycles(map: Record<string, SceneObjectConfig>): void {
  // DFS coloring: 'gray' = on the current path (a back-edge to it is a cycle), 'black' = done.
  const state: Record<string, 'gray' | 'black'> = {}
  const stack: string[] = []

  const visit = (id: string): void => {
    state[id] = 'gray'
    stack.push(id)
    for (const childId of map[id]?.children ?? []) {
      if (!map[childId]) continue
      if (state[childId] === 'gray') {
        const from = stack.indexOf(childId)
        const path = [...stack.slice(from), childId].join(' → ')
        console.warn(`[icube] Cyclic child reference detected: ${path} — skipped at render time`)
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
}

/** Returns IDs of top-level objects (not referenced as children of any other object). */
export function getRootObjectIds(objectsMap: Record<string, SceneObjectConfig>): string[] {
  const childIds = new Set<string>()
  for (const obj of Object.values(objectsMap)) {
    for (const id of obj.children ?? []) childIds.add(id)
  }
  return Object.keys(objectsMap).filter((id) => !childIds.has(id))
}
