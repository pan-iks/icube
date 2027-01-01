import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Color,
  DoubleSide,
  Mesh,
  Plane,
  Vector3,
  type DirectionalLight,
  type Material,
  type Object3D,
} from 'three'
import { useSceneStore } from '../api'
import { getSunInfo } from './sun'
import type { DaylightConfig, DaylightShadowConfig } from './types'

// ─── Look by the height of the sun ─────────────────────────────────────────────
// [elevation in degrees, value]; illustrative, not photometric

const SUN_STRENGTH = [[0, 0], [2, 0.15], [5, 0.35], [10, 0.55], [20, 0.78], [40, 0.95], [60, 1]] as const
const SKY_STRENGTH = [[-12, 0.2], [-6, 0.3], [0, 0.55], [10, 0.8], [40, 1]] as const
const SUN_COLOR = [[0, '#ff7a33'], [8, '#ffb46b'], [25, '#ffe2bd'], [50, '#fff4e6']] as const
const SKY_COLOR = [[-10, '#6f86b8'], [0, '#c9cfe6'], [15, '#dcebff']] as const
const NIGHT_BACKGROUND = [[-12, '#0d1626'], [-5, '#3a4766'], [0, '#d6b9a6'], [7, '#d3d8df']] as const
/** From here up the background has its daytime color */
const DAY_ELEVATION = 20
const GROUND_COLOR = '#8d8674'

function ramp<T, R>(stops: readonly (readonly [number, T])[], at: number, mix: (a: T, b: T, t: number) => R) {
  const next = stops.findIndex(([x]) => x > at)
  const b = stops[next === -1 ? stops.length - 1 : next]!
  const a = next > 0 ? stops[next - 1]! : b
  return mix(a[1], b[1], a === b ? 0 : (at - a[0]) / (b[0] - a[0]))
}
const mixNumbers = (a: number, b: number, t: number) => a + (b - a) * t
const mixColors = (a: string, b: string, t: number) => `#${new Color(a).lerp(new Color(b), t).getHexString()}`

// ─── Component ─────────────────────────────────────────────────────────────────

export function Daylight({ config }: { config: DaylightConfig }) {
  const { time, timeZone, latitude, longitude, north = 0 } = config
  const { azimuth, elevation } = useMemo(
    () => getSunInfo({ time, timeZone, latitude, longitude }),
    [time, timeZone, latitude, longitude],
  )
  const dayBackground = useSceneStore((s) => s.config.renderer?.background) ?? '#cfe0f0'

  return (
    <>
      <Sun
        azimuth={azimuth + north}
        elevation={elevation}
        intensity={(config.sunIntensity ?? 3) * ramp(SUN_STRENGTH, elevation, mixNumbers)}
        shadow={config.shadow}
      />
      <hemisphereLight
        color={ramp(SKY_COLOR, elevation, mixColors)}
        groundColor={GROUND_COLOR}
        intensity={(config.skyIntensity ?? 1.5) * ramp(SKY_STRENGTH, elevation, mixNumbers)}
      />
      {config.background !== false && (
        <color
          attach="background"
          args={[ramp([...NIGHT_BACKGROUND, [DAY_ELEVATION, dayBackground]], elevation, mixColors)]}
        />
      )}
      <ShadowCasters shadowOnly={config.shadowOnly} cutout={config.cutout} />
    </>
  )
}

interface SunProps {
  /** Clockwise from -Z */
  azimuth: number
  elevation: number
  intensity: number
  shadow?: DaylightShadowConfig
}

/** Always mounted, even at night: a change in the number of lights recompiles every material */
function Sun({ azimuth, elevation, intensity, shadow = {} }: SunProps) {
  const { center = [0, 0, 0], radius = 20, reach = radius * 4, mapSize = 2048 } = shadow
  const light = useRef<DirectionalLight>(null)
  const target = useRef<Object3D>(null)
  useEffect(() => {
    if (light.current && target.current) light.current.target = target.current
  }, [mapSize])

  const a = (azimuth * Math.PI) / 180
  const e = (elevation * Math.PI) / 180
  const [x, y, z] = center
  const depth = reach + radius
  const texel = (2 * radius) / mapSize

  return (
    <>
      <directionalLight
        // The size of an existing shadow map cannot be changed
        key={mapSize}
        ref={light}
        color={ramp(SUN_COLOR, elevation, mixColors)}
        intensity={intensity}
        position={[
          x + Math.cos(e) * Math.sin(a) * reach,
          y + Math.sin(e) * reach,
          z - Math.cos(e) * Math.cos(a) * reach,
        ]}
        castShadow
        shadow-mapSize={[mapSize, mapSize]}
        // Half a texel, given as a share of the depth range
        shadow-bias={(-0.5 * texel) / depth}
        shadow-normalBias={1.5 * texel}
      >
        <orthographicCamera attach="shadow-camera" args={[-radius, radius, radius, -radius, 0, depth]} />
      </directionalLight>
      <object3D ref={target} position={[x, y, z]} />
    </>
  )
}

// ─── What blocks the sun ───────────────────────────────────────────────────────

const isClear = ({ material }: Mesh) =>
  !Array.isArray(material) && material.transparent && material.opacity < 0.9

/** Planes of a box; with `clipIntersection` they remove what is inside of it */
function boxPlanes({ min, max }: NonNullable<DaylightConfig['cutout']>) {
  return [0, 1, 2].flatMap((axis) => {
    const normal = new Vector3().setComponent(axis, 1)
    return [new Plane(normal.clone().negate(), min[axis]!), new Plane(normal, -max[axis]!)]
  })
}

/** Lets the sun through glass, and makes the `shadowOnly` objects invisible */
function ShadowCasters({ shadowOnly, cutout }: Pick<DaylightConfig, 'shadowOnly' | 'cutout'>) {
  const objectRefs = useSceneStore((s) => s.objectRefs)
  const changed = useRef(new Map<Mesh, () => void>())

  // By value: patching the time must not redo all materials
  const key = JSON.stringify([shadowOnly, cutout])
  useEffect(() => {
    const undo = changed.current
    return () => {
      undo.forEach((restore) => restore())
      undo.clear()
    }
  }, [key])

  // Models arrive any time later, there is no event for that. Runs before the frame is drawn.
  useFrame(({ gl, scene }) => {
    for (const id of shadowOnly ?? []) {
      objectRefs.get(id)?.traverse((mesh) => {
        if (!(mesh instanceof Mesh) || changed.current.has(mesh)) return
        const { material: original, castShadow } = mesh
        const hidden = ((Array.isArray(original) ? original[0] : original) as Material).clone()
        if (isClear(mesh)) hidden.visible = false
        hidden.colorWrite = false
        hidden.depthWrite = false
        hidden.shadowSide = DoubleSide
        if (cutout) {
          gl.localClippingEnabled = true
          hidden.clippingPlanes = boxPlanes(cutout)
          hidden.clipIntersection = true
          hidden.clipShadows = true
        }
        mesh.material = hidden
        mesh.castShadow = true
        changed.current.set(mesh, () => {
          mesh.material = original
          mesh.castShadow = castShadow
          hidden.dispose()
        })
      })
    }
    scene.traverse((mesh) => {
      if (!(mesh instanceof Mesh) || !mesh.castShadow || changed.current.has(mesh) || !isClear(mesh)) return
      mesh.castShadow = false
      changed.current.set(mesh, () => {
        mesh.castShadow = true
      })
    })
  })

  return null
}
