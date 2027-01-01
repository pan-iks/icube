import type { ComponentType } from 'react'
import type { ModuleConfigs } from '../types/config'

/**
 * An optional part of the library with its own entry point (`icube/modules/<id>`), so that
 * it only ends up in bundles that import it. Pass it to `<SceneConfigurator modules>` or
 * `mount({ modules })`; it runs while `config.modules[id]` is set.
 */
export interface IcubeModule<K extends keyof ModuleConfigs = keyof ModuleConfigs> {
  /** Key of the module's settings in `config.modules` */
  id: K
  /** Rendered inside the Canvas. Reaches the scene through `useSceneStore` (see ./api). */
  Component: ComponentType<{ config: NonNullable<ModuleConfigs[K]> }>
}
