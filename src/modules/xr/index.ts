import type { IcubeModule } from '../types'
import { Xr } from './Xr'

export type { XrArConfig, XrConfig, XrLabels, XrVrConfig } from './types'

/** Augmented and virtual reality through WebXR. Settings: `config.modules.xr` */
export const xr: IcubeModule<'xr'> = { id: 'xr', Component: Xr }
