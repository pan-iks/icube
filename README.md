# icube

JSON-driven 3D scene configurator for React and vanilla JS, powered by Three.js.

Define your scene in a plain JSON config and render it as a React component or embed it in any webpage with a single function call. No Three.js knowledge required for common use cases.

## Features

- **Declarative config** — models, lights, camera, environment, animations all in JSON
- **Primitive geometry** — box, sphere, cylinder, plane, torus without any assets
- **GSAP animations** — scroll-driven, click/hover triggers, per-animation scroll range
- **Camera system** — perspective/orthographic, switchable controls (Orbit, Trackball, Fly)
- **Camera fly-to** — GSAP-animated camera moves with smooth target transitions
- **HTML tooltips** — overlay per object, hover/click/always trigger, controls auto-pause
- **Custom object events** — clicking/hovering 3D objects dispatches typed DOM events
- **DOM event bus** — two-way communication without component refs
- **TypeScript-first** — full type coverage, augmented HTMLElementEventMap

---

## Installation

```bash
npm install icube
```

**Peer dependencies** (install separately if not already present):

```bash
npm install three @react-three/fiber @react-three/drei react react-dom
```

---

## Quick start — React

```tsx
import { SceneConfigurator } from 'icube'
import type { SceneConfig } from 'icube'

const config: SceneConfig = {
  camera: { position: [0, 2, 6] },
  lights: [
    { type: 'ambient', intensity: 0.5 },
    { type: 'directional', position: [5, 10, 5], intensity: 1 },
  ],
  objects: [
    {
      id: 'box',
      type: 'primitive',
      geometry: 'box',
      material: { color: '#4f9cf9' },
    },
  ],
}

export function App() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <SceneConfigurator
        config={config}
        onReady={() => console.log('scene ready')}
        onObjectSelect={(id) => console.log('selected', id)}
      />
    </div>
  )
}
```

---

## Quick start — Vanilla JS

```html
<div id="scene" style="width:100vw;height:100vh"></div>

<script type="module">
  import { mount } from 'icube/vanilla'

  const instance = mount(document.getElementById('scene'), {
    config: {
      camera: { position: [0, 2, 6] },
      lights: [{ type: 'ambient', intensity: 0.6 }],
      objects: [
        { id: 'box', type: 'primitive', geometry: 'box', material: { color: '#f97316' } },
      ],
    },
    onReady: () => console.log('ready'),
  })

  // Imperative control
  instance.select('box')
  instance.unmount()
</script>
```

Or load the IIFE build directly (no bundler needed):

```html
<script src="dist/icube.iife.js"></script>
<script>
  ICube.mount(document.getElementById('scene'), { config })
</script>
```

---

## Config reference

All fields are optional unless marked **required**.

### Top-level

```ts
interface SceneConfig {
  version?: '1'
  degreesRotation?: boolean   // treat rotation values as degrees (default: true)
  camera: CameraConfig        // required
  controls?: ControlsConfig | ControlsConfig[]
  activeControls?: string     // ID of initially active controls preset
  renderer?: RendererConfig
  lights?: LightConfig[]
  environment?: EnvironmentConfig
  assets?: AssetConfig[]      // model asset registry
  objects?: SceneObjectConfig[]
  animations?: AnimationConfig[]
  selection?: SelectionConfig
}
```

---

### `camera`

```ts
// Perspective (default)
{
  type?: 'perspective'
  position: [x, y, z]   // required
  target?: [x, y, z]    // look-at point, default [0,0,0]
  fov?: number           // field of view in degrees, default 75
  near?: number
  far?: number
}

// Orthographic
{
  type: 'orthographic'
  position: [x, y, z]
  target?: [x, y, z]
  zoom?: number
  near?: number
  far?: number
}
```

---

### `controls`

Single config or an array of named presets. Switch at runtime via `icube:cmd:set-controls`.

