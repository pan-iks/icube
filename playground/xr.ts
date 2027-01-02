import { mount } from '../src/vanilla'
import type { SceneConfig, SceneObjectConfig } from '../src/vanilla'
import { xr } from '../src/modules/xr'

// A house with selectable floors: a 1:20 model on a table in AR, real size in VR.
// Needs a phone with ARCore or a headset, and https – or localhost, e.g. through `adb reverse`.

const floor = (index: number): SceneObjectConfig => ({
  id: `floor-${index}`,
  type: 'primitive',
  geometry: 'box',
  geometryArgs: [6, 2.8, 5],
  position: [0, 1.4 + index * 3, 0],
  selectable: true,
  castShadow: true,
  receiveShadow: true,
  material: { color: ['#d9c7a8', '#c9d6df', '#b8cbb0'][index]!, roughness: 0.9 },
  tooltip: { content: `Floor ${index + 1}`, trigger: 'hover', position: [0, 0, 3] },
})

const config: SceneConfig = {
  camera: { position: [10, 8, 14], target: [0, 4, 0], fov: 45 },
  controls: { type: 'orbit' },
  renderer: { shadows: 'pcfsoft', background: '#dfe6ec' },
  lights: [
    { type: 'hemisphere', skyColor: '#ffffff', groundColor: '#8d8674', intensity: 1.5 },
    { type: 'directional', position: [8, 14, 6], intensity: 2, castShadow: true },
  ],
  objects: [
    {
      id: 'ground',
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [60, 0.1, 60],
      position: [0, -0.06, 0],
      receiveShadow: true,
      material: { color: '#8fa36b', roughness: 1 },
    },
    floor(0),
    floor(1),
    floor(2),
    {
      id: 'sign',
      type: 'primitive',
      geometry: 'torus',
      geometryArgs: [0.8, 0.15, 16, 48],
      position: [0, 10.2, 0],
      material: { color: '#e2574c' },
    },
  ],
  animations: [
    {
      id: 'spin',
      targetId: 'sign',
      trigger: 'load',
      duration: 4,
      repeat: -1,
      ease: 'none',
      keyframes: [{ at: 0, rotation: [0, 0, 0] }, { at: 1, rotation: [0, 360, 0] }],
    },
  ],
  modules: {
    xr: { ar: { scale: 0.05, hide: ['ground'] } },
  },
}

const info = document.getElementById('info')!

/** Why there is no button */
function explain() {
  if (!window.isSecureContext) return `${location.origin} is not secure, so the browser hides AR and VR. Use https or localhost.`
  if (!navigator.xr) return 'This browser has no WebXR. On Android use Chrome.'
  return 'This device has no AR or VR. Android needs Google Play Services for AR.'
}

mount(document.getElementById('app')!, { config, modules: [xr] }).then((instance) => {
  instance.on('xr', (data) => {
    const { mode, ar, vr } = data as { mode: string | null; ar: boolean; vr: boolean }
    info.textContent = mode ? `Running: ${mode}` : ar || vr ? `AR: ${ar ? 'yes' : 'no'}, VR: ${vr ? 'yes' : 'no'}` : explain()
  })
})
