import type { Vec3 } from '../../types/config'

export interface XrConfig {
  /** Scene in the real room, seen through a phone or a headset; false turns it off. Default: true */
  ar?: boolean | XrArConfig
  /** Scene around the viewer, in a headset; false turns it off. Default: true */
  vr?: boolean | XrVrConfig
  /**
   * Buttons over the scene, shown only for what the device supports. Turn them off when you
   * have your own, driven by `icube:xr` and `icube:cmd:xr`. Default: true
   */
  buttons?: boolean
  labels?: Partial<XrLabels>
}

export interface XrArConfig {
  /** Size against reality when 1 scene unit = 1 m; 0.02 is a 1:50 model on a table. Default: 1 */
  scale?: number
  /** Point of the scene that is put on the spot the viewer taps. Default: [0, 0, 0] */
  anchor?: Vec3
  /** Ids of objects to leave out in AR, e.g. the ground and the surroundings */
  hide?: string[]
  /**
   * URL of the scene as a USDZ file, for iPhone and iPad: they have no WebXR and show the file in
   * their own viewer. It is used as it is – without the settings above and without interactions.
   */
  usdz?: string
}

export interface XrVrConfig {
  /** Where the viewer stands – the floor, not the eyes. Default: below the camera, at y = 0 */
  position?: Vec3
  /** What the viewer faces at the start. Default: target of the camera */
  target?: Vec3
  /** Speed of walking with the thumbstick in m/s, 0 = off. Default: 2 */
  speed?: number
}

export interface XrLabels {
  /** Default: 'AR' */
  ar: string
  /** Default: 'VR' */
  vr: string
  /** Default: 'Exit' */
  exit: string
  /** Puts the scene somewhere else in AR. Default: 'Move' */
  move: string
  /** Shown until the scene is placed in AR. Default: 'Point at the floor or a table and tap' */
  place: string
}

declare module '../../types/config' {
  interface ModuleConfigs {
    xr?: XrConfig
  }
}
