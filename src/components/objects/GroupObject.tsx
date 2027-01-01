import type { GroupObjectConfig } from '../../types/config'

interface GroupObjectProps {
  objectConfig: GroupObjectConfig
  selected: boolean
  selectionColor: string
}

/**
 * Authoring gizmo for a 'group' object — a transform-only container with no mesh of its
 * own otherwise. Renders a small axes cross (like Blender's "Empty") so it can be seen and
 * clicked in the viewport. Purely cosmetic; omitted unless `helper` is true.
 */
export function GroupObject({ objectConfig: cfg, selected, selectionColor }: GroupObjectProps) {
  if (!cfg.helper) return null

  const gizmoColor = selected ? selectionColor : '#66ccff'
  const armLength = 0.3
  const armThickness = 0.02

  return (
    <group>
      <mesh>
        <octahedronGeometry args={[0.08, 0]} />
        <meshBasicMaterial wireframe color={gizmoColor} />
      </mesh>
      <mesh position={[armLength / 2, 0, 0]}>
        <boxGeometry args={[armLength, armThickness, armThickness]} />
        <meshBasicMaterial color={gizmoColor} />
      </mesh>
      <mesh position={[0, armLength / 2, 0]}>
        <boxGeometry args={[armThickness, armLength, armThickness]} />
        <meshBasicMaterial color={gizmoColor} />
      </mesh>
      <mesh position={[0, 0, armLength / 2]}>
        <boxGeometry args={[armThickness, armThickness, armLength]} />
        <meshBasicMaterial color={gizmoColor} />
      </mesh>
    </group>
  )
}
