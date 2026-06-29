import { Vector3, Euler, Color } from 'three'
import type { Vec3, EulerAngles, ColorValue } from '../types/config'

const DEG2RAD = Math.PI / 180

export function toVector3(v: Vec3 | undefined, fallback: Vec3 = [0, 0, 0]): Vector3 {
  const [x, y, z] = v ?? fallback
  return new Vector3(x, y, z)
}

export function toEuler(
  angles: EulerAngles | undefined,
  degrees: boolean,
  fallback: EulerAngles = [0, 0, 0],
): Euler {
  const [x, y, z] = angles ?? fallback
  const f = degrees ? DEG2RAD : 1
  return new Euler(x * f, y * f, z * f)
}

export function toScale(scale: Vec3 | number | undefined): [number, number, number] {
  if (scale === undefined) return [1, 1, 1]
  if (typeof scale === 'number') return [scale, scale, scale]
  return scale
}

export function toColor(color: ColorValue | undefined, fallback = '#ffffff'): Color {
  return new Color(color ?? fallback)
}

export function vec3ToArray(v: Vector3): Vec3 {
  return [v.x, v.y, v.z]
}
