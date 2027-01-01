import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Spherical, Vector3 } from 'three'
import gsap from 'gsap'
import { useSceneStore } from '../store/scene.store'
import type { Vec3, CmdCameraDetail } from '../types/config'

interface CameraControllerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
}

/** Offset from the target at progress 0–1, interpolated on a sphere the shorter way around. */
function createSwing(
  fromPosition: Vector3,
  fromTarget: Vec3,
  toPosition: Vec3,
  toTarget: Vec3,
  keepDistance: boolean,
) {
  const from = new Spherical().setFromVector3(fromPosition.clone().sub(new Vector3(...fromTarget)))
  const to = new Spherical().setFromVector3(new Vector3(...toPosition).sub(new Vector3(...toTarget)))
  const fullTurn = 2 * Math.PI
  const dTheta = to.theta - from.theta - fullTurn * Math.round((to.theta - from.theta) / fullTurn)
  const dPhi = to.phi - from.phi
  const dRadius = keepDistance ? 0 : to.radius - from.radius
  return (progress: number) =>
    new Vector3().setFromSphericalCoords(
      from.radius + dRadius * progress,
      from.phi + dPhi * progress,
      from.theta + dTheta * progress,
    )
}

export function CameraController({ containerRef }: CameraControllerProps) {
  const { camera } = useThree()
  const setCameraTarget = useSceneStore((s) => s.setCameraTarget)
  const setActiveControls = useSceneStore((s) => s.setActiveControls)

  // Stale-ref so the event handler always sees the current target
  const cameraTarget = useSceneStore((s) => s.cameraTarget)
  const targetRef = useRef<Vec3>(cameraTarget)
  useEffect(() => { targetRef.current = cameraTarget }, [cameraTarget])

  // Running fly-to — a new one replaces it instead of fighting over the camera
  const flightRef = useRef<gsap.core.Tween | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handler = (e: Event) => {
      const {
        position,
        target,
        path = 'linear',
        keepDistance = false,
        duration = 1.2,
        controls,
      } = (e as CustomEvent<CmdCameraDetail>).detail

      // Disable orbit during animation — they'd fight over camera.position
      setActiveControls('none')

      gsap.killTweensOf(camera.position)
      flightRef.current?.kill()

      if (position && path === 'linear') {
        gsap.to(camera.position, {
          x: position[0], y: position[1], z: position[2],
          duration,
          ease: 'power3.inOut',
        })
      }

      const newTarget = target ?? targetRef.current
      const proxy = { x: targetRef.current[0], y: targetRef.current[1], z: targetRef.current[2] }

      const swing = position && path === 'orbit'
        ? createSwing(camera.position, targetRef.current, position, newTarget, keepDistance)
        : null

      flightRef.current = gsap.to(proxy, {
        x: newTarget[0], y: newTarget[1], z: newTarget[2],
        duration,
        ease: 'power3.inOut',
        onUpdate() {
          // Update store (→ OrbitControls.target) and keep camera looking at moving target
          const t: Vec3 = [proxy.x, proxy.y, proxy.z]
          setCameraTarget(t)
          // `ratio` is the eased progress
          if (swing) camera.position.copy(swing(this.ratio as number)).add(new Vector3(...t))
          camera.lookAt(proxy.x, proxy.y, proxy.z)
        },
        onComplete: () => {
          // controls === undefined → default to 'orbit'
          // controls === null     → stay at 'none'
          // controls === 'orbit'  → activate orbit
          if (controls !== null) {
            setActiveControls(controls ?? 'orbit')
          }
        },
      })
    }

    el.addEventListener('icube:internal:camera', handler)
    return () => el.removeEventListener('icube:internal:camera', handler)
  }, [containerRef, camera, setCameraTarget, setActiveControls])

  return null
}
