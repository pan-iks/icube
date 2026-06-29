import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SceneConfigurator } from '../src/index'
import type { SceneConfig, ObjectSelectEvent } from '../src/index'
import sceneConfig from './scene.config.json'

function App() {
  const handleSelect = (e: ObjectSelectEvent) => {
    console.log('[icube] selected:', e.objectId, e.objectConfig)
  }

  // #app is already position:fixed inset:0 — no wrapper needed.
  // SceneConfigurator's own div becomes the direct child of #app,
  // so sceneEl.querySelector('div') finds the right element for custom events.
  return (
    <SceneConfigurator
      config={sceneConfig as SceneConfig}
      onObjectSelect={handleSelect}
      onReady={() => console.log('[icube] ready')}
    />
  )
}

// Wire up the control buttons via Custom Events
const sceneEl = document.getElementById('app')!

const getSceneContainer = () => {
  const el = sceneEl.querySelector<HTMLDivElement>('div')
  if (!el) console.warn('[icube playground] Scene container not found — is SceneConfigurator mounted?')
  return el
}

document.getElementById('btn-env-city')?.addEventListener('click', () => {
  getSceneContainer()?.dispatchEvent(
    new CustomEvent('icube:cmd:update-config', {
      bubbles: true,
      detail: { environment: { preset: 'city', background: true, intensity: 1 } },
    }),
  )
})

document.getElementById('btn-env-studio')?.addEventListener('click', () => {
  getSceneContainer()?.dispatchEvent(
    new CustomEvent('icube:cmd:update-config', {
      bubbles: true,
      detail: { environment: { hdriUrl: '/assets/hdr/monochrome_studio_02_1k.hdr', background: true, intensity: 1 } },
    }),
  )
})

document.getElementById('btn-select')?.addEventListener('click', () => {
  getSceneContainer()?.dispatchEvent(
    new CustomEvent('icube:cmd:select', { bubbles: true, detail: { id: 'mic_1' } }),
  )
})

document.getElementById('btn-deselect')?.addEventListener('click', () => {
  getSceneContainer()?.dispatchEvent(
    new CustomEvent('icube:cmd:select', { bubbles: true, detail: { id: null } }),
  )
})

document.getElementById('btn-controls-orbit')?.addEventListener('click', () => {
  getSceneContainer()?.dispatchEvent(
    new CustomEvent('icube:cmd:set-controls', { bubbles: true, detail: { id: 'orbit' } }),
  )
})

document.getElementById('btn-controls-none')?.addEventListener('click', () => {
  getSceneContainer()?.dispatchEvent(
    new CustomEvent('icube:cmd:set-controls', { bubbles: true, detail: { id: 'none' } }),
  )
})

// Listen for object custom events defined in scene config
sceneEl.addEventListener('mic-click', (e) => {
  const detail = (e as CustomEvent).detail
  console.log('[icube] mic-click:', detail.label, '| objectId:', detail.objectId)
})
sceneEl.addEventListener('mic-hover-enter', (e) => {
  const detail = (e as CustomEvent).detail
  console.log('[icube] mic-hover-enter:', detail.objectId)
})
sceneEl.addEventListener('mic-hover-leave', () => {
  console.log('[icube] mic-hover-leave')
})

const root = createRoot(sceneEl)
root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)
