// ─── Primitives ────────────────────────────────────────────────────────────────

/** [x, y, z] */
export type Vec3 = [number, number, number]

/** [x, y, z] angles — degrees by default (see SceneConfig.degreesRotation) */
export type EulerAngles = [number, number, number]

/** CSS color string: hex, rgb(), hsl(), or named color */
export type ColorValue = string

// ─── Assets ────────────────────────────────────────────────────────────────────

export type ModelType = 'gltf' | 'glb' | 'fbx'

/**
 * Asset registry entry — defines a loadable resource independently of its
 * placement in the scene. One asset can be instantiated multiple times.
 */
export interface ModelAsset {
  id: string
  src: string
  /** Auto-detected from file extension (.glb/.gltf → gltf, .fbx → fbx) if omitted */
  modelType?: ModelType
}

export type AssetConfig = ModelAsset

// ─── Renderer ──────────────────────────────────────────────────────────────────

export interface RendererConfig {
  antialias?: boolean
  shadows?: boolean | 'basic' | 'pcf' | 'pcfsoft' | 'vsm'
  toneMapping?: 'none' | 'linear' | 'reinhard' | 'cineon' | 'aces'
  toneMappingExposure?: number
  /** Number or 'device' to use window.devicePixelRatio */
  pixelRatio?: number | 'device'
  alpha?: boolean
  background?: ColorValue
}

// ─── Camera ────────────────────────────────────────────────────────────────────

export type CameraType = 'perspective' | 'orthographic'

interface BaseCameraConfig {
  /** Default: 'perspective' */
  type?: CameraType
  position: Vec3
  /** Point the camera looks at. Default: [0,0,0] */
  target?: Vec3
  near?: number
  far?: number
}

export interface PerspectiveCameraConfig extends BaseCameraConfig {
  type?: 'perspective'
  fov?: number
}

export interface OrthographicCameraConfig extends BaseCameraConfig {
  type: 'orthographic'
  zoom?: number
}

export type CameraConfig = PerspectiveCameraConfig | OrthographicCameraConfig

// ─── Controls ──────────────────────────────────────────────────────────────────

export type ControlsType = 'orbit' | 'trackball' | 'fly' | 'none'

export interface OrbitControlsConfig {
  id?: string
  type?: 'orbit'
  enabled?: boolean
  enablePan?: boolean
  enableZoom?: boolean
  minDistance?: number
  maxDistance?: number
  /** Radians */
  minPolarAngle?: number
  maxPolarAngle?: number
  autoRotate?: boolean
  autoRotateSpeed?: number
  enableDamping?: boolean
  dampingFactor?: number
}

export interface TrackballControlsConfig {
  id?: string
  type: 'trackball'
  rotateSpeed?: number
  zoomSpeed?: number
  panSpeed?: number
  noZoom?: boolean
  noPan?: boolean
  staticMoving?: boolean
  dynamicDampingFactor?: number
}

export interface FlyControlsConfig {
  id?: string
  type: 'fly'
  movementSpeed?: number
  rollSpeed?: number
  dragToLook?: boolean
}

export interface NoControlsConfig {
  id?: string
  type: 'none'
}

export type ControlsConfig =
  | OrbitControlsConfig
  | TrackballControlsConfig
  | FlyControlsConfig
  | NoControlsConfig

// ─── Lights ────────────────────────────────────────────────────────────────────

export type LightType = 'ambient' | 'directional' | 'point' | 'spot' | 'hemisphere'

interface BaseLightConfig {
  /** Optional — used as React key; falls back to type+index if omitted */
  id?: string
  type: LightType
  intensity?: number
  color?: ColorValue
  castShadow?: boolean
}

export interface ShadowConfig {
  mapSize?: [number, number]
  near?: number
  far?: number
  bias?: number
}

export interface AmbientLightConfig extends BaseLightConfig {
  type: 'ambient'
}

export interface HemisphereLightConfig extends BaseLightConfig {
  type: 'hemisphere'
  skyColor?: ColorValue
  groundColor?: ColorValue
}

export interface DirectionalLightConfig extends BaseLightConfig {
  type: 'directional'
  position: Vec3
  target?: Vec3
  shadow?: ShadowConfig
}

export interface PointLightConfig extends BaseLightConfig {
  type: 'point'
  position: Vec3
  distance?: number
  decay?: number
}

