import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SceneConfigurator } from '../src/index'
import type { SceneConfig } from '../src/index'

// Two separate assets (GLB + GLTF) so the loading manager reports real multi-item progress
const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [0, 1.2, 5], target: [0, 0.8, 0], fov: 48 },

  controls: { type: 'orbit', enableDamping: true, minDistance: 2, maxDistance: 12 },

  renderer: {
    antialias: true,
    shadows: 'pcfsoft',
    toneMapping: 'aces',
    toneMappingExposure: 1.0,
  },

  environment: { preset: 'studio', background: false, intensity: 0.6 },

  lights: [
    { type: 'ambient', intensity: 0.3 },
    {
      type: 'directional',
      position: [6, 10, 5],
      intensity: 1.4,
      castShadow: true,
      shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
    { type: 'point', position: [-4, 3, 2], intensity: 0.6, color: '#6366f1' },
    { type: 'point', position: [4, 1, -2], intensity: 0.4, color: '#22d3ee' },
  ],

  assets: [
    // GLB (self-contained, single request)
    {
      id: 'mic-glb',
      src: './assets/models/mic/microphone_gxl_066_bafhcteks.glb',
    },
    // GLTF (separate bin + textures — multiple requests, fills progress more visibly)
    {
      id: 'mic-gltf',
      src: './assets/models/mic/scene.gltf',
    },
  ],

  objects: [
    // Ground
    {
      id: 'ground',
      type: 'primitive',
      geometry: 'plane',
      geometryArgs: [20, 20],
      rotation: [-90, 0, 0],
      position: [0, -0.01, 0],
      receiveShadow: true,
      material: { color: '#0d0f1a', roughness: 0.95 },
    },

    // 4 mics — alternating GLB and GLTF — placed in a loose arc
    {
      id: 'mic-1',
      type: 'model',
      assetId: 'mic-glb',
      position: [-2.2, 0, 0.6],
      rotation: [0, 25, 0],
      scale: 1,
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      tooltip: { content: 'GLB · instance A', position: [0, 1.5, 0] },
    },
    {
      id: 'mic-2',
      type: 'model',
      assetId: 'mic-gltf',
      position: [-0.7, 0, -0.5],
      rotation: [0, 10, 0],
      scale: 1,
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      tooltip: { content: 'GLTF · instance B', position: [0, 1.5, 0] },
    },
    {
      id: 'mic-3',
      type: 'model',
      assetId: 'mic-glb',
      position: [0.8, 0, -0.4],
      rotation: [0, -12, 0],
      scale: 1,
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      tooltip: { content: 'GLB · instance C', position: [0, 1.5, 0] },
    },
    {
      id: 'mic-4',
      type: 'model',
      assetId: 'mic-gltf',
      position: [2.3, 0, 0.5],
      rotation: [0, -28, 0],
      scale: 1,
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      tooltip: { content: 'GLTF · instance D', position: [0, 1.5, 0] },
    },
  ],

  selection: { color: '#6366f1', emissiveIntensity: 0.6 },
}

// ─── DOM refs for the loading overlay ─────────────────────────────────────────

const overlayEl  = document.getElementById('loading')!
const barFillEl  = document.getElementById('loading-bar-fill')!
const pctEl      = document.getElementById('loading-pct')!

function handleLoading(isLoading: boolean, progress: number) {
  const pct = Math.round(progress)
  barFillEl.style.width = `${pct}%`
  pctEl.textContent = `${pct}%`

  if (!isLoading && pct >= 100) {
    // Small delay so the bar visually reaches 100% before fading
    setTimeout(() => overlayEl.classList.add('done'), 180)
  }
}

// ─── App ──────────────────────────────────────────────────────────────────────

function App() {
  return (
    <SceneConfigurator
      config={config}
      onLoading={handleLoading}
      onReady={() => console.log('[loading] scene ready')}
    />
  )
}

createRoot(document.getElementById('app')!).render(
  <StrictMode><App /></StrictMode>,
)
