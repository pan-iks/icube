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
- **Interactions** — click/hover a 3D object to fire events, switch cameras, play animations, or patch properties — no host JS needed
- **AR and VR** — optional module: the scene on a table through a phone, or around you in a headset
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
npm install @react-three/postprocessing  # only if you use config.postprocessing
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
  modules?: ModuleConfigs     // settings of optional modules, see Modules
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
  interactions?: Interactions // click/hover actions — events, camera, animation, property patch (see Interactions)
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
    map?: string        // color texture URL (multiplied with `color`)
    mapOffset?: [u, v]  // shifts `map`, default [0, 0]
    mapRepeat?: [u, v]  // how much of `map` the surface spans, default [1, 1]
    normalMap?: string  // normal map URL
  }
}
```

If a texture fails to load, the object keeps its plain material and `icube:error` is fired.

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

#### `type: 'camera'`

A camera as a regular scene node — it can be a child of any object (inherits the parent
transform) and animated via `animations[].targetId` like everything else.

```ts
{
  type: 'camera'
  cameraType?: 'perspective' | 'orthographic'  // default: 'perspective'
  fov?: number        // perspective, default 50
  zoom?: number       // orthographic, default 1
  near?: number
  far?: number
  target?: [x, y, z]  // world point to keep looking at (tracked every frame);
                      // omit to orient via `rotation`
  helper?: boolean    // wireframe gizmo while the camera is NOT active (authoring aid)
}
```

Pick the initial camera with top-level `activeCamera: '<camera-object-id>'`; without it the
standalone `camera` config is used. Switch at runtime:

```js
container.dispatchEvent(new CustomEvent('icube:cmd:set-camera', {
  bubbles: true,
  detail: { id: 'cam-detail' },   // null → back to config.camera
}))
// vanilla: instance.setCamera('cam-detail')
```

While a camera *object* is active, user controls (orbit/trackball/fly) are disabled — object
cameras are authored viewpoints (parented/animated); controls would fight their transform.
Switching back to the standalone camera (`id: null`) re-enables them.

**Switch cameras purely from config — no host JS needed** by adding a `setCamera` action to
any object's `interactions` (see [Interactions](#interactions) below):

```json
{ "id": "product-hotspot", "type": "primitive", "interactive": true,
  "interactions": { "click": [{ "type": "setCamera", "cameraId": "cam-detail" }] } }
```

**Orbiting camera rig** — camera parented to a spinning group, always facing the product:

```json
"objects": [
  { "id": "rig", "type": "group", "children": ["cam-orbit"] },
  { "id": "cam-orbit", "type": "camera", "position": [0, 2, 6], "target": [0, 1, 0], "helper": true }
],
"activeCamera": "cam-orbit",
"animations": [
  { "id": "rig-spin", "targetId": "rig", "trigger": "load", "duration": 12, "repeat": -1,
    "ease": "none", "keyframes": [ { "at": 0, "rotation": [0,0,0] }, { "at": 1, "rotation": [0,360,0] } ] }
]
```

---

### `animations`

GSAP-powered keyframe animations.

```ts
{
  id: string
  targetId: string            // ID of object to animate
  trigger: 'scroll' | 'click' | 'hover' | 'load' | 'manual'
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
  triggerElementId?: string   // DOM element ID for click/hover triggers (default: the scene container)
  repeat?: number             // -1 = infinite
  yoyo?: boolean
}
```

`trigger: 'click' | 'hover'` fires from `triggerElementId` (any DOM element on the page) or,
if unset, the scene container itself. **To trigger an animation from a scene object's own
click/hover — including animating a *different* object than the one clicked — use that
object's `interactions` with a `playAnimation` action** (see [Interactions](#interactions)),
not the animation's own trigger. This keeps every "when you click this 3D thing, do X" rule
in one place (the object), instead of split across objects and animations.

**`manual`** never auto-plays — drive it externally via the `icube:cmd:animate` event or the
vanilla `playAnimation()` / `pauseAnimation()` / `stopAnimation()` API:

```js
container.dispatchEvent(new CustomEvent('icube:cmd:animate', {
  bubbles: true,
  detail: { id: 'door-open', action: 'play' },   // 'play' | 'pause' | 'stop' | 'reverse'
}))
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

## Interactions

One place to declare everything that happens when a user clicks or hovers a 3D object — no
host page JS needed. Each trigger (`click` / `hoverEnter` / `hoverLeave`) runs a **list** of
actions, in order, so one click can fire a DOM event, switch camera, play an animation, and
tweak a property, all at once:

```ts
interactions?: {
  click?: InteractionAction[]
  hoverEnter?: InteractionAction[]
  hoverLeave?: InteractionAction[]
}
```

Requires `interactive: true` (or `selectable`) on the object so it receives pointer events.

### Action types

