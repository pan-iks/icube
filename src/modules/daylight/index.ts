import type { IcubeModule } from '../types'
import { Daylight } from './Daylight'

export { getSunInfo } from './sun'
export type { DaylightConfig, DaylightShadowConfig, SunInfo } from './types'

/** Sun, sky and shadows for a place, date and time. Settings: `config.modules.daylight` */
export const daylight: IcubeModule<'daylight'> = { id: 'daylight', Component: Daylight }
