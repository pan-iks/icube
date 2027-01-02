import type { ComponentType } from 'react'
import type { ModuleConfigs } from '../types/config'

/**
 * An optional part of the library with its own entry point (`icube/modules/<id>`), so that
 * it only ends up in bundles that import it. Pass it to `<SceneConfigurator modules>` or
 * `mount({ modules })`; it runs while `config.modules[id]` is set.
 *
 * Without K it is a union of all known modules, so an array can hold modules with different
 * settings. Modules from outside of icube add theirs with
 * `declare module 'icube' { interface ModuleConfigs { … } }`.
 */
export type IcubeModule<K extends keyof ModuleConfigs = keyof ModuleConfigs> = K extends keyof ModuleConfigs
  ? {
      /** Key of the module's settings in `config.modules` */
      id: K
      /** Rendered inside the Canvas. Reaches the scene through `useSceneStore` (see ./api). */
      Component: ComponentType<{ config: NonNullable<ModuleConfigs[K]> }>
    }
  : never