```ts
// Orbit (default)
{ id?: string; type?: 'orbit'; enablePan?: boolean; enableZoom?: boolean;
  minDistance?: number; maxDistance?: number; minPolarAngle?: number; maxPolarAngle?: number;
  autoRotate?: boolean; autoRotateSpeed?: number; enableDamping?: boolean; dampingFactor?: number }

// Trackball
{ id?: string; type: 'trackball'; rotateSpeed?: number; zoomSpeed?: number; panSpeed?: number }

// Fly
{ id?: string; type: 'fly'; movementSpeed?: number; rollSpeed?: number; dragToLook?: boolean }

// Disabled
{ id?: string; type: 'none' }
```

**Array example** — start with orbit, switch to fly at runtime:

```json
"controls": [
  { "id": "orbit", "type": "orbit", "enableDamping": true },
  { "id": "fly",   "type": "fly",   "movementSpeed": 2 }
],
"activeControls": "orbit"
```

---

### `renderer`

```ts
{
  antialias?: boolean
  shadows?: boolean | 'basic' | 'pcf' | 'pcfsoft' | 'vsm'
  toneMapping?: 'none' | 'linear' | 'reinhard' | 'cineon' | 'aces'
  toneMappingExposure?: number
  pixelRatio?: number | 'device'
  alpha?: boolean
  background?: string   // CSS color
}
```

---

### `lights`

```ts
{ type: 'ambient';     intensity?: number; color?: string }
{ type: 'hemisphere';  intensity?: number; skyColor?: string; groundColor?: string }
{ type: 'directional'; position: Vec3; intensity?: number; castShadow?: boolean; shadow?: ShadowConfig }
{ type: 'point';       position: Vec3; intensity?: number; distance?: number; decay?: number }
{ type: 'spot';        position: Vec3; angle?: number; penumbra?: number; intensity?: number; castShadow?: boolean }
```

---

### `environment`

Uses Drei's built-in HDRI presets or a custom URL.

```ts
{
  preset?: 'apartment' | 'city' | 'dawn' | 'forest' | 'lobby'
         | 'night' | 'park' | 'studio' | 'sunset' | 'warehouse'
  hdriUrl?: string      // custom HDRI URL (mutually exclusive with preset)
  background?: boolean  // show as scene background
  blur?: number
  intensity?: number
}
```

---

### `objects`

Flat list of scene objects. Build hierarchy with `children` (array of IDs).

**Common fields (all object types):**

```ts
{
  id: string              // required, must be unique
  name?: string
  position?: [x, y, z]   // default [0,0,0]
  rotation?: [x, y, z]   // Euler angles (degrees by default)
  scale?: number | [x, y, z]
  visible?: boolean
  castShadow?: boolean
  receiveShadow?: boolean
  children?: string[]     // IDs of child objects (nested transforms)
  interactive?: boolean   // enables pointer events
  selectable?: boolean    // clicking sets this as selected
  events?: ObjectEvents   // custom DOM events (see Custom object events)
  tooltip?: TooltipConfig // HTML overlay (see Tooltips)
}
```

#### `type: 'primitive'`

Inline geometry — no asset loading required.

```ts
{
  type: 'primitive'
  geometry?: 'box' | 'sphere' | 'cylinder' | 'plane' | 'torus'  // default: 'box'
  geometryArgs?: number[]
  material?: {
    color?: string; metalness?: number; roughness?: number
    wireframe?: boolean; transparent?: boolean; opacity?: number
    emissive?: string; emissiveIntensity?: number
  }
}
```

Geometry args by type:

| geometry | args |
|---|---|
| `box` | `[width, height, depth]` |
| `sphere` | `[radius, widthSegments, heightSegments]` |
| `cylinder` | `[radiusTop, radiusBottom, height, radialSegments]` |
| `plane` | `[width, height]` |
| `torus` | `[radius, tube, radialSegments, tubularSegments]` |

#### `type: 'model'`

References an asset from the `assets` registry. Formats: `.glb`, `.gltf`, `.fbx`.

