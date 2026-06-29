import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { PerspectiveCamera as DreiPerspectiveCamera, OrthographicCamera as DreiOrthographicCamera } from '@react-three/drei'
import { useSceneStore } from '../store/scene.store'
import type { PerspectiveCameraConfig, OrthographicCameraConfig } from '../types/config'

function PerspectiveCam({ cfg }: { cfg: PerspectiveCameraConfig }) {
  const [x, y, z] = cfg.position
  return (
    <DreiPerspectiveCamera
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

  // keep aspect stable on resize
  const half = { w: size.width / 2 / zoom, h: size.height / 2 / zoom }

  useEffect(() => {}, [size])

  return (
    <DreiOrthographicCamera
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

  if (cameraConfig.type === 'orthographic') {
    return <OrthographicCam cfg={cameraConfig} />
  }

  return <PerspectiveCam cfg={cameraConfig} />
}
