import { Environment } from '@react-three/drei'
import { useSceneStore } from '../store/scene.store'

export function SceneEnvironment() {
  const env = useSceneStore((s) => s.config.environment)
  if (!env) return null

  if (env.hdriUrl) {
    return (
      <Environment
        files={env.hdriUrl}
        background={env.background ?? false}
        backgroundBlurriness={env.blur ?? 0}
        environmentIntensity={env.intensity ?? 1}
      />
    )
  }

  if (env.preset) {
    return (
      <Environment
        preset={env.preset}
        background={env.background ?? false}
        backgroundBlurriness={env.blur ?? 0}
        environmentIntensity={env.intensity ?? 1}
      />
    )
  }

  return null
}
