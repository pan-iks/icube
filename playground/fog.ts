import { mount } from '../src/vanilla'
import type { SceneConfig, SceneObjectConfig, FogConfig } from '../src/vanilla'

// ─── Scene config ─────────────────────────────────────────────────────────────
// Grid of coloured boxes extending into depth — ideal for showing fog effect.
// 8 rows × 5 columns = 40 boxes; rows at z = 0 … -21.

const ROW_COLORS = [
  '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899',
]
const COLS = [-4, -2, 0, 2, 4]
const ROWS = [0, -3, -6, -9, -12, -15, -18, -21]

const objects: SceneObjectConfig[] = [
  {
    id: 'ground',
    type: 'primitive',
    geometry: 'plane',
    geometryArgs: [60, 60],
    rotation: [-90, 0, 0],
    position: [0, -0.51, -10],
    receiveShadow: true,
    material: { color: '#060810', roughness: 1 },
  },
]

ROWS.forEach((z, ri) => {
  COLS.forEach((x, ci) => {
    objects.push({
      id: `box-${ri}-${ci}`,
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [0.8, 0.8, 0.8],
      position: [x, 0, z],
      castShadow: true,
      receiveShadow: true,
      material: {
        color: ROW_COLORS[ri],
        metalness: 0.15,
        roughness: 0.55,
      },
    })
  })
})

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [0, 2.5, 10], target: [0, 0, -6], fov: 55 },
  controls: { type: 'orbit', enableDamping: true, minDistance: 2, maxDistance: 30 },

  renderer: {
    antialias: true,
    shadows: 'pcfsoft',
    toneMapping: 'aces',
    toneMappingExposure: 1.0,
    background: '#080b12',
  },

  environment: { preset: 'studio', background: false, intensity: 0.35 },

  lights: [
    { type: 'ambient', intensity: 0.5 },
    {
      type: 'directional',
      position: [5, 10, 5],
      intensity: 1.2,
      castShadow: true,
      shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
  ],

  objects,
  // Start without fog — Off button is the initial active state
}

// ─── State ────────────────────────────────────────────────────────────────────

type FogMode = 'off' | 'linear' | 'exp2'

let fogMode: FogMode = 'off'
// Use a contrasting fog color so the effect is clearly visible against #080b12
let fogColor   = '#4a5568'
let fogNear    = 1
let fogFar     = 18
let fogDensity = 0.06

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const btnOff    = document.getElementById('btn-off')    as HTMLButtonElement
const btnLinear = document.getElementById('btn-linear') as HTMLButtonElement
const btnExp2   = document.getElementById('btn-exp2')   as HTMLButtonElement

const linearControls  = document.getElementById('linear-controls')!
const exp2Controls    = document.getElementById('exp2-controls')!

const nearSlider    = document.getElementById('near-slider')    as HTMLInputElement
const farSlider     = document.getElementById('far-slider')     as HTMLInputElement
const densitySlider = document.getElementById('density-slider') as HTMLInputElement

const nearVal    = document.getElementById('near-val')!
const farVal     = document.getElementById('far-val')!
const densityVal = document.getElementById('density-val')!

const swatches = document.querySelectorAll<HTMLButtonElement>('.color-swatch')

// ─── Apply fog ────────────────────────────────────────────────────────────────

function buildFogConfig(): FogConfig | undefined {
  if (fogMode === 'linear') return { type: 'linear', color: fogColor, near: fogNear, far: fogFar }
  if (fogMode === 'exp2')   return { type: 'exp2',   color: fogColor, density: fogDensity }
  return undefined
}

function applyFog(instance: Awaited<ReturnType<typeof mount>>) {
  instance.update({ fog: buildFogConfig() })
}

// ─── Panel wiring ─────────────────────────────────────────────────────────────

function setupPanel(instance: Awaited<ReturnType<typeof mount>>) {
  function setMode(m: FogMode) {
    fogMode = m
    btnOff.classList.toggle('active',    m === 'off')
    btnLinear.classList.toggle('active', m === 'linear')
    btnExp2.classList.toggle('active',   m === 'exp2')
    linearControls.style.display = m === 'linear' ? '' : 'none'
    exp2Controls.style.display   = m === 'exp2'   ? '' : 'none'
    applyFog(instance)
  }

  btnOff.addEventListener('click',    () => setMode('off'))
  btnLinear.addEventListener('click', () => setMode('linear'))
  btnExp2.addEventListener('click',   () => setMode('exp2'))

  // Color swatches
  swatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      fogColor = swatch.dataset.color!
      swatches.forEach((s) => s.classList.toggle('active', s === swatch))
      applyFog(instance)
    })
  })

  // Sliders
  nearSlider.addEventListener('input', () => {
    fogNear = parseFloat(nearSlider.value)
    nearVal.textContent = nearSlider.value
    applyFog(instance)
  })

  farSlider.addEventListener('input', () => {
    fogFar = parseFloat(farSlider.value)
    farVal.textContent = farSlider.value
    applyFog(instance)
  })

  densitySlider.addEventListener('input', () => {
    fogDensity = parseFloat(densitySlider.value)
    densityVal.textContent = densitySlider.value
    applyFog(instance)
  })
}

// ─── Mount ────────────────────────────────────────────────────────────────────

async function init() {
  const instance = await mount(document.getElementById('app')!, { config })
  setupPanel(instance)
}

init()
