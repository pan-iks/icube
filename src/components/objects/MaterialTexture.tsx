import { useLayoutEffect, useMemo, type RefObject } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import { NoColorSpace, SRGBColorSpace, TextureLoader, type MeshStandardMaterial } from 'three'

export type TextureSlot = 'map' | 'normalMap'

interface MaterialTextureProps {
  src: string
  slot: TextureSlot
  offset?: [number, number]
  repeat?: [number, number]
  materialRef: RefObject<MeshStandardMaterial | null>
}

/**
 * Loads one texture and assigns it to an already mounted material. Suspends while loading.
 *
 * Assigned imperatively rather than as a JSX prop because R3F v8 forces sRGB on every
 * texture prop, which corrupts non-color data such as normal maps. It also keeps the
 * material instance alive while loading, so running opacity animations keep their target.
 */
export function MaterialTexture({
  src,
  slot,
  offset: [offsetU, offsetV] = [0, 0],
  repeat: [repeatU, repeatV] = [1, 1],
  materialRef,
}: MaterialTextureProps) {
  // useLoader, not Drei's useTexture: that one also uploads the cached original to the GPU,
  // which would double the memory because we only ever render the clone below.
  const cached = useLoader(TextureLoader, src)
  const invalidate = useThree((s) => s.invalidate)

  // The loader cache is shared by URL, so set per-material state on a clone (image data is shared)
  const texture = useMemo(() => {
    const clone = cached.clone()
    clone.colorSpace = slot === 'map' ? SRGBColorSpace : NoColorSpace
    clone.offset.set(offsetU, offsetV)
    clone.repeat.set(repeatU, repeatV)
    clone.needsUpdate = true
    return clone
  }, [cached, slot, offsetU, offsetV, repeatU, repeatV])

  useLayoutEffect(() => {
    const material = materialRef.current
    if (!material) return
    material[slot] = texture
    // Adding/removing a map changes the shader program
    material.needsUpdate = true
    invalidate()
    return () => {
      material[slot] = null
      material.needsUpdate = true
      texture.dispose()
      invalidate()
    }
  }, [texture, slot, materialRef, invalidate])

  return null
}
