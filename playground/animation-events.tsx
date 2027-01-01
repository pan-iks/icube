import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SceneConfigurator } from '../src/index'
import type { SceneConfig, AnimationLifecycleEvent } from '../src/index'

const config: SceneConfig = {
  version: '1',
  degreesRotation: true,

  camera: { position: [0, 3, 8], target: [0, 0.6, 0], fov: 50 },
  controls: { type: 'orbit', enableDamping: true, minDistance: 3, maxDistance: 16 },

  renderer: { antialias: true, shadows: 'pcfsoft', toneMapping: 'aces', toneMappingExposure: 1.05 },
  environment: { preset: 'city', background: false, intensity: 0.5 },

  lights: [
    { type: 'ambient', intensity: 0.5 },
    {
      type: 'directional', position: [5, 8, 4], intensity: 1.3,
      castShadow: true, shadow: { mapSize: [2048, 2048], bias: -0.0001 },
    },
  ],

  objects: [
    {
      id: 'ground',
      type: 'primitive',
      geometry: 'plane',
      geometryArgs: [20, 20],
      rotation: [-90, 0, 0],
      position: [0, -0.01, 0],
      receiveShadow: true,
      material: { color: '#15151f', roughness: 0.95 },
    },

    // click → plays 'box-spin' (repeat: 1, so it fires start → repeat → complete)
    {
      id: 'box-click',
      type: 'primitive',
      geometry: 'box',
      geometryArgs: [1.2, 1.2, 1.2],
      position: [-2.5, 0.6, 0],
      interactive: true,
      selectable: true,
      castShadow: true,
      material: { color: '#f97316', metalness: 0.3, roughness: 0.4 },
      interactions: {
        click: [{ type: 'playAnimation', animationId: 'box-spin', mode: 'play' }],
      },
      tooltip: {
        content: 'click — spins twice (repeat: 1)',
        trigger: 'hover',
        position: [0, 1.1, 0],
      },
    },

    // hover in/out → plays/reverses 'sphere-bounce' (demonstrates reverseComplete)
    {
      id: 'sphere-hover',
      type: 'primitive',
      geometry: 'sphere',
      geometryArgs: [0.7, 32, 32],
      position: [0, 0.7, 0],
      interactive: true,
      selectable: true,
      castShadow: true,
      material: { color: '#6366f1', metalness: 0.4, roughness: 0.3 },
      interactions: {
        hoverEnter: [{ type: 'playAnimation', animationId: 'sphere-bounce', mode: 'play' }],
        hoverLeave: [{ type: 'playAnimation', animationId: 'sphere-bounce', mode: 'reverse' }],
      },
      tooltip: {
        content: 'hover — start on in, reverseComplete on out',
        trigger: 'hover',
        position: [0, 1.2, 0],
      },
    },

    // plays on load, repeat: -1 (infinite) → only 'start' then endless 'repeat', never 'complete'
    {
      id: 'torus-load',
      type: 'primitive',
      geometry: 'torus',
      geometryArgs: [0.6, 0.22, 24, 64],
      position: [2.5, 0.6, 0],
      castShadow: true,
      material: { color: '#22d3ee', metalness: 0.5, roughness: 0.2 },
      tooltip: {
        content: 'auto-plays on load — repeat: -1, never completes',
        trigger: 'hover',
        position: [0, 1, 0],
      },
    },
  ],

  animations: [
    {
      // trigger: 'manual' — driven entirely by box-click's own `interactions` above, not
      // by a DOM element/canvas click. See AnimationsPanel's hint in the editor for why.
      id: 'box-spin',
      targetId: 'box-click',
      trigger: 'manual',
      duration: 0.6,
      repeat: 1,
      ease: 'power2.inOut',
      keyframes: [{ at: 0 }, { at: 1, rotation: [0, 360, 0] }],
    },
    {
      id: 'sphere-bounce',
      targetId: 'sphere-hover',
      trigger: 'manual',
      duration: 0.4,
      ease: 'power2.out',
      keyframes: [{ at: 0 }, { at: 1, position: [0, 1.3, 0], scale: 1.15 }],
    },
    {
      id: 'torus-pulse',
      targetId: 'torus-load',
      trigger: 'load',
      duration: 1,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      keyframes: [{ at: 0 }, { at: 1, scale: 1.3 }],
    },
  ],

  selection: { color: '#facc15', emissiveIntensity: 0.5 },
}

// ─── Live event log — icube:animation via the onAnimationEvent prop ───────────
// (the same data is also available as a raw DOM event — see the icube:animation
// listener commented below — and via vanilla's instance.on('animation', handler))

const STATE_COLOR: Record<AnimationLifecycleEvent['state'], string> = {
  start: '#38bdf8',
  complete: '#4ade80',
  repeat: '#fbbf24',
  reverseComplete: '#c084fc',
}

const logEl = document.getElementById('log')!

function handleAnimationEvent(e: AnimationLifecycleEvent) {
  const row = document.createElement('div')
  row.className = 'log-row'
  row.innerHTML =
    `<span class="log-id">${e.id}</span>` +
    `<span class="log-state" style="color:${STATE_COLOR[e.state]}">${e.state}</span>`
  logEl.prepend(row)
  while (logEl.children.length > 12) logEl.lastElementChild?.remove()
}

// Equivalent raw-DOM-event version (works with the React component too — it dispatches
// the event on its own container element regardless of whether onAnimationEvent is set):
//
// document.getElementById('app')!.addEventListener('icube:animation', (e) => {
//   handleAnimationEvent((e as CustomEvent<AnimationLifecycleEvent>).detail)
// })

function App() {
  return (
    <SceneConfigurator
      config={config}
      onAnimationEvent={handleAnimationEvent}
      onReady={() => console.log('[animation-events] ready')}
    />
  )
}

createRoot(document.getElementById('app')!).render(
  <StrictMode><App /></StrictMode>,
)