export interface SpotLightConfig extends BaseLightConfig {
  type: 'spot'
  position: Vec3
  target?: Vec3
  angle?: number
  penumbra?: number
  distance?: number
  decay?: number
  shadow?: ShadowConfig
}

export type LightConfig =
  | AmbientLightConfig
  | HemisphereLightConfig
  | DirectionalLightConfig
  | PointLightConfig
  | SpotLightConfig

// ─── Environment ───────────────────────────────────────────────────────────────

export type EnvironmentPreset =
  | 'apartment' | 'city' | 'dawn' | 'forest' | 'lobby'
  | 'night' | 'park' | 'studio' | 'sunset' | 'warehouse'

export interface EnvironmentConfig {
  /** Built-in Drei HDRI preset */
  preset?: EnvironmentPreset
  /** Custom HDRI URL — mutually exclusive with preset */
  hdriUrl?: string
  /** Show environment as scene background */
  background?: boolean
  blur?: number
  intensity?: number
  /** Static orientation of the environment map (lighting + reflections) — degrees by default */
  rotation?: EulerAngles
}

// ─── Postprocessing ────────────────────────────────────────────────────────────

/**
 * Screen-space bloom — glows bright/emissive pixels (e.g. an emissive material, a strong
 * point light's highlight) above `luminanceThreshold`. `true` enables it with defaults.
 */
export interface BloomEffectConfig {
  /** Glow strength. Default: 1.2 */
  intensity?: number
  /** Pixels dimmer than this (0–1, pre-tonemapped luminance) are not bloomed. Default: 0.25 */
  luminanceThreshold?: number
  /** Softness of the threshold cutoff (0–1). Default: 0.9 */
  luminanceSmoothing?: number
  /** Higher-quality, softer blur via mipmaps — costs a bit more. Default: true */
  mipmapBlur?: boolean
}

/**
 * Volumetric light shafts radiating from a scene object ("god rays" / crepuscular rays).
 * Requires `sourceId` to resolve to a mounted object — nothing renders until it does.
 */
export interface GodRaysEffectConfig {
  /** Id of the scene object to treat as the light source occluder */
  sourceId: string
  /** Ray sample count — higher is smoother but costs more. Default: 60 */
  samples?: number
  /** How tightly rays cling to their source (0–1). Default: 0.96 */
  density?: number
  /** Per-sample falloff (0–1). Default: 0.9 */
  decay?: number
  /** Overall ray strength (0–1). Default: 0.4 */
  weight?: number
  /** Brightness multiplier applied after accumulation. Default: 0.6 */
  exposure?: number
  /** Maximum brightness clamp (0–1). Default: 1 */
  clampMax?: number
  /** Soften the ray edges with an extra blur pass. Default: true */
  blur?: boolean
}

export interface PostprocessingConfig {
  /** `true` enables with defaults; an object fine-tunes it */
  bloom?: boolean | BloomEffectConfig
  godRays?: GodRaysEffectConfig
}

// ─── Materials ─────────────────────────────────────────────────────────────────

export interface MaterialOverride {
  color?: ColorValue
  opacity?: number
  transparent?: boolean
  roughness?: number
  metalness?: number
  wireframe?: boolean
  emissive?: ColorValue
  emissiveIntensity?: number
}

// ─── Animations ────────────────────────────────────────────────────────────────

// ─── Primitives ────────────────────────────────────────────────────────────────

export type PrimitiveGeometry = 'box' | 'sphere' | 'cylinder' | 'plane' | 'torus'

export interface PrimitiveMaterialConfig {
  /** Multiplied with `map` when both are set. Default: '#ffffff' */
  color?: ColorValue
  /** Color texture URL */
  map?: string
  /** Shifts `map` in UV units [u, v]. Edge pixels are stretched past the border. Default: [0, 0] */
  mapOffset?: [number, number]
  /** How much of `map` the surface spans [u, v]; below 1 enlarges the image. Default: [1, 1] */
  mapRepeat?: [number, number]
  /** Tangent-space normal map URL */
  normalMap?: string
  metalness?: number
  roughness?: number
  wireframe?: boolean
  transparent?: boolean
  opacity?: number
  emissive?: ColorValue
  emissiveIntensity?: number
}

