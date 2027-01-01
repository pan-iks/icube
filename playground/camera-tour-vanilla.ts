import { mount } from '../src/vanilla'
import type { SceneConfig } from '../src/vanilla'

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [0, 6, 14], target: [0, 0, 0], fov: 52 },

  controls: [
    { id: 'none',  type: 'none' },
    { id: 'orbit', type: 'orbit', enableDamping: true, minDistance: 1, maxDistance: 30 },
  ],
  activeControls: 'orbit',

  renderer: {
    antialias: true,
    shadows: 'pcfsoft',
    toneMapping: 'aces',
    toneMappingExposure: 1.1,
  },

  environment: { preset: 'city', background: false, intensity: 0.5 },

  lights: [
    { type: 'ambient', intensity: 0.4 },
    {
      type: 'directional', position: [8, 12, 6], intensity: 1.5,
      castShadow: true, shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
    { type: 'point', position: [4, 3, 0], intensity: 0.8, color: '#f97316' },
    { type: 'point', position: [-4, 2, -3], intensity: 0.8, color: '#6366f1' },
  ],

  objects: [
    {
      id: 'ground',
      type: 'primitive',
      geometry: 'plane',
      geometryArgs: [30, 30],
      rotation: [-90, 0, 0],
      position: [0, -2, 0],
      receiveShadow: true,
      material: { color: '#1e1e2e', roughness: 0.9, metalness: 0 },
    },
    {
      id: 'obj-box',
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [1.8, 1.8, 1.8],
      position: [5, -0.2, 1],
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      material: { color: '#f97316', metalness: 0.4, roughness: 0.3 },
      interactions: { click: [{ type: 'fireEvent', eventType: 'focus-box' }] },
      tooltip: {
        content: '<strong>Orange Box</strong><br><span style="opacity:.6;font-size:11px">click to focus · drag to orbit</span>',
        trigger: 'hover',
        position: [0, 1.4, 0],
      },
    },
    {
      id: 'obj-sphere',
      type: 'primitive',
      geometry: 'sphere',
      geometryArgs: [1.1, 48, 48],
      position: [-4, 0.5, -3],
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      material: { color: '#6366f1', metalness: 0.6, roughness: 0.2 },
      interactions: { click: [{ type: 'fireEvent', eventType: 'focus-sphere' }] },
      tooltip: {
        content: '<strong>Indigo Sphere</strong><br><span style="opacity:.6;font-size:11px">click to focus · drag to orbit</span>',
        trigger: 'hover',
        position: [0, 1.4, 0],
      },
    },
    {
      id: 'obj-torus',
      type: 'primitive',
      geometry: 'torus',
      geometryArgs: [1, 0.38, 24, 80],
      position: [0, 0.8, -5],
      rotation: [70, 20, 0],
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      material: { color: '#22d3ee', metalness: 0.5, roughness: 0.25 },
      interactions: { click: [{ type: 'fireEvent', eventType: 'focus-torus' }] },
      tooltip: {
        content: '<strong>Cyan Torus</strong><br><span style="opacity:.6;font-size:11px">click to focus · drag to orbit</span>',
        trigger: 'hover',
        position: [0, 1.6, 0],
      },
    },
    {
      id: 'obj-cylinder',
      type: 'primitive',
      geometry: 'cylinder',
      geometryArgs: [0.6, 0.9, 2.4, 32],
      position: [-1, 0, 4],
      castShadow: true,
      receiveShadow: true,
      interactive: true,
      selectable: true,
      material: { color: '#4ade80', metalness: 0.3, roughness: 0.4 },
      interactions: { click: [{ type: 'fireEvent', eventType: 'focus-cylinder' }] },
      tooltip: {
        content: '<strong>Green Cylinder</strong><br><span style="opacity:.6;font-size:11px">click to focus · drag to orbit</span>',
        trigger: 'hover',
        position: [0, 1.6, 0],
      },
    },
  ],
}

// ─── Camera presets ───────────────────────────────────────────────────────────

const CAMERA_PRESETS = {
  overview:  { position: [0, 6, 14]  as [number,number,number], target: [0, 0, 0]     as [number,number,number] },
  box:       { position: [8, 2, 5]   as [number,number,number], target: [5, -0.2, 1]  as [number,number,number] },
  sphere:    { position: [-7, 3, 0]  as [number,number,number], target: [-4, 0.5, -3] as [number,number,number] },
  torus:     { position: [3, 3, -2]  as [number,number,number], target: [0, 0.8, -5]  as [number,number,number] },
  cylinder:  { position: [-3, 3, 8]  as [number,number,number], target: [-1, 0, 4]    as [number,number,number] },
}

const OBJECT_TO_PRESET: Record<string, keyof typeof CAMERA_PRESETS> = {
  'obj-box': 'box', 'obj-sphere': 'sphere',
  'obj-torus': 'torus', 'obj-cylinder': 'cylinder',
}

const EVENT_TO_PRESET: Record<string, keyof typeof CAMERA_PRESETS> = {
  'focus-box': 'box', 'focus-sphere': 'sphere',
  'focus-torus': 'torus', 'focus-cylinder': 'cylinder',
}

const LABELS: Record<string, string> = {
  overview: 'Overview', box: 'Orange Box', sphere: 'Indigo Sphere',
  torus: 'Cyan Torus', cylinder: 'Green Cylinder',
}

// ─── Init ─────────────────────────────────────────────────────────────────────

const appEl = document.getElementById('app')!

// flyTo dispatches icube:cmd:camera on the inner container div (SceneConfigurator's
// own div). The container is resolved lazily on each call — mount() schedules React
// rendering asynchronously, so firstElementChild may be null right after mount()
// returns, but is guaranteed to exist by the time the user clicks a button.
function flyTo(preset: keyof typeof CAMERA_PRESETS) {
  const container = appEl.firstElementChild as HTMLElement | null
  if (!container) return
  const { position, target } = CAMERA_PRESETS[preset]
  container.dispatchEvent(new CustomEvent('icube:cmd:camera', {
    bubbles: true,
    detail: { position, target, duration: 1.4, controls: 'orbit' },
  }))
}

async function init() {
  await mount(appEl, { config })

  // Buttons
  document.getElementById('btn-overview')?.addEventListener('click', () => flyTo('overview'))
  document.getElementById('btn-box')?.addEventListener('click',      () => flyTo('box'))
  document.getElementById('btn-sphere')?.addEventListener('click',   () => flyTo('sphere'))
  document.getElementById('btn-torus')?.addEventListener('click',    () => flyTo('torus'))
  document.getElementById('btn-cylinder')?.addEventListener('click', () => flyTo('cylinder'))

  // Clicking an object fires a custom DOM event — also trigger camera
  Object.keys(EVENT_TO_PRESET).forEach((evtName) => {
    appEl.addEventListener(evtName, () => flyTo(EVENT_TO_PRESET[evtName]!))
  })

  // Label update from buttons
  const label = document.getElementById('label')
  document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (label) label.textContent = LABELS[btn.dataset.preset ?? ''] ?? ''
    })
  })

  // Label update from object selection
  appEl.addEventListener('icube:select', (e) => {
    const id = (e as CustomEvent).detail.objectId as string | null
    const preset = id ? OBJECT_TO_PRESET[id] : undefined
    if (label && preset) label.textContent = LABELS[preset] ?? ''
  })
}

init()
