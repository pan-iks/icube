import { useSceneStore } from '../store/scene.store'

export function SceneFog() {
  const fog = useSceneStore((s) => s.config.fog)

  if (!fog) return null

  const color = fog.color ?? '#000000'

  if (fog.type === 'exp2') {
    return <fogExp2 attach="fog" args={[color, fog.density ?? 0.02]} />
  }

  return <fog attach="fog" args={[color, fog.near ?? 1, fog.far ?? 100]} />
}