export interface PrimitiveObjectConfig extends BaseObjectConfig {
  type: 'primitive'
  /** Default: 'box' */
  geometry?: PrimitiveGeometry
  /**
   * Geometry constructor args.
   * box: [width, height, depth]
   * sphere: [radius, widthSegs, heightSegs]
   * cylinder: [radiusTop, radiusBottom, height, radialSegs]
   * plane: [width, height]
   * torus: [radius, tube, radialSegs, tubularSegs]
   */
  geometryArgs?: number[]
  material?: PrimitiveMaterialConfig
}

// ─── Animations ────────────────────────────────────────────────────────────────

/**
 * - 'load'   — plays once the scene (and the target object) mounts
 * - 'scroll' — scrubbed by page scroll (see scrollRange)
 * - 'click'  — plays on click of triggerObjectId (scene object) / triggerElementId (DOM) /
 *              the whole container when neither is set
 * - 'hover'  — plays on hover-in, reverses on hover-out; same trigger resolution as 'click'
 * - 'manual' — never auto-plays; control it externally via the icube:cmd:animate event,
 *              vanilla playAnimation()/pauseAnimation()/stopAnimation(), or trigger it from
 *              another object's `events` in the host page
 */
export type AnimationTrigger = 'scroll' | 'click' | 'hover' | 'load' | 'manual'

export interface AnimationKeyframe {
  /** Progress within animation: 0–1 */
  at: number
  position?: Vec3
  rotation?: EulerAngles
  /** Uniform scale (number) or per-axis (Vec3) */
  scale?: Vec3 | number
  opacity?: number
}

export interface AnimationConfig {
  id: string
  /** ID of the scene object to animate */
  targetId: string
  trigger: AnimationTrigger
  /** For 'scroll': CSS selector of scroll container, defaults to window */
  scrollContainer?: string
  /**
   * For 'click'/'hover': ID of a DOM element (anywhere on the page) triggering the animation.
   * Omit to trigger from the scene container itself. To trigger from a SCENE OBJECT's
   * click/hover instead, use that object's `interactions` (`playAnimation` action) —
   * it composes with other actions (camera switch, property patch) in one place.
   */
  triggerElementId?: string
  duration?: number
  delay?: number
  /** GSAP ease string, e.g. 'power2.inOut', 'none' */
  ease?: string
  /**
   * For scroll trigger: [start, end] as scroll progress 0–1 within the total page scroll.
   * Default: [0, 1] — full scroll range.
   * @example [0.2, 0.5] — animate during 20%-50% of page scroll
   */
  scrollRange?: [number, number]
  keyframes: AnimationKeyframe[]
  repeat?: number
  yoyo?: boolean
}

// ─── Scene Objects ─────────────────────────────────────────────────────────────

// ─── Tooltip ───────────────────────────────────────────────────────────────────

export interface TooltipConfig {
  /** Text rendered inside the overlay (plain text by default — see `allowHtml`) */
  content: string
  /**
   * Treat `content` as raw HTML (rendered via innerHTML). Default: false — content is
   * escaped and rendered as plain text. Only enable for trusted config: HTML content is an
   * XSS vector, especially when the config is fetched from a URL via the vanilla `mount()`.
   */
  allowHtml?: boolean
  /**
   * When to show the tooltip.
   * - 'hover'  — visible while the pointer is over the object (default)
   * - 'click'  — visible while the object is selected
   * - 'always' — always visible
   */
  trigger?: 'hover' | 'click' | 'always'
  /**
   * World-space offset from the object's local origin [x, y, z].
   * Default: [0, 1.5, 0] — slightly above center.
   */
  position?: Vec3
  /**
   * Optional CSS class applied to the tooltip element.
   * When provided the default styling is removed — you own all styles.
   */
  className?: string
}

// ─── Declarative interactions ──────────────────────────────────────────────────

/** click fires once per click; hoverEnter/hoverLeave bracket a hover span */
export type InteractionTrigger = 'click' | 'hoverEnter' | 'hoverLeave'

/** Dispatches a custom DOM event on the scene container — same shape as the old `events` field */
export interface FireEventAction {
  type: 'fireEvent'
  /** DOM event type dispatched on the scene container element */
  eventType: string
  /** Extra static data merged into event.detail (objectId + objectConfig always included) */
  detail?: Record<string, unknown>
}

