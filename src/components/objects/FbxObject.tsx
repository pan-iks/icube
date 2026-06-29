import { useEffect, useMemo } from 'react'
import { useFBX } from '@react-three/drei'
import { Mesh, MeshStandardMaterial, Color } from 'three'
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

  // Apply selection highlight
  useEffect(() => {
    cloned.traverse((child) => {
      if (!(child instanceof Mesh)) return
      const mat = child.material as MeshStandardMaterial
      if (selected) {
        mat.emissive = new Color(selectionColor)
        mat.emissiveIntensity = selectionIntensity
      } else {
        mat.emissive = new Color(0x000000)
        mat.emissiveIntensity = 0
      }
    })
  }, [cloned, selected, selectionColor, selectionIntensity])

  return (
    <primitive
      object={cloned}
      castShadow={config.castShadow ?? false}
      receiveShadow={config.receiveShadow ?? false}
    />
  )
}
