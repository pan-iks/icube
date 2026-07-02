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
  const setSelected = useSceneStore((s) => s.setSelected)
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

  // Default to the device pixel ratio for crisp rendering on HiDPI screens.
  // A number opts into a fixed ratio; 'device' (or omitted) tracks window.devicePixelRatio.
  const dpr =
    typeof r.pixelRatio === 'number'
      ? r.pixelRatio
      : typeof window !== 'undefined'
        ? window.devicePixelRatio
        : 1

  return (
    <Canvas
      shadows={shadows}
      gl={gl}
      dpr={dpr}
      style={{ width: '100%', height: '100%' }}
      // Fires only when a click misses every mesh. Objects call stopPropagation in their
      // own onPointerDown, so a hit never reaches here — this cleanly deselects on empty space
      // without racing the native DOM click (whose target is always the canvas).
      onPointerMissed={() => setSelected(null)}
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
      <SelectionManager />
      <AnimationController containerRef={containerRef} />
    </Canvas>
  )
}
