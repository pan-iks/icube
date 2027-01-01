import { useMemo, type ComponentProps } from 'react'
import { Bloom, EffectComposer, GodRays, ToneMapping } from '@react-three/postprocessing'
import { Mesh, Points, type Object3D } from 'three'
import { useSceneStore } from '../store/scene.store'
import type { RendererConfig } from '../types/config'

type ToneMappingMode = NonNullable<ComponentProps<typeof ToneMapping>['mode']>

// postprocessing's ToneMappingMode values — inlined so the library doesn't need its own
// direct dependency on `postprocessing` just for an enum.
const TONE_MAPPING_MODES: Record<NonNullable<RendererConfig['toneMapping']>, ToneMappingMode | null> = {
  none: null,
  linear: 0 as ToneMappingMode,
  reinhard: 1 as ToneMappingMode,
  cineon: 5 as ToneMappingMode,
  aces: 6 as ToneMappingMode,
}

/** Finds the first renderable Mesh/Points under a registered object's root group — the
 *  `GodRays` effect needs an actual mesh (it renders it occluded to carve out the rays),
 *  not the `<group>` wrapper every scene object registers in objectRefs. */
function findSun(root: Object3D | undefined): Mesh | Points | undefined {
  if (!root) return undefined
  let found: Mesh | Points | undefined
  root.traverse((child) => {
    if (!found && (child instanceof Mesh || child instanceof Points)) found = child
  })
  return found
}

export function ScenePostprocessing() {
  const postprocessing = useSceneStore((s) => s.config.postprocessing)
  const toneMapping = useSceneStore((s) => s.config.renderer?.toneMapping)
  const objectRefs = useSceneStore((s) => s.objectRefs)

  const bloomCfg = postprocessing?.bloom
  const bloom = bloomCfg === true ? {} : bloomCfg || null

  const godRaysCfg = postprocessing?.godRays
  const sun = useMemo(
    () => (godRaysCfg ? findSun(objectRefs.get(godRaysCfg.sourceId)) : undefined),
    [godRaysCfg, objectRefs],
  )

  const effects: JSX.Element[] = []
  if (godRaysCfg && sun) {
    effects.push(
      <GodRays
        key="god-rays"
        sun={sun}
        samples={godRaysCfg.samples ?? 60}
        density={godRaysCfg.density ?? 0.96}
        decay={godRaysCfg.decay ?? 0.9}
        weight={godRaysCfg.weight ?? 0.4}
        exposure={godRaysCfg.exposure ?? 0.6}
        clampMax={godRaysCfg.clampMax ?? 1}
        blur={godRaysCfg.blur ?? true}
      />,
    )
  }
  if (bloom) {
    effects.push(
      <Bloom
        key="bloom"
        intensity={bloom.intensity ?? 1.2}
        luminanceThreshold={bloom.luminanceThreshold ?? 0.25}
        luminanceSmoothing={bloom.luminanceSmoothing ?? 0.9}
        mipmapBlur={bloom.mipmapBlur ?? true}
      />,
    )
  }

  if (effects.length === 0) return null

  // EffectComposer switches the renderer to NoToneMapping while it's mounted (it renders
  // into a linear HDR buffer), so the renderer's own tone mapping silently stops applying —
  // highlights clip to white and bloom floods the frame. Re-apply it as the final effect.
  // R3F's default (renderer.toneMapping unset) is ACES, so that's the fallback too.
  const toneMappingMode = TONE_MAPPING_MODES[toneMapping ?? 'aces']
  if (toneMappingMode !== null) {
    effects.push(<ToneMapping key="tone-mapping" mode={toneMappingMode} />)
  }

  return <EffectComposer>{effects}</EffectComposer>
}