```ts
// Dispatch a custom DOM event on the scene container
{ type: 'fireEvent', eventType: string, detail?: Record<string, unknown> }

// Activate a camera object (or null for the standalone `camera` config)
{ type: 'setCamera', cameraId: string | null }

// Control an animations[] timeline by id
{ type: 'playAnimation', animationId: string, mode?: 'play' | 'pause' | 'stop' | 'reverse' }

// Instantly merge a patch into a scene object's config (no host JS, no animation)
{ type: 'patchObject', targetId?: string, patch: Partial<SceneObjectConfig> }
```

**`fireEvent`** — replaces the old `events` field. Dispatched on the container element with
`{ objectId, objectConfig, ...detail }`:

```json
"interactions": {
  "click": [{ "type": "fireEvent", "eventType": "product-selected", "detail": { "sku": "ABC-123" } }]
}
```
```js
container.addEventListener('product-selected', (e) => console.log(e.detail.objectId, e.detail.sku))
```

**`setCamera`** — see [camera objects](#type-camera) above. Special case: if `hoverEnter`
switches camera and `hoverLeave` does **not** itself include a `setCamera` action, the camera
active before the hover is automatically restored on hover-out — no need to remember/repeat it.

**`playAnimation`** — click one object, animate a *different* one (`targetId` on the
animation names what moves; this action just says what triggers it):

```json
{
  "objects": [
    { "id": "button", "type": "primitive", "interactive": true,
      "interactions": { "click": [{ "type": "playAnimation", "animationId": "spin-box" }] } },
    { "id": "box", "type": "primitive" }
  ],
  "animations": [
    { "id": "spin-box", "targetId": "box", "trigger": "manual", "duration": 1,
      "keyframes": [{ "at": 0, "rotation": [0,0,0] }, { "at": 1, "rotation": [0,360,0] }] }
  ]
}
```

**`patchObject`** — instant property change, e.g. a color swap on click:

```json
"interactions": {
  "click": [{ "type": "patchObject", "patch": { "material": { "color": "#22c55e" } } }]
}
```
Omit `targetId` to patch the object itself, or set it to patch another object by id. This is
a discrete, non-animated change — a tweened/animated version (color keyframes in
`animations[]`) is planned; `patchObject` stays useful alongside it for instant toggles.

**Multiple actions, one click:**

```json
"interactions": {
  "click": [
    { "type": "setCamera", "cameraId": "cam-detail" },
    { "type": "playAnimation", "animationId": "highlight-pulse" },
    { "type": "fireEvent", "eventType": "product-focused" }
  ]
}
```

---

## Modules

Optional features with their own entry point. A module that is not imported adds nothing to the bundle.
Pass the module in, and put its settings under its id in `config.modules`:

```tsx
import { SceneConfigurator } from 'icube'
import { daylight } from 'icube/modules/daylight'

const MODULES = [daylight]

<SceneConfigurator ref={ref} config={config} modules={MODULES} />

ref.current?.updateModule('daylight', { time: '2026-12-21T09:00' })  // merged into the settings
ref.current?.updateModule('daylight', null)                          // off
```

`updateModule` is cheap enough to call from a slider. Vanilla JS uses its own build of each module:

```js
import { mount } from 'icube/vanilla'
import { daylight } from 'icube/vanilla/modules/daylight'
const instance = await mount(element, { config, modules: [daylight] })
```

```html
<script src="icube.iife.js"></script>
<script src="modules/daylight.iife.js"></script>
<script>
  ICube.mount(element, { config, modules: [ICubeDaylight.daylight] })
</script>
```

### `daylight`

Sun, sky and shadows for a place, date and time. It brings its own lights, so leave the sun and ambient light out
of `config.lights`. Shadows need `renderer.shadows` and `castShadow` / `receiveShadow` on the objects.

```ts
modules: {
  daylight: {
    time?: string            // '2026-06-21T14:30' on the clock in timeZone; with an offset ('…Z') an exact moment. Default: now
    timeZone?: string        // e.g. 'Europe/Prague'. Default: the browser's
    latitude: number         // degrees, north positive
    longitude: number        // degrees, east positive
    north?: number           // where north is: degrees clockwise from -Z, seen from above. Default: 0
    sunIntensity?: number    // default: 3
    skyIntensity?: number    // default: 1.5
    background?: boolean     // color the background by the time of day. Default: true
    shadow?: {
      center?: Vec3          // middle of the area with shadows. Default: [0, 0, 0]
      radius?: number        // smaller = sharper. Default: 20
      reach?: number         // how far from center objects still cast shadows into it. Default: 4 × radius
      mapSize?: number       // default: 2048
    }
    shadowOnly?: string[]    // objects that are invisible but block the sun: a ceiling, the houses around
    cutout?: { min: Vec3, max: Vec3 }  // box where shadowOnly objects don't block it: a flat within its own house
  }
}
```

The position of the sun is accurate to about 0.01° (without refraction); brightness and colors are illustrative.
Transparent materials let the sun through. `getSunInfo(settings)` returns `azimuth`, `elevation`, `sunrise` and
`sunset` for your UI.

### `xr`

Augmented and virtual reality through WebXR. Shows an **AR** / **VR** button over the scene when the device supports
it. Needs https (or localhost). Script tag: `modules/xr.iife.js`, `ICubeXr.xr`.

```ts
import { xr } from 'icube/modules/xr'

modules: {
  xr: {                      // {} is enough
    ar?: false | {
      scale?: number         // 1 scene unit = 1 m at 1; 0.02 is a 1:50 model on a table. Default: 1
      anchor?: Vec3          // point of the scene put on the spot the viewer taps. Default: [0, 0, 0]
      hide?: string[]        // ids of objects to leave out, e.g. the ground
      usdz?: string          // URL of a USDZ file for iPhone and iPad, see below
    }
    vr?: false | {
      position?: Vec3        // where the viewer stands (the floor, not the eyes). Default: below the camera, y = 0
      target?: Vec3          // what the viewer faces. Default: target of the camera
      speed?: number         // walking with the thumbstick in m/s, 0 = off. Default: 2
    }
    buttons?: boolean        // default: true
    labels?: { ar?, vr?, exit?, move?, place? }  // texts of the buttons
  }
}
```

- **AR**: the scene follows the surface in front of the viewer, a tap puts it down. Then taps click objects.
- **VR**: a controller points and clicks, the left stick walks, the right one turns.
- Selection, hover and `interactions` work as with a mouse. Tooltips are HTML: they show on a phone, not in a headset.
- Scene cameras, fly-tos and `postprocessing` have no effect during a session; the viewer is the camera.
- **iPhone and iPad** have no WebXR. Give them the model as a USDZ file (Blender exports it) in `ar.usdz`, and the AR
  button opens it in Apple's viewer: only the model in the size it has in the file, without interactions, `scale`,
  `anchor` or `hide`. Serve it as `model/vnd.usdz+zip`. Without the file no button appears there.

To try the playground on an Android phone, run `npm run dev` and connect the phone by USB with USB debugging on. In
Chrome on the computer open `chrome://inspect/#devices`, and under *Port forwarding* add port `5173` to
`localhost:5173` (the port Vite printed). Then open `http://localhost:5173/xr.html` in Chrome on the phone. An
address like `http://192.168…` is not secure, so AR stays off there.

For your own buttons set `buttons: false`. The command must be sent directly from a click:

```js
container.addEventListener('icube:xr', (e) => { arButton.hidden = !e.detail.ar })
arButton.onclick = () =>
  container.dispatchEvent(new CustomEvent('icube:cmd:xr', { detail: { mode: 'ar' } }))  // null = end
```

---

## Command events (outside → scene)

Dispatch on the scene container element to control the scene programmatically.

| Event | Detail | Effect |
|---|---|---|
| `icube:cmd:select` | `{ id: string \| null }` | Select / deselect object |
| `icube:cmd:camera` | `{ position?, target?, path?, keepDistance?, duration?, controls? }` | GSAP camera fly-to; `path: 'orbit'` swings around the target instead of flying straight. React: `ref.current.flyTo(detail)` |
| `icube:cmd:set-controls` | `{ id: string \| null }` | Switch controls preset |
| `icube:cmd:set-camera` | `{ id: string \| null }` | Switch to a camera object (null = config.camera) |
| `icube:cmd:animate` | `{ id, action: 'play'\|'pause'\|'stop'\|'reverse' }` | Control animation |
| `icube:cmd:update-object` | `{ id, ...Partial<SceneObjectConfig> }` | Patch object config |
| `icube:cmd:update-config` | `Partial<SceneConfig>` | Patch scene config |
| `icube:cmd:update-module` | `{ id, patch: object \| null }` | Patch settings of a module (null = off) |
| `icube:cmd:xr` | `{ mode: 'ar' \| 'vr' \| null }` | Start or end AR/VR ([`xr`](#xr) module) |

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
| `icube:camera` | `{ cameraId: string \| null }` — fires on ANY camera switch: cmd event, setCamera(), or a declarative interactions `setCamera` action |
| `icube:xr` | `{ mode: 'ar' \| 'vr' \| null, ar: boolean, vr: boolean }` — running session and what can be started ([`xr`](#xr) module) |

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
  modules?: IcubeModule[],            // see Modules
  onReady?: () => void,
  onObjectSelect?: (id: string | null) => void,
  onObjectHover?: (id: string | null) => void,
  onLoading?: (isLoading: boolean, progress: number) => void,
})

instance.select(id: string | null): void
instance.setControls(id: string | null): void
instance.setCamera(id: string | null): void
instance.update(patch: Partial<SceneConfig>): void
instance.updateObject(id: string, patch: Partial<SceneObjectConfig>): void
instance.updateModule(id: string, patch: object | null): void
instance.playAnimation(id: string): void
instance.pauseAnimation(id: string): void
instance.stopAnimation(id: string): void
instance.on(event: 'select' | 'hover' | 'ready' | 'camera' | 'xr', handler: Function): () => void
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
npm run build      # dist/icube.es.js + dist/icube.iife.js + dist/modules/*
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
| `/xr.html` | AR and VR module (vanilla) |
| `/text.html` | 3D text — labels, title, multiline, outline (vanilla) |
