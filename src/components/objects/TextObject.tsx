import { Text } from '@react-three/drei'
import type { TextObjectConfig } from '../../types/config'

interface Props {
  objectConfig: TextObjectConfig
  selected: boolean
  selectionColor: string
}

export function TextObject({ objectConfig: cfg, selected, selectionColor }: Props) {
  const color = selected ? selectionColor : (cfg.color ?? '#ffffff')

  return (
    <Text
      font={cfg.font}
      fontSize={cfg.fontSize ?? 1}
      color={color}
      anchorX={cfg.anchorX ?? 'center'}
      anchorY={cfg.anchorY ?? 'middle'}
      maxWidth={cfg.maxWidth}
      textAlign={cfg.textAlign}
      lineHeight={cfg.lineHeight}
      letterSpacing={cfg.letterSpacing}
      outlineWidth={cfg.outlineWidth}
      outlineColor={cfg.outlineColor}
      castShadow={cfg.castShadow}
      receiveShadow={cfg.receiveShadow}
    >
      {cfg.content}
    </Text>
  )
}