/** Activates a camera object (or the standalone `camera` config when cameraId is null) */
export interface SetCameraAction {
  type: 'setCamera'
  /** Id of a `type: 'camera'` scene object to activate; null = the standalone `camera` config */
  cameraId: string | null
}

/** Controls a GSAP timeline defined in `animations[]` */
export interface PlayAnimationAction {
  type: 'playAnimation'
  animationId: string
  /** Default: 'play' */
  mode?: 'play' | 'pause' | 'stop' | 'reverse'
}

/**
 * Merges a shallow patch into a scene object's config — an instant (non-animated) property
 * change, e.g. swapping a material color on click. Same mechanism as icube:cmd:update-object.
 * A tweened/animated version of this (e.g. color keyframes) is planned for `animations[]`;
 * this action type is forward-compatible with that — it will keep working unchanged.
 */
export interface PatchObjectAction {
  type: 'patchObject'
  /** Object to patch; omit to patch the object that owns this interaction (self) */
  targetId?: string
  /** Shallow patch — e.g. `{ material: { color: '#22c55e' } }` for a primitive */
  patch: Partial<SceneObjectConfig>
}

export type InteractionActionConfig =
  | FireEventAction
  | SetCameraAction
  | PlayAnimationAction
  | PatchObjectAction

interface BaseObjectConfig {
  /**
   * Unique object id. Optional when the object is authored inline inside a parent's
   * `children` array — an id is auto-generated from the tree path (e.g. `parent/0`).
   * Required in practice for any object you target by id (animations, events, cmd:* calls).
   * After normalization every object in the flat `objectsMap` has a string id.
   */
  id?: string
  name?: string
  position?: Vec3
  rotation?: EulerAngles
  /** Uniform scale (number) or per-axis (Vec3) */
  scale?: Vec3 | number
  visible?: boolean
  castShadow?: boolean
  receiveShadow?: boolean
  /**
   * Where this object's content sits relative to its own transform origin — the point
   * `position`/`rotation`/`scale` act on. Expressed as a point in the content's own
   * (un-rotated, un-scaled) local units, using whatever coordinate system that content
   * is naturally centered in (for a primitive, its geometry args; for a model, the
   * asset's own origin).
   *
   * Default: [0,0,0] — e.g. a box primitive is centered on its origin, so it rotates/
   * scales around its middle. `pivot: [0, -0.5, 0]` on a 1-unit box (spanning y −0.5…0.5)
   * moves what was the bottom face to the origin — it now rotates/scales around its base,
   * like an object resting on the ground, and `position.y` now means "height of the base"
   * instead of "height of the center".
   *
   * Purely a rendering offset of the content itself — children, `tooltip.position`, and
   * `interactions` are unaffected; they stay relative to the transform origin as before.
   */
  pivot?: Vec3
  /**
   * Child objects. Two interchangeable (and mixable) forms:
   * - **id reference** (`string`) — points at another object defined elsewhere in `objects[]`
   * - **inline object** (`SceneObjectConfig`) — a nested subtree defined right here
   *
   * Normalization flattens inline children into the global object map and replaces them
   * with their (possibly auto-generated) ids, so the render layer always sees `string[]`.
   */
  children?: (string | SceneObjectConfig)[]
  /** Whether pointer events are active on this object */
  interactive?: boolean
  /** Whether clicking this object sets it as selected */
  selectable?: boolean
  /** HTML overlay tooltip rendered above this object in screen space */
  tooltip?: TooltipConfig
  /**
   * Declarative interactions — click/hover this object to run a list of actions, entirely in
   * config, no host page JS required. One trigger can run multiple actions (fire an event AND
   * switch camera AND play an animation). Requires `interactive: true` (or `selectable`).
   *
   * `hoverEnter`/`hoverLeave` are independent buckets, EXCEPT for `setCamera`: if hoverEnter
   * switches camera and hoverLeave doesn't itself include a `setCamera` action, the camera
   * that was active before the hover started is restored automatically on hover-out.
   *
   * @example
   * interactions: {
   *   click: [
   *     { type: 'setCamera', cameraId: 'cam-detail' },
   *     { type: 'playAnimation', animationId: 'spin' },
   *     { type: 'patchObject', patch: { material: { color: '#22c55e' } } },
   *   ],
   *   hoverEnter: [{ type: 'fireEvent', eventType: 'product-hover', detail: { sku: '123' } }],
   * }
   */
  interactions?: Partial<Record<InteractionTrigger, InteractionActionConfig[]>>
}

