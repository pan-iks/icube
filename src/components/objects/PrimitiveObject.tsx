import { Suspense, useRef } from 'react'
import type { MeshStandardMaterial } from 'three'
import type { PrimitiveObjectConfig } from '../../types/config'
import { MaterialTexture, type TextureSlot } from './MaterialTexture'
import { ModelErrorBoundary } from './ModelErrorBoundary'

const TEXTURE_SLOTS: TextureSlot[] = ['map', 'normalMap']

interface PrimitiveObjectProps {
  objectId: string
  objectConfig: PrimitiveObjectConfig
  selected: boolean
  selectionColor: string
  selectionIntensity: number
  onTextureError: (objectId: string, src: string, error: Error) => void
}

function Geometry({ config }: { config: PrimitiveObjectConfig }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const a = (config.geometryArgs ?? []) as any
  switch (config.geometry ?? 'box') {
    case 'sphere':   return <sphereGeometry   args={a.length ? a : [0.5, 32, 32]} />
    case 'cylinder': return <cylinderGeometry args={a.length ? a : [0.5, 0.5, 1, 32]} />
    case 'plane':    return <planeGeometry    args={a.length ? a : [1, 1]} />
    case 'torus':    return <torusGeometry    args={a.length ? a : [0.4, 0.1, 16, 100]} />
    default:         return <boxGeometry      args={a.length ? a : [1, 1, 1]} />
  }
}

export function PrimitiveObject({
  objectId,
  objectConfig: config,
  selected,
  selectionColor,
  selectionIntensity,
  onTextureError,
}: PrimitiveObjectProps) {
  const mat = config.material ?? {}
  const materialRef = useRef<MeshStandardMaterial>(null)

  return (
    <mesh
      castShadow={config.castShadow ?? false}
      receiveShadow={config.receiveShadow ?? false}
    >
      <Geometry config={config} />
      <meshStandardMaterial
        ref={materialRef}
        color={mat.color ?? '#ffffff'}
        metalness={mat.metalness ?? 0}
        roughness={mat.roughness ?? 0.5}
        wireframe={mat.wireframe ?? false}
        transparent={mat.transparent ?? false}
        opacity={mat.opacity ?? 1}
        emissive={selected ? selectionColor : (mat.emissive ?? '#000000')}
        emissiveIntensity={selected ? selectionIntensity : (mat.emissiveIntensity ?? 0)}
      />
      {TEXTURE_SLOTS.map((slot) => {
        const src = mat[slot]
        if (!src) return null
        // Keyed by src so a new URL gets a fresh boundary after an earlier failure.
        // While loading, or if loading fails, the plain material stays visible.
        return (
          <ModelErrorBoundary
            key={`${slot}:${src}`}
            objectId={objectId}
            src={src}
            onCatch={onTextureError}
            fallback={null}
          >
            <Suspense fallback={null}>
              <MaterialTexture
                src={src}
                slot={slot}
                offset={slot === 'map' ? mat.mapOffset : undefined}
                repeat={slot === 'map' ? mat.mapRepeat : undefined}
                materialRef={materialRef}
              />
            </Suspense>
          </ModelErrorBoundary>
        )
      })}
    </mesh>
  )
}
