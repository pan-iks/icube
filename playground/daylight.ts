import { mount } from '../src/vanilla'
import type { SceneConfig, SceneObjectConfig } from '../src/vanilla'
import { daylight, getSunInfo } from '../src/modules/daylight'

// A room open from above with a window to the south (+Z). Its ceiling is `shadowOnly`:
// invisible, but the sun gets in only through the window.

const PLACE = { latitude: 50.0855, longitude: 14.4714, timeZone: 'Europe/Prague' }

const box = (
  id: string,
  size: [number, number, number],
  position: [number, number, number],
  color: string,
): SceneObjectConfig => ({
  id,
  type: 'primitive',
  geometry: 'box',
  geometryArgs: size,
  position,
  castShadow: true,
  receiveShadow: true,
  material: { color, roughness: 0.9 },
})

const date = document.getElementById('date') as HTMLInputElement
const time = document.getElementById('time') as HTMLInputElement
const info = document.getElementById('info')!

/** Time from the panel, e.g. 2026-12-21T12:00; also shows where the sun is */
function readTime() {
  const minutes = time.valueAsNumber
  const clock = [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':')
  const moment = `${date.value}T${clock}`
  const { elevation, azimuth } = getSunInfo({ ...PLACE, time: moment })
  info.textContent = `${clock} – elevation ${elevation.toFixed(1)}°, azimuth ${azimuth.toFixed(1)}°`
  return moment
}

const config: SceneConfig = {
  camera: { position: [7, 9, 9], target: [0, 0.5, 0], fov: 45 },
  controls: { type: 'orbit' },
  renderer: { shadows: 'pcfsoft', toneMapping: 'aces', background: '#dfe6ec' },
  objects: [
    box('ground', [40, 0.1, 40], [0, -0.15, 0], '#8fa36b'),
    box('floor', [6, 0.1, 5], [0, -0.05, 0], '#c79a63'),
    box('wall-north', [6, 2.6, 0.2], [0, 1.3, -2.4], '#f4f1ec'),
    box('wall-west', [0.2, 2.6, 5], [-2.9, 1.3, 0], '#f4f1ec'),
    box('wall-east', [0.2, 2.6, 5], [2.9, 1.3, 0], '#f4f1ec'),
    box('wall-south-1', [1.8, 2.6, 0.2], [-2.1, 1.3, 2.4], '#f4f1ec'),
    box('wall-south-2', [1.8, 2.6, 0.2], [2.1, 1.3, 2.4], '#f4f1ec'),
    box('sill', [2.4, 0.8, 0.2], [0, 0.4, 2.4], '#f4f1ec'),
    box('table', [1.4, 0.7, 0.8], [0.6, 0.35, 0.2], '#6b7f94'),
    box('ceiling', [6, 0.1, 5], [0, 2.65, 0], '#ffffff'),
  ],
  modules: {
    daylight: { ...PLACE, time: readTime(), shadow: { radius: 12 }, shadowOnly: ['ceiling'] },
  },
}

mount(document.getElementById('app')!, { config, modules: [daylight] }).then((instance) => {
  for (const input of [date, time]) {
    input.addEventListener('input', () => instance.updateModule('daylight', { time: readTime() }))
  }
})