export interface ModelObjectConfig extends BaseObjectConfig {
  type: 'model'
  /** References an asset defined in SceneConfig.assets */
  assetId: string
  /** Override materials by mesh name found inside the loaded model */
  materialOverrides?: Record<string, MaterialOverride>
}

export interface GroupObjectConfig extends BaseObjectConfig {
  type: 'group'
  /**
   * Render a small axes-cross gizmo at this object's position (authoring aid for editors) —
   * a 'group' has no mesh of its own otherwise, so it's invisible and unclickable in the
   * viewport without it. Default: false.
   */
  helper?: boolean
}

export interface TextObjectConfig extends BaseObjectConfig {
  type: 'text'
  /** Text content to display — newlines create line breaks */
  content: string
  /** Font size in world units. Default: 1 */
  fontSize?: number
  /** Text color. Default: '#ffffff' */
  color?: ColorValue
  /** URL to a WOFF / TTF / OTF font file. Omit to use Drei's built-in Inter. */
  font?: string
  /** Horizontal anchor. Default: 'center' */
  anchorX?: 'left' | 'center' | 'right'
  /** Vertical anchor. Default: 'middle' */
  anchorY?: 'top' | 'top-baseline' | 'middle' | 'bottom-baseline' | 'bottom'
  /** Wrapping width in world units (text wraps beyond this). Default: no wrap */
  maxWidth?: number
  textAlign?: 'left' | 'center' | 'right' | 'justify'
  /** Line height multiplier. Default: 'normal' */
  lineHeight?: number
  /** Letter spacing offset in world units. Default: 0 */
  letterSpacing?: number
  /** Outline stroke width — world units (e.g. 0.05) or percentage string (e.g. '10%') */
  outlineWidth?: number | string
  outlineColor?: ColorValue
}

export interface SpriteObjectConfig extends BaseObjectConfig {
  type: 'sprite'
  /** Image URL (PNG/JPG/WebP — use an alpha channel for a non-rectangular shape) */
  src: string
  /** Tint multiplied over the texture. Default: '#ffffff' (no tint) */
  color?: ColorValue
  opacity?: number
  /** Default: true — most sprite images rely on alpha transparency */
  transparent?: boolean
  /** World-space [width, height] of the billboard quad. Default: [1, 1] */
  size?: [number, number]
  /**
   * Whether the sprite shrinks with distance from the camera (true, default) or stays a
   * constant screen size regardless of distance (false) — e.g. for a fixed-size HUD marker.
   */
  sizeAttenuation?: boolean
  /** Default: true. Set false for a marker that should always render on top (e.g. a HUD pin). */
  depthTest?: boolean
}

export interface CameraObjectConfig extends BaseObjectConfig {
  type: 'camera'
  /** Default: 'perspective' */
  cameraType?: CameraType
  /** Perspective field of view in degrees. Default: 50 */
  fov?: number
  /** Orthographic zoom. Default: 1 */
  zoom?: number
  near?: number
  far?: number
  /**
   * World-space point the camera keeps looking at — tracked every frame, so it stays
   * valid while the camera (or any of its parents) animates. Omit to orient via `rotation`.
   */
  target?: Vec3
  /**
   * Render a small wireframe gizmo at the camera's position while it is NOT the active
   * camera (authoring aid for editors). Default: false.
   */
  helper?: boolean
}

export type SceneObjectConfig =
  | ModelObjectConfig
  | GroupObjectConfig
  | PrimitiveObjectConfig
  | TextObjectConfig
  | CameraObjectConfig
  | SpriteObjectConfig

// ─── Selection ─────────────────────────────────────────────────────────────────

export interface SelectionConfig {
  color?: ColorValue
  emissiveIntensity?: number
}

// ─── Fog ───────────────────────────────────────────────────────────────────────

export interface LinearFogConfig {
  type?: 'linear'
  /** Should match the scene / page background for seamless blending */
  color?: ColorValue
  /** Distance at which fog begins. Default: 1 */
  near?: number
  /** Distance at which fog is fully opaque. Default: 100 */
  far?: number
}

export interface Exp2FogConfig {
  type: 'exp2'
  color?: ColorValue
  /** Controls how quickly fog thickens. Default: 0.02 */
  density?: number
}

