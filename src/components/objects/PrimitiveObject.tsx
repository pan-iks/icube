import type { PrimitiveObjectConfig } from '../../types/config'

interface PrimitiveObjectProps {
  objectConfig: PrimitiveObjectConfig
  selected: boolean
  selectionColor: string
  selectionIntensity: number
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
  objectConfig: config,
  selected,
  selectionColor,
  selectionIntensity,
}: PrimitiveObjectProps) {
  const mat = config.material ?? {}

  return (
    <mesh
      castShadow={config.castShadow ?? false}
      receiveShadow={config.receiveShadow ?? false}
    >
      <Geometry config={config} />
      <meshStandardMaterial
        color={mat.color ?? '#ffffff'}
        metalness={mat.metalness ?? 0}
        roughness={mat.roughness ?? 0.5}
        wireframe={mat.wireframe ?? false}
        transparent={mat.transparent ?? false}
        opacity={mat.opacity ?? 1}
        emissive={selected ? selectionColor : (mat.emissive ?? '#000000')}
        emissiveIntensity={selected ? selectionIntensity : (mat.emissiveIntensity ?? 0)}
      />
    </mesh>
  )
}
