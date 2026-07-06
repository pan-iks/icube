import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SceneConfigurator } from '../src/index'
import type { SceneConfig, ObjectSelectEvent } from '../src/index'

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [6, 4, 8], target: [0, 1, 0], fov: 45 },
  controls: { type: 'orbit', enableDamping: true, minDistance: 3, maxDistance: 25 },

  renderer: {
    antialias: true,
    shadows: 'pcfsoft',
    toneMapping: 'aces',
    toneMappingExposure: 1.1,
  },

  environment: { preset: 'city', background: false, intensity: 0.7 },

  lights: [
    { type: 'ambient', intensity: 0.35 },
    {
      type: 'directional',
      position: [8, 12, 6],
      intensity: 1.5,
      castShadow: true,
      shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
  ],

  assets: [
    {
      id: 'water-pump-station',
      src: './assets/models/water-pump-station-fbx/water-pump-station.fbx',
    },
  ],

  // Tree structure: children may be inline nested objects (a whole subtree) or bare id
  // references — both forms are flattened into the global object map at normalize time.
  // Inline objects without an `id` get an auto-generated one from their tree path.
  objects: [
    {
      id: 'station',
      type: 'group',
      position: [0, 0, 0],
      children: [
        // Nested model — defined right here instead of as a separate top-level object
        {
          id: 'pump-station',
          type: 'model',
          assetId: 'water-pump-station',
          castShadow: true,
          receiveShadow: true,
          interactive: true,
          selectable: true,
          tooltip: { content: 'Water Pump Station · FBX', position: [0, 2.5, 0] },
        },
        // Inline sensor marker — has an id, so it can be targeted by events/animations
        {
          id: 'sensor-a',
          type: 'primitive',
          geometry: 'sphere',
          geometryArgs: [0.15, 16, 16],
          position: [1.4, 0.6, 1.1],
          material: { color: '#22d3ee', emissive: '#22d3ee', emissiveIntensity: 0.6 },
          interactive: true,
          selectable: true,
          tooltip: { content: 'Pressure sensor A', position: [0, 0.4, 0] },
        },
        // Anonymous inline marker — gets auto-id "station/2" (index in children)
        {
          type: 'primitive',
          geometry: 'box',
          geometryArgs: [0.2, 0.2, 0.2],
          position: [-1.2, 0.5, -0.9],
          material: { color: '#f59e0b' },
        },
      ],
    },
  ],

  selection: { color: '#22d3ee', emissiveIntensity: 0.6 },
}

function App() {
  const handleSelect = (e: ObjectSelectEvent) => {
    console.log('[water-pump-station] selected:', e.objectId, e.objectConfig)
  }

  return (
    <SceneConfigurator
      config={config}
      onObjectSelect={handleSelect}
      onReady={() => console.log('[water-pump-station] ready')}
    />
  )
}

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