export type FogConfig = LinearFogConfig | Exp2FogConfig

// ─── Root Config ───────────────────────────────────────────────────────────────

export interface SceneConfig {
  version?: '1'
  /** Treat rotation values as degrees. Default: true */
  degreesRotation?: boolean
  /**
   * Asset registry — define models here once, then reference by assetId in objects.
   * The same asset can be placed multiple times in the scene.
   */
  assets?: AssetConfig[]
  camera: CameraConfig
  /**
   * Id of a `type: 'camera'` scene object to render through initially. When unset (or the
   * id doesn't resolve to a camera object) the standalone `camera` config above is used.
   * Switch at runtime via the icube:cmd:set-camera event (null = back to `camera`).
   * Camera objects are regular scene nodes: they can be children of other objects and be
   * animated via `animations[].targetId`.
   */
  activeCamera?: string
  /**
   * Camera controls — single config or array of named presets.
   * When array, use activeControls to pick which preset is active at start.
   * Switch at runtime via icube:cmd:set-controls event.
   */
  controls?: ControlsConfig | ControlsConfig[]
  /** ID of the initially active controls preset. Defaults to first in array. */
  activeControls?: string
  renderer?: RendererConfig
  lights?: LightConfig[]
  environment?: EnvironmentConfig
  /**
   * Screen-space effects (bloom, god rays). Requires the host app to have the peer
   * dependency `@react-three/postprocessing` installed — only needed if this is set.
   */
  postprocessing?: PostprocessingConfig
  /**
   * Scene objects. Author them flat with `children` id references, or as a nested tree with
   * inline `children` objects (or a mix). Normalized into a flat, globally-id-keyed map.
   */
  objects?: SceneObjectConfig[]
  animations?: AnimationConfig[]
  selection?: SelectionConfig
  fog?: FogConfig
  /**
   * Settings of optional modules by module id. A module runs only if it is also passed to
   * `<SceneConfigurator modules>` / `mount({ modules })`. Change them at runtime with
   * updateModule() or icube:cmd:update-module.
   */
  modules?: ModuleConfigs
}

/** Every module adds its settings here (declaration merging, see src/modules/daylight/types.ts) */
export interface ModuleConfigs {}

// ─── Config validation ────────────────────────────────────────────────────────

/** A `children` entry that points at an id no object defines. */
export interface DanglingChildRef {
  parentId: string
  childId: string
}

/**
 * Structured result of validating a SceneConfig's object graph. Intended for tooling
 * (e.g. an editor) that wants to surface problems in UI rather than reading console warnings.
 * `normalizeObjects` emits the same issues as `console.warn` at runtime.
 */
export interface ConfigValidation {
  /** True when there are no duplicate ids, dangling refs, or cycles. */
  valid: boolean
  /** Object ids that are defined more than once (last definition wins at runtime). */
  duplicateIds: string[]
  /** `children` references pointing at ids that no object defines. */
  danglingRefs: DanglingChildRef[]
  /** Detected cycles, each as an ordered id path ending where it re-enters (e.g. ['a','b','a']). */
  cycles: string[][]
}

// ─── Events ────────────────────────────────────────────────────────────────────

export interface ObjectSelectEvent {
  objectId: string | null
  objectConfig?: SceneObjectConfig
}

export interface ObjectHoverEvent {
  objectId: string | null
  objectConfig?: SceneObjectConfig
}

export interface CameraChangeEvent {
  /** Id of the now-active camera OBJECT, or null when using the standalone `camera` config */
  cameraId: string | null
}

export interface AnimationLifecycleEvent {
  /** The animations[].id this event is about */
  id: string
  /**
   * - 'start' — the timeline started playing (play/replay, or a 'load' trigger firing at mount)
   * - 'complete' — finished playing forward to the end. Never fires when `repeat: -1` (infinite)
   * - 'repeat' — looped back to play again (`repeat` > 0 or -1)
   * - 'reverseComplete' — finished reversing back to its start (e.g. a 'hover' trigger's hover-out)
   */
  state: 'start' | 'complete' | 'repeat' | 'reverseComplete'
}

// ─── Custom DOM Events ─────────────────────────────────────────────────────────

export interface CmdSelectDetail {
  id: string | null
}