```json
"assets": [{ "id": "car", "src": "./models/car.glb" }],
"objects": [
  { "id": "car-1", "type": "model", "assetId": "car" },
  { "id": "car-2", "type": "model", "assetId": "car", "position": [5, 0, 0] }
]
```

Material overrides by mesh name:

```json
"materialOverrides": {
  "Body": { "color": "#ff0000", "metalness": 0.8 }
}
```

#### `type: 'group'`

Invisible transform container. Use with `children` to build hierarchies.

```json
{ "id": "car-rig", "type": "group", "children": ["car-body", "wheel-fl", "wheel-fr"] }
```

---

### `animations`

GSAP-powered keyframe animations.

```ts
{
  id: string
  targetId: string            // ID of object to animate
  trigger: 'scroll' | 'click' | 'hover' | 'load'
  keyframes: Array<{
    at: number                // 0–1 progress within this animation
    position?: [x, y, z]
    rotation?: [x, y, z]
    scale?: number | [x, y, z]
    opacity?: number
  }>
  duration?: number           // seconds (non-scroll triggers)
  delay?: number
  ease?: string               // GSAP ease string, e.g. 'power2.inOut'
  scrollRange?: [start, end]  // 0–1 fraction of total page scroll, default [0,1]
  triggerElementId?: string   // DOM element ID for click/hover triggers
  repeat?: number             // -1 = infinite
  yoyo?: boolean
}
```

**Scroll fly-in during first half of page:**

```json
{
  "id": "fly-in",
  "targetId": "box",
  "trigger": "scroll",
  "scrollRange": [0, 0.5],
  "keyframes": [
    { "at": 0, "position": [0, -20, 0] },
    { "at": 1, "position": [0,   0, 0] }
  ]
}
```

---

### `selection`

Visual highlight applied to the selected object.

```ts
{
  color?: string              // emissive color, default '#00aaff'
  emissiveIntensity?: number  // default 0.5
}
```

---

## Tooltips

HTML overlay anchored to any object in 3D space.

```ts
{
  tooltip: {
    content: string             // HTML string or plain text
    trigger?: 'hover' | 'click' | 'always'  // default: 'hover'
    position?: [x, y, z]       // offset in the object's LOCAL space, default [0,1.5,0]
                               // for scaled objects: divide desired world offset by scale
                               // e.g. scale=0.012 → position [0,125,0] ≈ 1.5 world units above
    className?: string          // when set, all default styling is replaced by this class
  }
}
```

- Text is selectable and copyable
- While the pointer is inside the tooltip, camera controls are automatically paused
- 150 ms debounce prevents flickering when moving from mesh to tooltip element

**Custom styling via class:**

```css
.my-tooltip {
  background: white;
  color: #111;
  padding: 8px 14px;
  border-radius: 4px;
  font-size: 12px;
  pointer-events: auto;
}
```

```json
"tooltip": { "content": "<strong>Product A</strong>", "className": "my-tooltip" }
```

---

## Custom object events

Fire DOM events when users interact with 3D objects.

```json
"events": {
  "click":      { "type": "product-selected", "detail": { "sku": "ABC-123" } },
  "hoverEnter": "product-hover-start",
  "hoverLeave": "product-hover-end"
}
```

Shorthand (string) = event type only. Full form adds extra `detail` fields.

All object events are dispatched on the container element with `{ objectId, objectConfig, ...extraDetail }` in `event.detail`:

```js
container.addEventListener('product-selected', (e) => {
  console.log(e.detail.objectId, e.detail.sku)
})
```

Supported triggers: `click`, `hoverEnter`, `hoverLeave`.

---

## Command events (outside → scene)

Dispatch on the scene container element to control the scene programmatically.

