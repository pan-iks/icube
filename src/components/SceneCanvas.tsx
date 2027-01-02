import { lazy, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Grid } from '@react-three/drei'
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
import { SceneModules } from './SceneModules'
import { SelectionManager } from '../interaction/SelectionManager'
import { AnimationController } from '../animation/AnimationController'
import type { IcubeModule } from '../modules/types'

// Lazy: @react-three/postprocessing is an optional peer, needed only when config.postprocessing is set
const ScenePostprocessing = lazy(() =>
  import('./ScenePostprocessing')
    .then((m) => ({ default: m.ScenePostprocessing }))
    .catch((error: unknown) => {
      console.error('[icube] config.postprocessing needs the package @react-three/postprocessing:', error)
      return { default: () => null }
    }),
)

interface SceneCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  /**
   * Floor grid overlay — a rendering/authoring aid, not scene content: it's a prop of
   * this component, never part of SceneConfig, so it's never exported/serialized.
   */
  grid?: boolean
  modules?: IcubeModule[]
}

export function SceneCanvas({ containerRef, grid, modules }: SceneCanvasProps) {
  const rendererConfig = useSceneStore((s) => s.config.renderer)
  // Effects render to the canvas; AR/VR needs the scene in the framebuffer of its session
  const hasPostprocessing = useSceneStore((s) => !!s.config.postprocessing && !s.isPresenting)
  const setSelected = useSceneStore((s) => s.setSelected)
  const r = rendererConfig ?? {}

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
      {grid && (
        <Grid
          infiniteGrid
          cellSize={1}
          cellThickness={0.5}
          cellColor="#8899aa"
          sectionSize={10}
          sectionThickness={1}
          sectionColor="#5577aa"
          fadeDistance={40}
          fadeStrength={1}
        />
      )}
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
      <SceneModules modules={modules} />
      {hasPostprocessing && (
        <Suspense fallback={null}>
          <ScenePostprocessing />
        </Suspense>
      )}
    </Canvas>
  )
}
