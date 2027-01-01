import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { PerspectiveCamera as DreiPerspectiveCamera, OrthographicCamera as DreiOrthographicCamera } from '@react-three/drei'
import type { Camera } from 'three'
import { useSceneStore } from '../store/scene.store'
import type { PerspectiveCameraConfig, OrthographicCameraConfig, Vec3 } from '../types/config'

/**
 * Aims the camera at its configured `target`. Controls (OrbitControls) and camera fly-tos
 * aim the camera themselves, but with `controls: none` nothing else would — the camera
 * would keep its default orientation (looking down -Z) and miss the target entirely.
 */
function useLookAt(position: Vec3, target: Vec3 | undefined) {
  const ref = useRef<Camera>(null)
  const [px, py, pz] = position
  const [tx, ty, tz] = target ?? [0, 0, 0]
  useLayoutEffect(() => {
    ref.current?.lookAt(tx, ty, tz)
  }, [px, py, pz, tx, ty, tz])
  return ref
}

function PerspectiveCam({ cfg }: { cfg: PerspectiveCameraConfig }) {
  const [x, y, z] = cfg.position
  const ref = useLookAt(cfg.position, cfg.target)
  return (
    <DreiPerspectiveCamera
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      makeDefault
      position={[x, y, z]}
      fov={cfg.fov ?? 50}
      near={cfg.near ?? 0.1}
      far={cfg.far ?? 1000}
    />
  )
}

function OrthographicCam({ cfg }: { cfg: OrthographicCameraConfig }) {
  const { size } = useThree()
  const [x, y, z] = cfg.position
  const zoom = cfg.zoom ?? 1
  const ref = useLookAt(cfg.position, cfg.target)

  // Recomputed every render; `size` from useThree changes on resize, keeping aspect stable.
  const half = { w: size.width / 2 / zoom, h: size.height / 2 / zoom }

  return (
    <DreiOrthographicCamera
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      makeDefault
      position={[x, y, z]}
      zoom={zoom}
      left={-half.w}
      right={half.w}
      top={half.h}
      bottom={-half.h}
      near={cfg.near ?? 0.1}
      far={cfg.far ?? 1000}
    />
  )
}

export function SceneCamera() {
  const cameraConfig = useSceneStore((s) => s.config.camera)
  const activeCameraId = useSceneStore((s) => s.activeCameraId)
  const activeCameraObj = useSceneStore((s) =>
    s.activeCameraId ? s.objectsMap[s.activeCameraId] : undefined,
  )

  // A camera OBJECT is active — it renders (and makeDefaults) itself inside the object
  // tree; the standalone config camera steps aside. Invalid ids fall back to config.camera.
  if (activeCameraId && activeCameraObj?.type === 'camera') return null

  if (cameraConfig.type === 'orthographic') {
    return <OrthographicCam cfg={cameraConfig} />
  }

  return <PerspectiveCam cfg={cameraConfig} />
}
