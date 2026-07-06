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
  color?: ColorValue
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

export type AnimationTrigger = 'scroll' | 'click' | 'hover' | 'load'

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
  /** For 'click'/'hover': ID of DOM element triggering the animation */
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

// ─── Object events ─────────────────────────────────────────────────────────────

/** Interaction triggers that can fire custom DOM events */
export type ObjectEventTrigger = 'click' | 'hoverEnter' | 'hoverLeave'

export interface ObjectEventBinding {
  /** DOM event type dispatched on the scene container element */
  type: string
  /** Extra static data merged into event.detail (objectId + objectConfig always included) */
  detail?: Record<string, unknown>
}

/** Shorthand string = just the event type, no extra detail */
export type ObjectEventValue = string | ObjectEventBinding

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
  /**
   * Custom DOM events to dispatch on the scene container when this object is interacted with.
   * Dispatched events always include { objectId, objectConfig } in detail, plus any extra
   * static detail defined here.
   *
   * @example
   * events: { click: 'product-selected', hoverEnter: { type: 'product-hover', detail: { sku: '123' } } }
   */
  events?: Partial<Record<ObjectEventTrigger, ObjectEventValue>>
  /** HTML overlay tooltip rendered above this object in screen space */
  tooltip?: TooltipConfig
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

export type SceneObjectConfig = ModelObjectConfig | GroupObjectConfig | PrimitiveObjectConfig | TextObjectConfig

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
   * Scene objects. Author them flat with `children` id references, or as a nested tree with
   * inline `children` objects (or a mix). Normalized into a flat, globally-id-keyed map.
   */
  objects?: SceneObjectConfig[]
  animations?: AnimationConfig[]
  selection?: SelectionConfig
  fog?: FogConfig
}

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

// ─── Custom DOM Events ─────────────────────────────────────────────────────────

export interface CmdSelectDetail {
  id: string | null
}

export interface CmdAnimateDetail {
  id: string
  action: 'play' | 'pause' | 'stop' | 'reverse'
}

export interface CmdCameraDetail {
  position?: Vec3
  target?: Vec3
  /** Animation duration in seconds. Default: 1.2 */
  duration?: number
  /** Controls preset ID to activate after arriving. Default: 'orbit'. null = keep current. */
  controls?: string | null
}

export interface CmdUpdateObjectDetail extends Partial<BaseObjectConfig> {
  id: string
}

export type CmdUpdateConfigDetail = Partial<SceneConfig>

export interface CmdSetControlsDetail {
  /** ID of the controls preset to activate */
  id: string | null
}

export interface LoadingEventDetail {
  isLoading: boolean
  /** 0–100 */
  progress: number
}

export interface ModelErrorDetail {
  objectId: string
  src: string
  error: Error
}

declare global {
  interface HTMLElementEventMap {
    'icube:ready': CustomEvent<Record<string, never>>
    'icube:select': CustomEvent<ObjectSelectEvent>
    'icube:hover': CustomEvent<ObjectHoverEvent>
    'icube:loading': CustomEvent<LoadingEventDetail>
    'icube:error': CustomEvent<ModelErrorDetail>
    'icube:cmd:select': CustomEvent<CmdSelectDetail>
    'icube:cmd:animate': CustomEvent<CmdAnimateDetail>
    'icube:cmd:camera': CustomEvent<CmdCameraDetail>
    'icube:cmd:update-object': CustomEvent<CmdUpdateObjectDetail>
    'icube:cmd:update-config': CustomEvent<CmdUpdateConfigDetail>
    'icube:cmd:set-controls': CustomEvent<CmdSetControlsDetail>
    'icube:cmd:reset': CustomEvent<Record<string, never>>
  }
}
