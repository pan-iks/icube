import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { useSceneStore } from '../store/scene.store'
import type {
  ModelObjectConfig,
  PrimitiveObjectConfig,
  TextObjectConfig,
  CameraObjectConfig,
  SpriteObjectConfig,
  GroupObjectConfig,
  InteractionTrigger,
} from '../types/config'
import { ModelErrorBoundary } from './objects/ModelErrorBoundary'
import { PrimitiveObject } from './objects/PrimitiveObject'
import { CameraObject } from './objects/CameraObject'
import { GroupObject } from './objects/GroupObject'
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
const SpriteObject = lazy(() =>
  import('./objects/SpriteObject').then((m) => ({ default: m.SpriteObject })),
)

interface SceneObjectProps {
  id: string
  /** IDs of the objects above this one in the tree — used to break cyclic child refs. */
  ancestors?: string[]
}

function SceneObjectBase({ id, ancestors = [] }: SceneObjectProps) {
  const obj = useSceneStore((s) => s.objectsMap[id])
  const assetsMap = useSceneStore((s) => s.assetsMap)
  const selectedId = useSceneStore((s) => s.selectedId)
  // A boolean, so a hover change re-renders only the two objects it concerns
  const isHovered = useSceneStore((s) => s.hoveredId === id)
  const lockedTooltipId = useSceneStore((s) => s.lockedTooltipId)
  const setSelected = useSceneStore((s) => s.setSelected)
  const setHovered = useSceneStore((s) => s.setHovered)
  const setActiveCamera = useSceneStore((s) => s.setActiveCamera)
  const patchObject = useSceneStore((s) => s.patchObject)
  const registerRef = useSceneStore((s) => s.registerRef)
  const unregisterRef = useSceneStore((s) => s.unregisterRef)
  const degreesRotation = useSceneStore((s) => s.config.degreesRotation ?? true)
  const selectionConfig = useSceneStore((s) => s.config.selection)
  const activeCameraId = useSceneStore((s) => s.activeCameraId)
  const containerEl = useSceneStore((s) => s.containerEl)

  const groupRef = useRef<Group>(null)
  const [pointerType, setPointerType] = useState<string>('mouse')
  // Camera active just before a hoverEnter `setCamera` action fired — restored on hover-out
  // unless hoverLeave explicitly sets its own camera.
  const preHoverCameraRef = useRef<string | null>(null)

  const handleModelError = useCallback(
    (objectId: string, src: string, error: Error) => {
      console.warn(`[icube] Failed to load asset for "${objectId}" from "${src}":`, error)
      containerEl?.dispatchEvent(
        new CustomEvent('icube:error', {
          bubbles: true,
          detail: { objectId, src, error },
        }),
      )
    },
    [containerEl],
  )

  // Runs every action bound to `trigger` on this object's `interactions`, in order.
  const runInteractions = (trigger: InteractionTrigger) => {
    if (!obj) return
    const actions = obj.interactions?.[trigger]
    if (!actions?.length) return
    for (const action of actions) {
      switch (action.type) {
        case 'fireEvent':
          containerEl?.dispatchEvent(
            new CustomEvent(action.eventType, {
              bubbles: true,
              detail: { objectId: id, objectConfig: obj, ...(action.detail ?? {}) },
            }),
          )
          break
        case 'setCamera':
          if (trigger === 'hoverEnter') preHoverCameraRef.current = activeCameraId
          setActiveCamera(action.cameraId)
          break
        case 'playAnimation':
          containerEl?.dispatchEvent(
            new CustomEvent('icube:internal:animate', {
              detail: { id: action.animationId, action: action.mode ?? 'play' },
            }),
          )
          break
        case 'patchObject':
          patchObject(action.targetId ?? id, action.patch)
          break
      }
    }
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
  // Shift the content by -pivot so the chosen point ends up at the transform origin —
  // see BaseObjectConfig.pivot. Children/tooltip/interactions stay outside this group,
  // unaffected, same as before. Always an explicit tuple (never undefined) — R3F treats
  // an undefined `position` as "leave whatever was there before", not "reset to zero",
  // so toggling pivot back to [0,0,0] would otherwise leave the old shift stuck in place.
  const [pvx, pvy, pvz] = obj.pivot ?? [0, 0, 0]
  const pivotOffset: [number, number, number] = [-pvx, -pvy, -pvz]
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

  const hasInteractions = !!(
    obj.interactions?.click?.length ||
    obj.interactions?.hoverEnter?.length ||
    obj.interactions?.hoverLeave?.length
  )

  const interactionHandlers =
    obj.interactive || obj.selectable || hasInteractions
      ? {
          onPointerDown: (e: React.PointerEvent) => {
            e.stopPropagation()
            setPointerType(e.pointerType)
            if (obj.selectable) setSelected(isSelected ? null : id)
            runInteractions('click')
          },
          onPointerOver: (e: React.PointerEvent) => {
            e.stopPropagation()
            setPointerType(e.pointerType)
            if (e.pointerType !== 'touch') {
              setHovered(id)
              document.body.style.cursor = 'pointer'
            }
            runInteractions('hoverEnter')
          },
          onPointerOut: () => {
            if (pointerType !== 'touch') {
              setHovered(null)
              document.body.style.cursor = 'auto'
            }
            // Auto-revert camera unless hoverLeave explicitly sets its own — see runInteractions.
            const leaveSetsCamera = obj.interactions?.hoverLeave?.some((a) => a.type === 'setCamera')
            const enterSetCamera = obj.interactions?.hoverEnter?.some((a) => a.type === 'setCamera')
            if (enterSetCamera && !leaveSetsCamera) setActiveCamera(preHoverCameraRef.current)
            runInteractions('hoverLeave')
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
      {/* Named so SceneConfiguratorHandle.getObjectBounds() can find it and measure the
          content's natural bounds, with its own pivot shift (and any ancestor transform)
          backed out via matrixWorld — see that method for the full explanation. */}
      <group name="icube-pivot-content" position={pivotOffset}>
      {obj.type === 'primitive' && (
        <PrimitiveObject
          objectId={id}
          objectConfig={obj as PrimitiveObjectConfig}
          selected={isSelected}
          selectionColor={selectionColor}
          selectionIntensity={selectionIntensity}
          onTextureError={handleModelError}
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

      {obj.type === 'camera' && (
        <CameraObject
          objectConfig={obj as CameraObjectConfig}
          active={activeCameraId === id}
          selected={isSelected}
          selectionColor={selectionColor}
        />
      )}

      {obj.type === 'group' && (
        <GroupObject
          objectConfig={obj as GroupObjectConfig}
          selected={isSelected}
          selectionColor={selectionColor}
        />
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

      {obj.type === 'sprite' && (
        <ModelErrorBoundary objectId={id} src={(obj as SpriteObjectConfig).src} onCatch={handleModelError}>
          <Suspense fallback={null}>
            <SpriteObject
              src={(obj as SpriteObjectConfig).src}
              objectConfig={obj as SpriteObjectConfig}
              selected={isSelected}
              selectionColor={selectionColor}
            />
          </Suspense>
        </ModelErrorBoundary>
      )}
      </group>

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

// Patching one object replaces objectsMap and re-renders SceneObjects; memo stops that from
// re-rendering every object in the scene. Each one reads its own state from the store.
export const SceneObject = memo(SceneObjectBase)
