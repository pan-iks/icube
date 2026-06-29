import { mount } from '../src/vanilla'
import type { SceneConfig, ModelErrorDetail } from '../src/vanilla'

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [0, 3, 9], target: [0, 0.5, 0], fov: 50 },
  controls: { type: 'orbit', enableDamping: true, minDistance: 3, maxDistance: 20 },

  renderer: {
    antialias: true,
    shadows: 'pcfsoft',
    toneMapping: 'aces',
    toneMappingExposure: 1.0,
  },

  environment: { preset: 'studio', background: false, intensity: 0.5 },

  lights: [
    { type: 'ambient', intensity: 0.35 },
    {
      type: 'directional',
      position: [6, 10, 5],
      intensity: 1.3,
      castShadow: true,
      shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
  ],

  // One valid asset + two intentionally broken URLs to trigger icube:error
  assets: [
    { id: 'mic-ok',     src: './assets/models/mic/microphone_gxl_066_bafhcteks.glb' },
    { id: 'bad-glb',    src: './assets/models/this-does-not-exist.glb' },
    { id: 'bad-fbx',    src: './assets/models/also-missing.fbx' },
    { id: 'bad-gltf',   src: './assets/models/nope/scene.gltf' },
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

    // Valid model — loads fine
    {
      id: 'mic-a',
      type: 'model',
      assetId: 'mic-ok',
      position: [-3.5, 0, 0],
      rotation: [0, 20, 0],
      scale: 1,
      castShadow: true,
      receiveShadow: true,
      selectable: true,
      interactive: true,
      tooltip: { content: 'mic-a · GLB · valid URL', position: [0, 1.8, 0] },
    },

    // Broken GLB — will show red wireframe placeholder
    {
      id: 'broken-glb',
      type: 'model',
      assetId: 'bad-glb',
      position: [0, 0.5, 0],
      scale: 1.5,
      castShadow: true,
      receiveShadow: true,
      tooltip: { content: 'broken-glb · 404', trigger: 'always', position: [0, 1.5, 0] },
    },

    // Broken FBX — will show red wireframe placeholder
    {
      id: 'broken-fbx',
      type: 'model',
      assetId: 'bad-fbx',
      position: [3.5, 0.5, 0],
      scale: 1.5,
      castShadow: true,
      receiveShadow: true,
      tooltip: { content: 'broken-fbx · 404', trigger: 'always', position: [0, 1.5, 0] },
    },

    // Broken GLTF — will show red wireframe placeholder
    {
      id: 'broken-gltf',
      type: 'model',
      assetId: 'bad-gltf',
      position: [0, 0.5, 3.5],
      scale: 1.5,
      castShadow: true,
      receiveShadow: true,
      tooltip: { content: 'broken-gltf · 404', trigger: 'always', position: [0, 1.5, 0] },
    },
  ],
}

// ─── Error panel ──────────────────────────────────────────────────────────────

const statusDot   = document.getElementById('status-dot')!
const errorCount  = document.getElementById('error-count')!
const errorList   = document.getElementById('error-list')!
const noErrorsMsg = document.getElementById('no-errors-msg')!

let errorsSeen = 0
const TOTAL_MODELS = 4  // mic-a + 3 broken

function onModelError(detail: ModelErrorDetail) {
  errorsSeen++

  // Hide "waiting" message
  noErrorsMsg.style.display = 'none'

  // Update header
  statusDot.classList.add('has-errors')
  errorCount.textContent = `${errorsSeen} error${errorsSeen > 1 ? 's' : ''} / ${TOTAL_MODELS}`

  // Add error row
  const item = document.createElement('div')
  item.className = 'error-item'

  const srcShort = detail.src.replace(/^.*\/assets\//, '…/')

  item.innerHTML = `
    <div class="error-id">${detail.objectId}</div>
    <div class="error-src">${srcShort}</div>
  `
  errorList.appendChild(item)
}

// ─── Mount ────────────────────────────────────────────────────────────────────

const appEl = document.getElementById('app')!

// Option A: onError callback (React-style)
mount(appEl, {
  config,
  onError: onModelError,
  onReady: () => {
    // Scene is mounted — update "waiting" message if no errors yet
    if (errorsSeen === 0) noErrorsMsg.textContent = 'Scene ready — watching for errors…'
  },
})

// Option B: DOM event listener (same data, works on appEl because icube:error bubbles)
// Both approaches receive the same errors — only one is needed in production.
appEl.addEventListener('icube:error', (e) => {
  const { objectId, src } = (e as CustomEvent<ModelErrorDetail>).detail
  console.warn('[error-handling] icube:error event →', objectId, src)
})
