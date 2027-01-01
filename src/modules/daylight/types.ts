import type { Vec3 } from '../../types/config'

export interface DaylightConfig {
  /**
   * Date and time, e.g. '2026-06-21T14:30' – the time on the clock in `timeZone`. With an
   * offset ('…Z', '…+02:00') it is that exact moment. Default: now.
   */
  time?: string
  /** IANA name, e.g. 'Europe/Prague'. Default: the time zone of the browser */
  timeZone?: string
  /** Degrees, north is positive */
  latitude: number
  /** Degrees, east is positive */
  longitude: number
  /** Where north is in the scene: degrees clockwise from -Z, seen from above. Default: 0 */
  north?: number
  /** Intensity of the sun high in the sky. Default: 3 */
  sunIntensity?: number
  /** Intensity of the diffuse light from the sky at noon. Default: 1.5 */
  skyIntensity?: number
  /** Color the background by the time of day; by day it is `renderer.background`. Default: true */
  background?: boolean
  /** Needs `renderer.shadows`, and `castShadow` / `receiveShadow` on the objects */
  shadow?: DaylightShadowConfig
  /**
   * Ids of objects that are invisible but still block the sun, e.g. the ceiling of a flat
   * that is looked into from above, or the houses around it.
   */
  shadowOnly?: string[]
  /** Box where `shadowOnly` objects don't block the sun – e.g. a flat within its own house */
  cutout?: { min: Vec3; max: Vec3 }
}

export interface DaylightShadowConfig {
  /** Middle of the area with shadows. Default: [0, 0, 0] */
  center?: Vec3
  /** Radius of that area; the smaller, the sharper the shadows. Default: 20 */
  radius?: number
  /** How far from `center` objects still cast shadows into the area. Default: 4 × radius */
  reach?: number
  /** Default: 2048 */
  mapSize?: number
}

export interface SunInfo {
  /** The moment the values are for */
  date: Date
  /** Degrees clockwise from north */
  azimuth: number
  /** Degrees above the horizon, negative at night */
  elevation: number
  /** Null when the sun doesn't rise or set that day */
  sunrise: Date | null
  sunset: Date | null
}

declare module '../../types/config' {
  interface ModuleConfigs {
    daylight?: DaylightConfig
  }
}
