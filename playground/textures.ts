import { mount } from '../src/vanilla'
import type { SceneConfig } from '../src/vanilla'

const SIZE = 256

// Textures are generated as data URLs to keep this demo free of binary assets.
function draw(paint: (ctx: CanvasRenderingContext2D) => void): string {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  paint(canvas.getContext('2d')!)
  return canvas.toDataURL('image/png')
}

const checker = draw((ctx) => {
  const cell = SIZE / 8
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < 8; y++) {
      ctx.fillStyle = (x + y) % 2 ? '#f97316' : '#fef3c7'
      ctx.fillRect(x * cell, y * cell, cell, cell)
    }
  }
})

// Vertical ridges: the normal leans left, then right, across each stripe
const ridges = draw((ctx) => {
  const image = ctx.createImageData(SIZE, SIZE)
  for (let i = 0; i < SIZE * SIZE; i++) {
    const nx = 0.6 * Math.sin(((i % SIZE) / SIZE) * Math.PI * 16)
    const nz = Math.sqrt(1 - nx * nx)
    image.data.set([(nx * 0.5 + 0.5) * 255, 127.5, (nz * 0.5 + 0.5) * 255, 255], i * 4)
  }
  ctx.putImageData(image, 0, 0)
})

const config: SceneConfig = {
  camera: { position: [0, 1, 7], fov: 50 },
  controls: { type: 'orbit', enableDamping: true },
  renderer: { background: '#080b12' },
  lights: [
    { type: 'ambient', intensity: 0.5 },
    { type: 'directional', position: [5, 5, 5], intensity: 2 },
  ],
  objects: [
    { id: 'map', type: 'primitive', geometry: 'sphere', geometryArgs: [0.9, 48, 48], position: [-3, 0, 0], material: { map: checker } },
    { id: 'normal-map', type: 'primitive', geometry: 'sphere', geometryArgs: [0.9, 48, 48], material: { color: '#6366f1', normalMap: ridges } },
    // Missing file: keeps its plain green material and fires icube:error
    { id: 'broken', type: 'primitive', geometry: 'sphere', geometryArgs: [0.9, 48, 48], position: [3, 0, 0], material: { color: '#4ade80', map: './missing.png' } },
  ],
}

mount(document.getElementById('app')!, { config })
