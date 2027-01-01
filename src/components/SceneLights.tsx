import { useEffect, useRef } from 'react'
import type { DirectionalLight as ThreeDirectionalLight, Object3D, SpotLight as ThreeSpotLight } from 'three'
import { useSceneStore } from '../store/scene.store'
import type {
  LightConfig,
  DirectionalLightConfig,
  PointLightConfig,
  SpotLightConfig,
  HemisphereLightConfig,
} from '../types/config'

function DirectionalLight({ cfg }: { cfg: DirectionalLightConfig }) {
  const [px, py, pz] = cfg.position
  const [tx, ty, tz] = cfg.target ?? [0, 0, 0]
  const lightRef = useRef<ThreeDirectionalLight>(null)
  const targetRef = useRef<Object3D>(null)

  // A light's `target` is itself an Object3D that must be in the scene graph — point the
  // light at it explicitly, since the JSX tree position of <object3D> alone doesn't wire it up.
  useEffect(() => {
    if (!lightRef.current || !targetRef.current) return
    lightRef.current.target = targetRef.current
  }, [tx, ty, tz])

  return (
    <>
      <directionalLight
        ref={lightRef}
        color={cfg.color ?? '#ffffff'}
        intensity={cfg.intensity ?? 1}
        position={[px, py, pz]}
        castShadow={cfg.castShadow ?? false}
        shadow-mapSize={cfg.shadow?.mapSize ?? [1024, 1024]}
        shadow-camera-near={cfg.shadow?.near ?? 0.1}
        shadow-camera-far={cfg.shadow?.far ?? 500}
        shadow-bias={cfg.shadow?.bias ?? -0.0001}
      />
      <object3D ref={targetRef} position={[tx, ty, tz]} />
    </>
  )
}

function PointLight({ cfg }: { cfg: PointLightConfig }) {
  const [px, py, pz] = cfg.position
  return (
    <pointLight
      color={cfg.color ?? '#ffffff'}
      intensity={cfg.intensity ?? 1}
      position={[px, py, pz]}
      distance={cfg.distance ?? 0}
      decay={cfg.decay ?? 2}
      castShadow={cfg.castShadow ?? false}
    />
  )
}

function SpotLight({ cfg }: { cfg: SpotLightConfig }) {
  const [px, py, pz] = cfg.position
  const [tx, ty, tz] = cfg.target ?? [0, 0, 0]
  const lightRef = useRef<ThreeSpotLight>(null)
  const targetRef = useRef<Object3D>(null)

  useEffect(() => {
    if (!lightRef.current || !targetRef.current) return
    lightRef.current.target = targetRef.current
  }, [tx, ty, tz])

  return (
    <>
      <spotLight
        ref={lightRef}
        color={cfg.color ?? '#ffffff'}
        intensity={cfg.intensity ?? 1}
        position={[px, py, pz]}
        angle={cfg.angle ?? Math.PI / 6}
        penumbra={cfg.penumbra ?? 0}
        distance={cfg.distance ?? 0}
        decay={cfg.decay ?? 2}
        castShadow={cfg.castShadow ?? false}
        shadow-mapSize={cfg.shadow?.mapSize ?? [1024, 1024]}
        shadow-camera-near={cfg.shadow?.near ?? 0.1}
        shadow-camera-far={cfg.shadow?.far ?? 500}
        shadow-bias={cfg.shadow?.bias ?? -0.0001}
      />
      <object3D ref={targetRef} position={[tx, ty, tz]} />
    </>
  )
}

function HemisphereLight({ cfg }: { cfg: HemisphereLightConfig }) {
  return (
    <hemisphereLight
      color={cfg.skyColor ?? cfg.color ?? '#ffffff'}
      groundColor={cfg.groundColor ?? '#444444'}
      intensity={cfg.intensity ?? 1}
    />
  )
}

function Light({ cfg }: { cfg: LightConfig }) {
  switch (cfg.type) {
    case 'ambient':
      return (
        <ambientLight color={cfg.color ?? '#ffffff'} intensity={cfg.intensity ?? 1} />
      )
    case 'hemisphere':
      return <HemisphereLight cfg={cfg} />
    case 'directional':
      return <DirectionalLight cfg={cfg} />
    case 'point':
      return <PointLight cfg={cfg} />
    case 'spot':
      return <SpotLight cfg={cfg} />
    default:
      return null
  }
}

export function SceneLights() {
  const lights = useSceneStore((s) => s.config.lights)
  if (!lights?.length) return null

  return (
    <>
      {lights.map((cfg, i) => (
        <Light key={cfg.id ?? `${cfg.type}-${i}`} cfg={cfg} />
      ))}
    </>
  )
}
