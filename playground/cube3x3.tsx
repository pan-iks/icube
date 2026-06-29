import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SceneConfigurator } from '../src/index'
import type { SceneConfig, SceneObjectConfig, AnimationConfig } from '../src/index'

// ─── Config generator ─────────────────────────────────────────────────────────

function buildCube3x3Config(): SceneConfig {
  const SPACING = 1.3   // gap between mini-cubes
  const SIZE    = 1.1   // mini-cube size (smaller than spacing → visible gap)
  const SPREAD  = 12    // starting position amplitude

  const objects: SceneObjectConfig[] = []
  const animations: AnimationConfig[] = []
  const childIds: string[] = []

  // Colors by vertical layer (bottom → top)
  const LAYER_COLORS = ['#3b82f6', '#6366f1', '#8b5cf6']

  let idx = 0

  // Process layer by layer (iy=0 first = bottom) for nice sequential stagger
  for (let iy = 0; iy < 3; iy++) {
    for (let ix = 0; ix < 3; ix++) {
      for (let iz = 0; iz < 3; iz++) {
        const id = `c${ix}${iy}${iz}`
        childIds.push(id)

        // Final grid position (local, inside cube-root group)
        const gx = (ix - 1) * SPACING
        const gy = (iy - 1) * SPACING
        const gz = (iz - 1) * SPACING

        // Starting position: fly from the object's corner/edge/face direction
        const dx = ix - 1  // -1 | 0 | 1
        const dy = iy - 1
        const dz = iz - 1
        const sx = dx !== 0 ? dx * SPREAD : (dz !== 0 ? dz * 4 : 0)
        const sy = dy !== 0 ? dy * SPREAD : 8
        const sz = dz !== 0 ? dz * SPREAD : (dx !== 0 ? dx * 4 : 0)

        objects.push({
          id,
          type: 'primitive',
          geometry: 'box',
          geometryArgs: [SIZE, SIZE, SIZE],
          position: [gx, gy, gz],
          material: { color: LAYER_COLORS[iy], metalness: 0.2, roughness: 0.45 },
          castShadow: true,
          receiveShadow: true,
        })

        // Scroll range: stagger fly-ins across the full scroll (0–100%)
        const startP = parseFloat(((idx / 26) * 0.86).toFixed(3))
        const endP   = parseFloat((Math.min(startP + 0.14, 1.0)).toFixed(3))

        animations.push({
          id: `fly-${id}`,
          targetId: id,
          trigger: 'scroll',
          scrollRange: [startP, endP],
          ease: 'power3.out',
          keyframes: [
            { at: 0, position: [sx, sy, sz] },
            { at: 1, position: [gx, gy, gz] },
          ],
        })

        idx++
      }
    }
  }

  // Root group — animated for sequential X→Y→Z rotation at the end of scroll
  objects.unshift({
    id: 'cube-root',
    type: 'group',
    children: childIds,
    position: [0, 0, 0],
  })

  // Sequential X→Y→Z rotation across the entire scroll
  animations.push({
    id: 'rot-sequence',
    targetId: 'cube-root',
    trigger: 'scroll',
    scrollRange: [0, 1],
    ease: 'none',
    keyframes: [
      { at: 0,    rotation: [0,   0,   0]   },
      { at: 0.33, rotation: [360, 0,   0]   },
      { at: 0.67, rotation: [360, 360, 0]   },
      { at: 1,    rotation: [360, 360, 360] },
    ],
  })

  return {
    version: '1',
    degreesRotation: true,

    camera: { position: [0, 0, 6.5], target: [0, 0, 0], fov: 55 },
    controls: [
      { id: 'none', type: 'none' },
      { id: 'orbit', type: 'orbit', enableDamping: true },
    ],
    activeControls: 'none',

    renderer: {
      antialias: true,
      shadows: 'pcfsoft',
      toneMapping: 'aces',
      toneMappingExposure: 1.1,
    },

    environment: { preset: 'studio', background: false, intensity: 0.6 },

    lights: [
      { type: 'ambient', intensity: 0.3 },
      { type: 'directional', position: [6, 10, 6], intensity: 1.4, castShadow: true,
        shadow: { mapSize: [2048, 2048], bias: -0.0001 } },
    ],

    objects,
    animations,
  }
}

// ─── App ──────────────────────────────────────────────────────────────────────

const config = buildCube3x3Config()

function App() {
  return (
    <SceneConfigurator
      config={config}
      onReady={() => console.log('[cube3x3] ready')}
    />
  )
}

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
