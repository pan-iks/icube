import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { useSceneStore } from '../store/scene.store'
import type { ModelObjectConfig, PrimitiveObjectConfig, TextObjectConfig, ObjectEventValue, SceneObjectConfig } from '../types/config'
import { ModelErrorBoundary } from './objects/ModelErrorBoundary'
import { PrimitiveObject } from './objects/PrimitiveObject'
import { Tooltip } from './Tooltip'
import { toEuler, toScale } from '../utils/math'

// Lazy-loaded object components — code-split into separate chunks
const GltfObject = lazy(() =>
  import('./objects/GltfObject').then((m) => ({ default: m.GltfObject })),
)
const FbxObject = lazy(() =>
  import('./objects/FbxObject').then((m) => ({ default: m.FbxObject })),
)
const TextObject = lazy(() =>
  import('./objects/TextObject').then((m) => ({ default: m.TextObject })),
)

interface SceneObjectProps {
  id: string
  /** IDs of the objects above this one in the tree — used to break cyclic child refs. */
  ancestors?: string[]
}

export function SceneObject({ id, ancestors = [] }: SceneObjectProps) {
  const obj = useSceneStore((s) => s.objectsMap[id])
  const assetsMap = useSceneStore((s) => s.assetsMap)
  const selectedId = useSceneStore((s) => s.selectedId)
  const hoveredId = useSceneStore((s) => s.hoveredId)
  const lockedTooltipId = useSceneStore((s) => s.lockedTooltipId)
  const setSelected = useSceneStore((s) => s.setSelected)
  const setHovered = useSceneStore((s) => s.setHovered)
  const registerRef = useSceneStore((s) => s.registerRef)
  const unregisterRef = useSceneStore((s) => s.unregisterRef)
  const degreesRotation = useSceneStore((s) => s.config.degreesRotation ?? true)
  const selectionConfig = useSceneStore((s) => s.config.selection)
  const containerEl = useSceneStore((s) => s.containerEl)

  const groupRef = useRef<Group>(null)
  const [pointerType, setPointerType] = useState<string>('mouse')

  const handleModelError = useCallback(
    (objectId: string, src: string, error: Error) => {
      console.warn(`[icube] Failed to load model "${objectId}" from "${src}":`, error)
      containerEl?.dispatchEvent(
        new CustomEvent('icube:error', {
          bubbles: true,
          detail: { objectId, src, error },
        }),
      )
    },
    [containerEl],
  )

  const fireObjectEvent = (binding: ObjectEventValue | undefined, objectConfig: SceneObjectConfig) => {
    if (!binding || !containerEl) return
    const { type, detail: extra = {} } =
      typeof binding === 'string' ? { type: binding, detail: {} } : binding
    containerEl.dispatchEvent(
      new CustomEvent(type, {
        bubbles: true,
        detail: { objectId: objectConfig.id, objectConfig, ...extra },
      }),
    )
  }

  useEffect(() => {
    const el = groupRef.current
    if (!el) return
    registerRef(id, el)
    return () => unregisterRef(id)
  }, [id, registerRef, unregisterRef])

  // Debounced hover: stays true for 150ms after isHovered goes false so the
  // cursor has time to reach the tooltip HTML element without the gap causing a flicker.
  const [tooltipPinned, setTooltipPinned] = useState(false)
  const pinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isHovered = hoveredId === id
  useEffect(() => {
    if (!obj?.tooltip) return
    if (isHovered) {
      if (pinTimerRef.current) { clearTimeout(pinTimerRef.current); pinTimerRef.current = null }
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTooltipPinned(true)
    } else {
      pinTimerRef.current = setTimeout(() => { setTooltipPinned(false); pinTimerRef.current = null }, 150)
    }
    return () => { if (pinTimerRef.current) { clearTimeout(pinTimerRef.current); pinTimerRef.current = null } }
  }, [isHovered, obj?.tooltip])

  if (!obj) return null

  const euler = toEuler(obj.rotation, degreesRotation)
  const scale = toScale(obj.scale)
  const [px, py, pz] = obj.position ?? [0, 0, 0]
  const isSelected = selectedId === id
  const selectionColor = selectionConfig?.color ?? '#00aaff'
  const selectionIntensity = selectionConfig?.emissiveIntensity ?? 0.5

  const showTooltip = (() => {
    if (!obj.tooltip) return false
    switch (obj.tooltip.trigger ?? 'hover') {
      case 'always': return true
      case 'hover':
        // On touch there is no stable hover state — degrade to click/select behavior
        if (pointerType === 'touch') return isSelected
        // tooltipPinned: debounced hover (stays true 150ms after pointer leaves mesh)
        // lockedTooltipId: mouse is inside the tooltip HTML element
        return tooltipPinned || lockedTooltipId === id
      case 'click':  return isSelected
    }
  })()

  const interactionHandlers =
    obj.interactive || obj.selectable
      ? {
          onPointerDown: (e: React.PointerEvent) => {
            e.stopPropagation()
            setPointerType(e.pointerType)
            if (obj.selectable) setSelected(isSelected ? null : id)
            fireObjectEvent(obj.events?.click, obj)
          },
          onPointerOver: (e: React.PointerEvent) => {
            e.stopPropagation()
            setPointerType(e.pointerType)
            if (e.pointerType !== 'touch') {
              setHovered(id)
              document.body.style.cursor = 'pointer'
            }
            fireObjectEvent(obj.events?.hoverEnter, obj)
          },
          onPointerOut: () => {
            if (pointerType !== 'touch') {
              setHovered(null)
              document.body.style.cursor = 'auto'
            }
            fireObjectEvent(obj.events?.hoverLeave, obj)
          },
        }
      : {}

  // Resolve asset for model objects
  let modelSrc: string | undefined
  let modelType: string | undefined
  if (obj.type === 'model') {
    const asset = assetsMap[(obj as ModelObjectConfig).assetId]
    if (!asset) {
      console.warn(`[icube] Asset not found: "${(obj as ModelObjectConfig).assetId}" (object: "${id}")`)
    } else {
      modelSrc = asset.src
      modelType = asset.modelType
    }
  }

  return (
    <group
      ref={groupRef}
      // Keep the group mounted (its ref stays registered for animations) and just toggle
      // visibility — Three.js hides descendants and skips invisible objects when raycasting.
      visible={obj.visible !== false}
      position={[px, py, pz]}
      rotation={[euler.x, euler.y, euler.z]}
      scale={scale}
      {...(interactionHandlers as object)}
    >
      {obj.type === 'primitive' && (
        <PrimitiveObject
          objectConfig={obj as PrimitiveObjectConfig}
          selected={isSelected}
          selectionColor={selectionColor}
          selectionIntensity={selectionIntensity}
        />
      )}

      {obj.type === 'model' && modelSrc && (
        <ModelErrorBoundary objectId={id} src={modelSrc} onCatch={handleModelError}>
          <Suspense fallback={null}>
            {(modelType === 'gltf' || modelType === 'glb') && (
              <GltfObject
                src={modelSrc}
                objectConfig={obj as ModelObjectConfig}
                selected={isSelected}
                selectionColor={selectionColor}
                selectionIntensity={selectionIntensity}
              />
            )}
            {modelType === 'fbx' && (
              <FbxObject
                src={modelSrc}
                objectConfig={obj as ModelObjectConfig}
                selected={isSelected}
                selectionColor={selectionColor}
                selectionIntensity={selectionIntensity}
              />
            )}
          </Suspense>
        </ModelErrorBoundary>
      )}

      {obj.type === 'text' && (
        <Suspense fallback={null}>
          <TextObject
            objectConfig={obj as TextObjectConfig}
            selected={isSelected}
            selectionColor={selectionColor}
          />
        </Suspense>
      )}

      {showTooltip && obj.tooltip && <Tooltip config={obj.tooltip} objectId={id} />}

      {obj.children?.map((child) => {
        // After normalization children are always id strings; the guard keeps this typed
        // and defensive if a raw (un-normalized) config ever reaches render.
        const childId = typeof child === 'string' ? child : child.id
        // Skip a child that is already an ancestor (or self) — a cyclic reference would
        // otherwise recurse forever. normalizeObjects warns about these at config time.
        if (!childId || childId === id || ancestors.includes(childId)) return null
        return <SceneObject key={childId} id={childId} ancestors={[...ancestors, id]} />
      })}
    </group>
  )
}
