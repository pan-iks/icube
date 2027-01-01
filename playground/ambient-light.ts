import { mount } from '../src/vanilla'
import type { SceneConfig, LightConfig } from '../src/vanilla'

// ─── Scene config ─────────────────────────────────────────────────────────────
// A few primitives with different roughness/metalness on a ground plane.
// Deliberately NO environment — HDRI image-based lighting would illuminate the
// scene even with all lights off and mask the ambient light contribution.

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [4, 3, 6], target: [0, 0.5, 0], fov: 50 },
  controls: { type: 'orbit', enableDamping: true, minDistance: 2, maxDistance: 20 },

  renderer: {
    antialias: true,
    shadows: 'pcfsoft',
    toneMapping: 'aces',
    background: '#0b0e15',
  },

  lights: [
    { id: 'ambient', type: 'ambient', color: '#ffffff', intensity: 1 },
    {
      id: 'key',
      type: 'directional',
      position: [5, 8, 4],
      intensity: 1.5,
      castShadow: true,
      shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
  ],

  objects: [
    {
      id: 'ground',
      type: 'primitive',
      geometry: 'plane',
      geometryArgs: [20, 20],
      rotation: [-90, 0, 0],
      position: [0, 0, 0],
      receiveShadow: true,
      material: { color: '#1a2030', roughness: 1 },
    },
    {
      id: 'sphere',
      type: 'primitive',
      geometry: 'sphere',
      geometryArgs: [0.75, 48, 48],
      position: [-2, 0.75, 0],
      castShadow: true,
      material: { color: '#e2e8f0', roughness: 0.35, metalness: 0 },
    },
    {
      id: 'box',
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [1.2, 1.2, 1.2],
      position: [0, 0.6, 0],
      rotation: [0, 30, 0],
      castShadow: true,
      material: { color: '#f97316', roughness: 0.6, metalness: 0.1 },
    },
    {
      id: 'torus',
      type: 'primitive',
      geometry: 'torus',
      geometryArgs: [0.6, 0.22, 24, 96],
      position: [2, 0.82, 0],
      castShadow: true,
      material: { color: '#38bdf8', roughness: 0.25, metalness: 0.4 },
    },
  ],
}

// ─── State ────────────────────────────────────────────────────────────────────

let ambientOn = true
let ambientIntensity = 1
let ambientColor = '#ffffff'
let keyOn = true

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const btnAmbient = document.getElementById('btn-ambient') as HTMLButtonElement
const btnKey = document.getElementById('btn-key') as HTMLButtonElement
const intensitySlider = document.getElementById('intensity-slider') as HTMLInputElement
const intensityVal = document.getElementById('intensity-val')!
const swatches = document.querySelectorAll<HTMLButtonElement>('.color-swatch')

// ─── Apply lights ─────────────────────────────────────────────────────────────

function buildLights(): LightConfig[] {
  const lights: LightConfig[] = []
  if (ambientOn) {
    lights.push({
      id: 'ambient',
      type: 'ambient',
      color: ambientColor,
      intensity: ambientIntensity,
    })
  }
  if (keyOn) {
    lights.push({
      id: 'key',
      type: 'directional',
      position: [5, 8, 4],
      intensity: 1.5,
      castShadow: true,
      shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    })
  }
  return lights
}

function applyLights(instance: Awaited<ReturnType<typeof mount>>) {
  instance.update({ lights: buildLights() })
}

// ─── Panel wiring ─────────────────────────────────────────────────────────────

function setupPanel(instance: Awaited<ReturnType<typeof mount>>) {
  btnAmbient.addEventListener('click', () => {
    ambientOn = !ambientOn
    btnAmbient.classList.toggle('active', ambientOn)
    btnAmbient.textContent = ambientOn ? 'Ambient: On' : 'Ambient: Off'
    applyLights(instance)
  })

  btnKey.addEventListener('click', () => {
    keyOn = !keyOn
    btnKey.classList.toggle('active', keyOn)
    btnKey.textContent = keyOn ? 'Directional: On' : 'Directional: Off'
    applyLights(instance)
  })

  intensitySlider.addEventListener('input', () => {
    ambientIntensity = parseFloat(intensitySlider.value)
    intensityVal.textContent = intensitySlider.value
    applyLights(instance)
  })

  swatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      ambientColor = swatch.dataset.color!
      swatches.forEach((s) => s.classList.toggle('active', s === swatch))
      applyLights(instance)
    })
  })
}

// ─── Mount ────────────────────────────────────────────────────────────────────

async function init() {
  const instance = await mount(document.getElementById('app')!, { config })
  setupPanel(instance)
}

init()
