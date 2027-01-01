import { mount } from '../src/vanilla'
import type { SceneConfig } from '../src/vanilla'

// Generates a soft circular dot icon as a data URL — keeps this demo free of binary
// asset files. A real project would point `src` at a PNG/SVG icon instead.
function dotIcon(color: string): string {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const cx = size / 2
  const cy = size / 2
  const r = size * 0.38

  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = size * 0.25
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2)
  ctx.shadowBlur = 0
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  return canvas.toDataURL('image/png')
}

const markerBlue = dotIcon('#6366f1')
const markerOrange = dotIcon('#f97316')
const markerGreen = dotIcon('#4ade80')

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [0, 4, 13], target: [0, 1.5, 0], fov: 50 },
  controls: { type: 'orbit', enableDamping: true, minDistance: 4, maxDistance: 30 },

  renderer: {
    antialias: true,
    shadows: 'pcfsoft',
    toneMapping: 'aces',
    toneMappingExposure: 1.0,
    background: '#080b12',
  },

  environment: { preset: 'studio', background: false, intensity: 0.5 },

  lights: [
    { type: 'ambient', intensity: 0.45 },
    {
      type: 'directional',
      position: [5, 10, 8],
      intensity: 1.3,
      castShadow: true,
      shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
  ],

  selection: { color: '#f8fafc', emissiveIntensity: 0 },

  objects: [
    {
      id: 'ground',
      type: 'primitive',
      geometry: 'plane',
      geometryArgs: [30, 30],
      rotation: [-90, 0, 0],
      position: [0, -0.01, 0],
      receiveShadow: true,
      material: { color: '#060810', roughness: 1 },
    },

    // ── Billboard marker that scales down with distance (default behavior) ───────
    {
      id: 'box',
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [1.2, 1.2, 1.2],
      position: [-4, 0.6, 0],
      castShadow: true,
      receiveShadow: true,
      material: { color: '#f97316', metalness: 0.1, roughness: 0.5 },
    },
    {
      id: 'box-marker',
      type: 'sprite',
      src: markerOrange,
      size: [0.6, 0.6],
      position: [-4, 1.7, 0],
      interactive: true,
      selectable: true,
    },

    // ── Billboard marker with a color tint over a white icon ─────────────────────
    {
      id: 'sphere',
      type: 'primitive',
      geometry: 'sphere',
      geometryArgs: [0.65, 32, 32],
      position: [0, 0.65, 0],
      castShadow: true,
      receiveShadow: true,
      material: { color: '#6366f1', metalness: 0.15, roughness: 0.4 },
    },
    {
      id: 'sphere-marker',
      type: 'sprite',
      src: markerBlue,
      size: [0.6, 0.6],
      position: [0, 1.7, 0],
      interactive: true,
      selectable: true,
    },

    // ── sizeAttenuation: false — stays a constant screen size regardless of camera
    // distance, like a fixed-size HUD pin. depthTest: false keeps it visible through
    // the torus in front of it.
    {
      id: 'torus',
      type: 'primitive',
      geometry: 'torus',
      geometryArgs: [0.55, 0.22, 16, 60],
      position: [4, 1.2, 0],
      castShadow: true,
      receiveShadow: true,
      material: { color: '#4ade80', metalness: 0.2, roughness: 0.35 },
    },
    {
      id: 'torus-marker',
      type: 'sprite',
      src: markerGreen,
      size: [0.08, 0.08],
      sizeAttenuation: false,
      depthTest: false,
      position: [4, 1.2, 0.4],
      interactive: true,
      selectable: true,
    },
  ],
}

mount(document.getElementById('app')!, { config })
