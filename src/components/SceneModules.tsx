import { Suspense, useEffect, type ComponentType } from 'react'
import { useSceneStore } from '../store/scene.store'
import type { IcubeModule } from '../modules/types'

const NO_MODULES: IcubeModule[] = []

/** Runs every module that has its settings in `config.modules` */
export function SceneModules({ modules = NO_MODULES }: { modules?: IcubeModule[] }) {
  const configs = useSceneStore((s) => s.config.modules) as Record<string, object | undefined> | undefined

  const missing = Object.keys(configs ?? {})
    .filter((id) => configs?.[id] && !modules.some((module) => module.id === id))
    .join(', ')
  useEffect(() => {
    if (missing) console.warn(`[icube] config.modules has settings for modules that were not passed in: ${missing}`)
  }, [missing])

  return (
    <>
      {modules.map(({ id, Component }) => {
        const config = configs?.[id]
        if (!config) return null
        const Module = Component as ComponentType<{ config: object }>
        return (
          <Suspense key={id} fallback={null}>
            <Module config={config} />
          </Suspense>
        )
      })}
    </>
  )
}
