import { useEffect, useMemo } from 'react'
import { useFBX } from '@react-three/drei'
import { Mesh, MeshStandardMaterial } from 'three'
import type { ModelObjectConfig } from '../../types/config'

interface FbxObjectProps {
  src: string
  objectConfig: ModelObjectConfig
  selected: boolean
  selectionColor: string
  selectionIntensity: number
}

export function FbxObject({
  src,
  objectConfig: config,
  selected,
  selectionColor,
  selectionIntensity,
}: FbxObjectProps) {
  const fbx = useFBX(src)
  const cloned = useMemo(() => {
    const clone = fbx.clone(true)
    clone.traverse((child) => {
      if (!(child instanceof Mesh)) return
      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => m.clone())
      } else if (child.material) {
        child.material = child.material.clone()
      }
    })
    return clone
  }, [fbx])

  // Shadow flags must be set per-mesh: Three.js's shadow map reads each object's own
  // castShadow/receiveShadow when building the shadow pass — it does not inherit from an
  // ancestor, so setting it only on the wrapping `<primitive>` (the cloned scene root) has
  // no effect on the meshes inside.
  useEffect(() => {
    cloned.traverse((child) => {
      if (!(child instanceof Mesh)) return
      child.castShadow = config.castShadow ?? false
      child.receiveShadow = config.receiveShadow ?? false
    })
  }, [cloned, config.castShadow, config.receiveShadow])

  // Apply material overrides
  useEffect(() => {
    const overrides = config.materialOverrides
    if (!overrides) return

    cloned.traverse((child) => {
      if (!(child instanceof Mesh)) return
      const override = overrides[child.name]
      if (!override) return

      const mat = (child.material as MeshStandardMaterial).clone()
      if (override.color !== undefined) mat.color.set(override.color)
      if (override.opacity !== undefined) mat.opacity = override.opacity
      if (override.transparent !== undefined) mat.transparent = override.transparent
      if (override.roughness !== undefined) mat.roughness = override.roughness
      if (override.metalness !== undefined) mat.metalness = override.metalness
      if (override.wireframe !== undefined) mat.wireframe = override.wireframe
      if (override.emissive !== undefined) mat.emissive.set(override.emissive)
      if (override.emissiveIntensity !== undefined)
        mat.emissiveIntensity = override.emissiveIntensity
      child.material = mat
    })
  }, [cloned, config.materialOverrides])

  // Apply selection highlight. Stash the material's base emissive on first select so
  // deselect restores it — otherwise the model's own glow (or a materialOverride emissive)
  // would be clobbered to black after the first selection.
  useEffect(() => {
    cloned.traverse((child) => {
      if (!(child instanceof Mesh)) return
      const mat = child.material as MeshStandardMaterial
      if (selected) {
        if (mat.userData.baseEmissive === undefined) {
          mat.userData.baseEmissive = mat.emissive.getHex()
          mat.userData.baseEmissiveIntensity = mat.emissiveIntensity
        }
        mat.emissive.set(selectionColor)
        mat.emissiveIntensity = selectionIntensity
      } else if (mat.userData.baseEmissive !== undefined) {
        mat.emissive.setHex(mat.userData.baseEmissive as number)
        mat.emissiveIntensity = mat.userData.baseEmissiveIntensity as number
        mat.userData.baseEmissive = undefined
        mat.userData.baseEmissiveIntensity = undefined
      }
    })
  }, [cloned, selected, selectionColor, selectionIntensity])

  return <primitive object={cloned} />
}
