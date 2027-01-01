import { useTexture } from '@react-three/drei'
import type { SpriteObjectConfig } from '../../types/config'

interface SpriteObjectProps {
  src: string
  objectConfig: SpriteObjectConfig
  selected: boolean
  selectionColor: string
}

export function SpriteObject({
  src,
  objectConfig: config,
  selected,
  selectionColor,
}: SpriteObjectProps) {
  const texture = useTexture(src)
  const [width, height] = config.size ?? [1, 1]

  return (
    <sprite scale={[width, height, 1]}>
      <spriteMaterial
        map={texture}
        color={selected ? selectionColor : (config.color ?? '#ffffff')}
        opacity={config.opacity ?? 1}
        transparent={config.transparent ?? true}
        depthTest={config.depthTest ?? true}
        sizeAttenuation={config.sizeAttenuation ?? true}
      />
    </sprite>
  )
}

// Preload hint — call this when you know what sprite images will be needed
SpriteObject.preload = (src: string) => useTexture.preload(src)