| Event | Detail | Effect |
|---|---|---|
| `icube:cmd:select` | `{ id: string \| null }` | Select / deselect object |
| `icube:cmd:camera` | `{ position?, target?, duration?, controls? }` | GSAP camera fly-to |
| `icube:cmd:set-controls` | `{ id: string \| null }` | Switch controls preset |
| `icube:cmd:animate` | `{ id, action: 'play'\|'pause'\|'stop'\|'reverse' }` | Control animation |
| `icube:cmd:update-object` | `{ id, ...Partial<SceneObjectConfig> }` | Patch object config |
| `icube:cmd:update-config` | `Partial<SceneConfig>` | Patch scene config |

```js
const container = document.querySelector('#scene div')

// Fly camera to a position, then re-enable orbit controls
container.dispatchEvent(new CustomEvent('icube:cmd:camera', {
  bubbles: true,
  detail: {
    position: [5, 3, 8],
    target: [0, 0, 0],
    duration: 1.4,
    controls: 'orbit',
  },
}))

// Switch to fly controls
container.dispatchEvent(new CustomEvent('icube:cmd:set-controls', {
  bubbles: true,
  detail: { id: 'fly' },
}))
```

---

## Outgoing events (scene → outside)

Dispatched on the container element:

| Event | Detail |
|---|---|
| `icube:ready` | `{}` |
| `icube:select` | `{ objectId: string \| null, objectConfig? }` |
| `icube:hover` | `{ objectId: string \| null, objectConfig? }` |

```js
container.addEventListener('icube:select', (e) => {
  console.log('selected:', e.detail.objectId)
})
```

All event types are declared in the global `HTMLElementEventMap` augmentation — you get full TypeScript autocomplete on `addEventListener`.

---

## Vanilla JS API

```ts
import { mount } from 'icube/vanilla'

const instance = mount(element, {
  config: SceneConfig | string,       // config object or URL to JSON
  onReady?: () => void,
  onObjectSelect?: (id: string | null) => void,
  onObjectHover?: (id: string | null) => void,
  onLoading?: (isLoading: boolean, progress: number) => void,
})

instance.select(id: string | null): void
instance.setControls(id: string | null): void
instance.update(patch: Partial<SceneConfig>): void
instance.updateObject(id: string, patch: Partial<SceneObjectConfig>): void
instance.playAnimation(id: string): void
instance.pauseAnimation(id: string): void
instance.stopAnimation(id: string): void
instance.on(event: 'select' | 'hover' | 'ready', handler: Function): () => void
instance.unmount(): void
```

---

## React imperative handle

```tsx
import { useRef } from 'react'
import { SceneConfigurator, type SceneHandle } from 'icube'

const ref = useRef<SceneHandle>(null)

<SceneConfigurator ref={ref} config={config} />

ref.current?.select('box')
ref.current?.flyTo({ position: [5, 3, 8], target: [0, 0, 0], duration: 1.2 })
```

---

## Development

```bash
git clone …
cd icube
npm install
npm run dev        # playground dev server
npm run build      # dist/icube.es.js + dist/icube.iife.js
npm run typecheck  # TypeScript check
npm run lint       # ESLint
```

Playground pages available at `http://localhost:5173`:

| Path | Description |
|---|---|
| `/` | Main React playground |
| `/vanilla.html` | IIFE embed test |
| `/cube3x3.html` | 3×3×3 cube scroll animation (React) |
| `/cube3x3-vanilla.html` | 3×3×3 cube scroll animation (vanilla) |
| `/camera-tour.html` | Camera fly-to + orbit controls + tooltips (React) |
| `/camera-tour-vanilla.html` | Camera fly-to + orbit controls + tooltips (vanilla) |
| `/loading.html` | Loading state — progress bar overlay, GLB + GLTF (React) |
| `/loading-vanilla.html` | Loading state — progress bar overlay, GLB + GLTF (vanilla) |
| `/error-handling.html` | Error handling — broken URLs → wireframe placeholder + `icube:error` event panel (vanilla) |
| `/fog.html` | Fog — linear / exp² with live near·far·density·color controls (vanilla) |
| `/text.html` | 3D text — labels, title, multiline, outline (vanilla) |
