# CLAUDE.md — icube development guide

## Project overview

icube is a JSON-driven 3D scene configurator library. It renders Three.js scenes from a
declarative `SceneConfig` object and exposes a DOM event bus for two-way integration with
any frontend framework (React component or vanilla JS embed).

## Tech stack

| Layer | Package |
|---|---|
| Rendering | React Three Fiber v8 + Drei v9 + Three.js 0.168 |
| State | Zustand v5 (per-instance, not global) |
| Animation | GSAP 3.12 + ScrollTrigger |
| Build | Vite 7, TypeScript 5, dual ESM/IIFE output |

## Commands

```bash
npm run dev        # Vite dev server — open playground/*.html
npm run build      # Both ESM and IIFE builds (scripts/build.mjs)
npm run typecheck  # tsc --noEmit — must pass before committing
npm run lint       # ESLint (flat config, eslint.config.js)
```

**Always run `npm run typecheck` after editing types or adding new files.**

## Architecture rules

### Zustand store — per-instance, never global

Each `<SceneConfigurator>` creates its own store via `createStore()` wrapped in a React
context. Never access the store outside the context:

```ts
// ✓ correct
const value = useSceneStore((s) => s.selectedId)

// ✗ wrong — leaks across instances
import { store } from '../store/scene.store'
```

### Dual build — ESM + IIFE

Two Vite configs produce two outputs:

- **`vite.config.react.ts`** → `dist/icube.es.js` + `dist/icube.cjs`
  React, Three, R3F, Drei are external peer deps.

- **`vite.config.vanilla.ts`** (`--mode es | iife | iife-<module>`) → `dist/icube.iife.js`, `dist/icube.vanilla.es.js`
  Everything bundled. Three.js must also be bundled (no UMD build in 0.168).
  `process.env.NODE_ENV` must be replaced via Vite `define` (React CJS crashes otherwise).

**Never add `process.*` references — they break the IIFE build.**

### Optional modules

Features most scenes don't need live in `src/modules/<id>/` and have their own entry point (`icube/modules/<id>`), so
they cost nothing unless imported. `daylight` is the pattern to follow.

- A module is `{ id, Component }` (`src/modules/types.ts`). `SceneModules.tsx` renders it inside the Canvas while
  `config.modules[id]` is set. Settings are plain JSON; their type is added to `ModuleConfigs` by declaration merging.
- Modules import the core **only** through `src/modules/api.ts` (types are fine from anywhere) and the core never
  imports a module. The script-tag builds take `api.ts`, React, Fiber and Three from `ICube.shared`
  (`src/vanilla.iife.ts`): a second copy of the store context would not see the scene.
- Change settings with `updateModule`, not `update`: `patchConfig` rebuilds `objectsMap` and re-renders every object.
- New module: create the folder, add the id to `MODULES` in `vite.modules.ts`, document it in the README. A heavy
  dependency (physics engine) belongs in the module, as an optional peer dependency.

### DOM event bus

The container `<div>` wrapping the canvas is a two-way event bus:

```
outside → container → library   icube:cmd:camera, icube:cmd:select, …
library → container → outside   icube:ready, icube:select, icube:hover
per-object                       user-defined types from config.objects[].interactions (fireEvent action)
```

All event types are declared in `HTMLElementEventMap` augmentation at the bottom of
`src/types/config.ts`. Add new events there to get typed `addEventListener`.

### Camera / controls separation

`camera` config (type, position, fov) is independent of `controls` config (orbit/trackball/fly/none).
Controls can be an array of named presets; `activeControlsId` in the store picks the active one.

GSAP camera animations in `CameraController.tsx` must call `setActiveControls('none')` before
animating to avoid OrbitControls fighting over `camera.position`. Controls are re-enabled in `onComplete`.

### Stale-ref pattern for event handlers

Event listeners registered in `useEffect` capture a snapshot of state. When the handler needs
the *current* store value, use the stale-ref pattern:

```ts
const valueRef = useRef(value)
useEffect(() => { valueRef.current = value }, [value])
// use valueRef.current inside the handler
```

### Drei `<Html>` (tooltips)

`<Html>` creates a DOM portal positioned at a projected 3D world coordinate. It **must** be
inside the R3F Canvas tree to access the camera. The React component tree position (and thus
Zustand context) is preserved even though the DOM node is portalled to `document.body`.

Tooltip visibility uses a two-layer system:
1. `tooltipPinned` — 150 ms debounced Three.js hover (avoids flicker in the mesh→HTML gap)
2. `lockedTooltipId` in store — set when mouse enters the HTML element itself

### Primitive objects

`PrimitiveObject.tsx` is **not** lazy-loaded (unlike GLTF/FBX which are code-split). It's
lightweight synchronous JSX. Selection color is applied directly as JSX props, not via
`useEffect`, because the material recreates on geometry type change anyway.

Textures (`material.map`, `material.normalMap`) are assigned imperatively by `MaterialTexture`,
not as JSX props: R3F v8 forces sRGB on every texture prop, which corrupts normal maps.

### Object tree — nested authoring, flat runtime

