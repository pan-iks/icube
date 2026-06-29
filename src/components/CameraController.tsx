import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useSceneStore } from '../store/scene.store'
import type { Vec3, CmdCameraDetail } from '../types/config'

interface CameraControllerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
}

export function CameraController({ containerRef }: CameraControllerProps) {
  const { camera } = useThree()
  const setCameraTarget = useSceneStore((s) => s.setCameraTarget)
  const setActiveControls = useSceneStore((s) => s.setActiveControls)

  // Stale-ref so the event handler always sees the current target
  const cameraTarget = useSceneStore((s) => s.cameraTarget)
  const targetRef = useRef<Vec3>(cameraTarget)
  useEffect(() => { targetRef.current = cameraTarget }, [cameraTarget])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handler = (e: Event) => {
      const { position, target, duration = 1.2, controls } = (e as CustomEvent<CmdCameraDetail>).detail

      // Disable orbit during animation — they'd fight over camera.position
      setActiveControls('none')

      gsap.killTweensOf(camera.position)

      if (position) {
        gsap.to(camera.position, {
          x: position[0], y: position[1], z: position[2],
          duration,
          ease: 'power3.inOut',
        })
      }

      const newTarget = target ?? targetRef.current
      const proxy = { x: targetRef.current[0], y: targetRef.current[1], z: targetRef.current[2] }

      gsap.killTweensOf(proxy)
      gsap.to(proxy, {
        x: newTarget[0], y: newTarget[1], z: newTarget[2],
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          // Update store (→ OrbitControls.target) and keep camera looking at moving target
          const t: Vec3 = [proxy.x, proxy.y, proxy.z]
          setCameraTarget(t)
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
