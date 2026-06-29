import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useSceneStore } from '../store/scene.store'
import { SceneCamera } from './SceneCamera'
import { SceneControls } from './SceneControls'
import { CameraController } from './CameraController'
import { LoadingTracker } from './LoadingTracker'
import { SceneFog } from './SceneFog'
import { SceneLights } from './SceneLights'
import { SceneEnvironment } from './SceneEnvironment'
import { SceneObjects } from './SceneObjects'
import { SelectionManager } from '../interaction/SelectionManager'
import { AnimationController } from '../animation/AnimationController'

interface SceneCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | null>
}

export function SceneCanvas({ containerRef }: SceneCanvasProps) {
  const config = useSceneStore((s) => s.config)
  const r = config.renderer ?? {}

  // R3F Canvas accepts string shorthand for shadow types
  const shadows: boolean | 'basic' | 'percentage' | 'soft' | 'variance' = (() => {
    if (!r.shadows) return false
    if (r.shadows === true) return true
    const map: Record<string, 'basic' | 'percentage' | 'soft' | 'variance'> = {
      basic: 'basic',
      pcf: 'percentage',
      pcfsoft: 'soft',
      vsm: 'variance',
    }
    return map[r.shadows] ?? true
  })()

  const gl: Partial<THREE.WebGLRendererParameters> = {
    antialias: r.antialias ?? true,
    alpha: r.alpha,
  }

  const dpr =
    r.pixelRatio === 'device'
      ? typeof window !== 'undefined'
        ? window.devicePixelRatio
        : 1
      : (r.pixelRatio ?? 1)

  return (
    <Canvas
      shadows={shadows}
      gl={gl}
      dpr={dpr}
      style={{ width: '100%', height: '100%' }}
      onCreated={({ gl, scene }) => {
        if (r.toneMapping) {
          const map: Record<string, THREE.ToneMapping> = {
            none: THREE.NoToneMapping,
            linear: THREE.LinearToneMapping,
            reinhard: THREE.ReinhardToneMapping,
            cineon: THREE.CineonToneMapping,
            aces: THREE.ACESFilmicToneMapping,
          }
          gl.toneMapping = map[r.toneMapping] ?? THREE.ACESFilmicToneMapping
        }
        if (r.toneMappingExposure !== undefined) {
          gl.toneMappingExposure = r.toneMappingExposure
        }
        if (r.background) {
          scene.background = new THREE.Color(r.background)
        }
      }}
    >
      <LoadingTracker />
      <SceneCamera />
      <SceneControls />
      <CameraController containerRef={containerRef} />
      <SceneFog />
      <SceneLights />
      <SceneEnvironment />
      <SceneObjects />
      <SelectionManager containerRef={containerRef} />
      <AnimationController containerRef={containerRef} />
    </Canvas>
  )
}