export interface CmdAnimateDetail {
  id: string
  action: 'play' | 'pause' | 'stop' | 'reverse' | 'scrub'
  /** Required for action 'scrub' — absolute timeline progress, 0–1. Mainly an authoring
   *  aid (e.g. an editor dragging through a 'scroll' trigger's range without a real
   *  scrollable page); bypasses whatever is normally driving the timeline. */
  progress?: number
}

export interface CmdCameraDetail {
  position?: Vec3
  target?: Vec3
  /**
   * - 'linear' — straight line to `position` (default)
   * - 'orbit'  — swings around the target, so the camera never passes through what it looks at
   */
  path?: 'linear' | 'orbit'
  /** With path 'orbit': keep the current distance; `position` only gives the direction. Default: false */
  keepDistance?: boolean
  /** Animation duration in seconds. Default: 1.2 */
  duration?: number
  /** Controls preset ID to activate after arriving. Default: 'orbit'. null = keep current. */
  controls?: string | null
}

export interface CmdUpdateObjectDetail extends Partial<BaseObjectConfig> {
  id: string
}

export type CmdUpdateConfigDetail = Partial<SceneConfig>

export interface CmdUpdateModuleDetail<K extends keyof ModuleConfigs = keyof ModuleConfigs> {
  /** Module id, e.g. 'daylight' */
  id: K
  /** Merged into the module's settings; null turns the module off */
  patch: Partial<ModuleConfigs[K]> | null
}

export interface CmdSetControlsDetail {
  /** ID of the controls preset to activate */
  id: string | null
}

export interface CmdSetCameraDetail {
  /** Id of a camera scene object to activate; null switches back to config.camera */
  id: string | null
}

export type XrMode = 'ar' | 'vr'

export interface CmdXrDetail {
  /** Session to start – only from a click, browsers refuse it otherwise; null ends the current one */
  mode: XrMode | null
}

export interface XrEvent {
  /** Running session; stays null for the AR viewer of iOS, which is outside of the page */
  mode: XrMode | null
  /** AR can be started: the device has it and the settings allow it */
  ar: boolean
  /** VR can be started */
  vr: boolean
}

export interface LoadingEventDetail {
  isLoading: boolean
  /** 0–100 */
  progress: number
}

export interface ModelErrorDetail {
  /** Failing object's id, or the sentinel '__environment__' for environment/HDRI load failures */
  objectId: string
  /** Model URL, HDRI URL, or `preset:<name>` for built-in environment presets */
  src: string
  error: Error
}

declare global {
  interface HTMLElementEventMap {
    'icube:ready': CustomEvent<Record<string, never>>
    'icube:select': CustomEvent<ObjectSelectEvent>
    'icube:hover': CustomEvent<ObjectHoverEvent>
    /**
     * Fires whenever the active camera changes — from icube:cmd:set-camera, the vanilla
     * setCamera() call, OR a declarative `cameraTrigger` firing on click/hover. This is the
     * only reliable way to observe camera switches caused by config, not just by your own code.
     */
    'icube:camera': CustomEvent<CameraChangeEvent>
    /** Fires on every timeline start/complete/repeat/reverseComplete — see AnimationLifecycleEvent. */
    'icube:animation': CustomEvent<AnimationLifecycleEvent>
    'icube:loading': CustomEvent<LoadingEventDetail>
    'icube:error': CustomEvent<ModelErrorDetail>
    /** From the xr module: what the device supports, and when a session starts or ends */
    'icube:xr': CustomEvent<XrEvent>
    'icube:cmd:select': CustomEvent<CmdSelectDetail>
    'icube:cmd:animate': CustomEvent<CmdAnimateDetail>
    'icube:cmd:camera': CustomEvent<CmdCameraDetail>
    'icube:cmd:update-object': CustomEvent<CmdUpdateObjectDetail>
    'icube:cmd:update-config': CustomEvent<CmdUpdateConfigDetail>
    'icube:cmd:update-module': CustomEvent<CmdUpdateModuleDetail>
    'icube:cmd:set-controls': CustomEvent<CmdSetControlsDetail>
    'icube:cmd:set-camera': CustomEvent<CmdSetCameraDetail>
    /** Needs the xr module */
    'icube:cmd:xr': CustomEvent<CmdXrDetail>
    'icube:cmd:reset': CustomEvent<Record<string, never>>
  }
}
