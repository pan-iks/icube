import { mount } from '../src/vanilla'
import type { SceneConfig } from '../src/vanilla'

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [0, 3.5, 13], target: [0, 1.5, 0], fov: 50 },
  controls: { type: 'orbit', enableDamping: true, minDistance: 4, maxDistance: 25 },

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
    { type: 'point', position: [0, 6, 0], intensity: 0.5, color: '#6366f1' },
  ],

  selection: { color: '#f8fafc', emissiveIntensity: 0 },

  objects: [
    // Ground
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

    // ── Title text ────────────────────────────────────────────────────
    // Large centered heading with outline
    {
      id: 'title',
      type: 'text',
      content: '3D TEXT',
      fontSize: 1.2,
      color: '#6366f1',
      outlineWidth: '6%',
      outlineColor: '#1e1b4b',
      letterSpacing: 0.08,
      anchorX: 'center',
      anchorY: 'middle',
      position: [0, 5.2, 0],
    },
    {
      id: 'subtitle',
      type: 'text',
      content: 'type: \'text\'  ·  powered by Drei <Text>',
      fontSize: 0.22,
      color: '#475569',
      anchorX: 'center',
      anchorY: 'middle',
      position: [0, 4.3, 0],
    },

    // ── Primitives with floating labels ───────────────────────────────
    {
      id: 'box',
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [1.2, 1.2, 1.2],
      position: [-4.5, 0.6, 0],
      castShadow: true,
      receiveShadow: true,
      material: { color: '#f97316', metalness: 0.1, roughness: 0.5 },
    },
    {
      id: 'box-label',
      type: 'text',
      content: 'Box',
      fontSize: 0.38,
      color: '#f97316',
      anchorX: 'center',
      anchorY: 'bottom',
      position: [-4.5, 1.5, 0],
      interactive: true,
      selectable: true,
    },

    {
      id: 'sphere',
      type: 'primitive',
      geometry: 'sphere',
      geometryArgs: [0.65, 32, 32],
      position: [-1.5, 0.65, 0],
      castShadow: true,
      receiveShadow: true,
      material: { color: '#6366f1', metalness: 0.15, roughness: 0.4 },
    },
    {
      id: 'sphere-label',
      type: 'text',
      content: 'Sphere',
      fontSize: 0.38,
      color: '#818cf8',
      anchorX: 'center',
      anchorY: 'bottom',
      position: [-1.5, 1.5, 0],
      interactive: true,
      selectable: true,
    },

    {
      id: 'torus',
      type: 'primitive',
      geometry: 'torus',
      geometryArgs: [0.55, 0.22, 16, 60],
      position: [1.5, 0.65, 0],
      castShadow: true,
      receiveShadow: true,
      material: { color: '#22d3ee', metalness: 0.2, roughness: 0.35 },
    },
    {
      id: 'torus-label',
      type: 'text',
      content: 'Torus',
      fontSize: 0.38,
      color: '#22d3ee',
      anchorX: 'center',
      anchorY: 'bottom',
      position: [1.5, 1.5, 0],
      interactive: true,
      selectable: true,
    },

    {
      id: 'cylinder',
      type: 'primitive',
      geometry: 'cylinder',
      geometryArgs: [0.45, 0.45, 1.3, 32],
      position: [4.5, 0.65, 0],
      castShadow: true,
      receiveShadow: true,
      material: { color: '#4ade80', metalness: 0.1, roughness: 0.5 },
    },
    {
      id: 'cylinder-label',
      type: 'text',
      content: 'Cylinder',
      fontSize: 0.38,
      color: '#4ade80',
      anchorX: 'center',
      anchorY: 'bottom',
      position: [4.5, 1.5, 0],
      interactive: true,
      selectable: true,
    },

    // ── Multiline text (left side) ────────────────────────────────────
    // Shows maxWidth wrapping, textAlign, and lineHeight
    {
      id: 'info-box',
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [2.4, 2.4, 0.04],
      position: [-5.8, 2.6, -1],
      material: { color: '#0f172a', roughness: 1 },
    },
    {
      id: 'info-text',
      type: 'text',
      content: 'Multiline text\n\nUse maxWidth to\nwrap long content.\n\nlineHeight: 1.5\ntextAlign: left',
      fontSize: 0.2,
      color: '#94a3b8',
      maxWidth: 2.0,
      textAlign: 'left',
      lineHeight: 1.5,
      anchorX: 'center',
      anchorY: 'middle',
      position: [-5.8, 2.6, -0.97],
    },

    // ── Outlined text (right side) ────────────────────────────────────
    // Shows outlineWidth + outlineColor
    {
      id: 'outlined-text',
      type: 'text',
      content: 'OUTLINED',
      fontSize: 0.55,
      color: '#f8fafc',
      outlineWidth: '10%',
      outlineColor: '#7c3aed',
      letterSpacing: 0.06,
      anchorX: 'center',
      anchorY: 'middle',
      position: [5.8, 2.8, -0.5],
      interactive: true,
      selectable: true,
    },
    {
      id: 'outlined-sub',
      type: 'text',
      content: 'outlineWidth: \'10%\'\noutlineColor: #7c3aed',
      fontSize: 0.17,
      color: '#475569',
      maxWidth: 2.4,
      textAlign: 'center',
      lineHeight: 1.4,
      anchorX: 'center',
      anchorY: 'top',
      position: [5.8, 2.3, -0.5],
    },
  ],
}

mount(document.getElementById('app')!, { config })