`config.objects` is authored as a tree but consumed flat. `children` accepts **either** bare
id references (`string`) **or** inline nested objects (`SceneObjectConfig`) — mix freely:

```ts
objects: [
  { id: 'station', type: 'group', children: [
    { id: 'pump', type: 'model', assetId: 'x' },  // inline subtree
    { type: 'primitive', geometry: 'box' },        // anonymous → auto-id "station/1"
    'other-object',                                 // bare id reference
  ]},
]
```

`normalizeObjects` (in `config.normalize.ts`) **flattens** this: inline objects are hoisted
into the global `objectsMap` and their `children` rewritten to `string[]`. Anonymous inline
nodes get a deterministic id from their tree path (`<parentId>/<index>`). **The render layer,
animations, events, and cmd:\* API always see the flat map keyed by a global id namespace** —
they never touch nested configs. So:

- Keep ids globally unique. Duplicate ids are last-write-wins; `validateConfig` reports them.
- Reuse = `assets` (define once, instantiate as objects with distinct ids), **not** the same
  object id under two parents (that renders twice and collides on `registerRef`).
- Anonymous nodes can't be targeted by `icube:cmd:update-object` (their auto-id is
  position-derived, not stable) — give a node an explicit `id` if you patch/animate it.

`validateConfig(config)` (exported from both entries) returns a structured
`{ valid, duplicateIds, danglingRefs, cycles }` for tooling/editor UI; `normalizeObjects`
emits the same issues as `console.warn` at runtime. When editing `patchObject` in the store,
apply the **raw patch** recursively via `patchObjectInTree` (not a normalized object) so inline
child definitions survive the write-through to `config.objects`.

## Key file map

```
src/types/config.ts           All public types — extend here first
src/types/index.ts            Barrel re-export (keep in sync with config.ts)
src/store/scene.store.tsx     Zustand store shape + factory + context
src/components/
  SceneConfigurator.tsx       Root public component + imperative handle + cmd listeners
  SceneCanvas.tsx             R3F <Canvas> + renderer config
  SceneCamera.tsx             Camera type switching (perspective / orthographic)
  SceneControls.tsx           Controls preset switching + OrbitControls target sync
  CameraController.tsx        GSAP camera fly-to (inside Canvas, reads icube:internal:camera)
  SceneLights.tsx             Maps config.lights → Three.js light primitives
  SceneEnvironment.tsx        Drei <Environment>
  SceneModules.tsx            Renders optional modules that have settings in config.modules
  SceneObjects.tsx            Root objects resolver
  SceneObject.tsx             Recursive object renderer + interaction + tooltip
  Tooltip.tsx                 Drei Html overlay with controls lock/unlock
  objects/
    GltfObject.tsx            Lazy-loaded GLTF/GLB via useGLTF
    FbxObject.tsx             Lazy-loaded FBX via useFBX
    PrimitiveObject.tsx       Inline geometry (box/sphere/cylinder/plane/torus)
    MaterialTexture.tsx       Loads a primitive's map/normalMap and sets it on the material
    SpriteObject.tsx          Lazy-loaded billboard sprite via useTexture (Drei)
src/animation/
  AnimationController.tsx     GSAP timelines from config.animations
src/interaction/
  SelectionManager.tsx        Raycasting, selected/hover state, icube:select event
src/utils/
  math.ts                     Vec3/Euler → THREE.* conversions
  config.normalize.ts         Normalize config (fill defaults, build flat maps)
src/modules/
  types.ts, api.ts            Module interface; the only door from modules to the core
  daylight/                   Sun, sky and shadows by place, date and time
  xr/                         AR and VR through WebXR, without further dependencies
src/index.ts                  React entry — re-exports SceneConfigurator + types
src/vanilla.ts                Vanilla entry — mount/unmount/update/on
playground/                   Dev examples (not part of library build)
```

## Adding a new feature

1. Add types to `src/types/config.ts` (near related types)
2. Export from `src/types/index.ts`
3. If runtime state is needed, add to `SceneState` in `src/store/scene.store.tsx`
4. Implement component/logic
5. Wire into `SceneCanvas.tsx` or `SceneObject.tsx` as appropriate
6. Run `npm run typecheck && npm run lint` — both must pass
7. Add a playground example for non-trivial features

## What NOT to do

- **Don't import from `three/examples/jsm`** — use Drei wrappers or duck-typed interfaces
  (fragile paths that break between Three.js minor versions)
- **Don't use global Zustand** — every store must be per-instance
- **Don't add `process.*` references** — breaks IIFE build
- **Don't lazy-load PrimitiveObject** — it's synchronous and lightweight
- **Don't use `<Html>` outside the Canvas tree** — needs camera context
- **Don't add real Three.js types to `OrbitLike`** — keep the duck-typed interface minimal
- **Don't skip `npm run typecheck`** — TypeScript errors in library code are not acceptable

## Known missing features (future work)

- Instanced mesh support for many identical primitives
- Animated (tweened) material color/property keyframes in `animations[]` — currently only
  position/rotation/scale/opacity tween; `patchObject` interactions cover instant (non-animated)
  color changes today. When added, keep it composable with the existing `playAnimation`
  interaction action — no redesign of the interactions system should be needed.
