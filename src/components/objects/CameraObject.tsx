import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  PerspectiveCamera as DreiPerspectiveCamera,
  OrthographicCamera as DreiOrthographicCamera,
} from '@react-three/drei'
import type { PerspectiveCamera, OrthographicCamera } from 'three'
import type { CameraObjectConfig } from '../../types/config'

interface CameraObjectProps {
  objectConfig: CameraObjectConfig
  /** True when this camera object is the scene's active (default) camera */
  active: boolean
  selected: boolean
  selectionColor: string
}

/**
 * A camera as a regular scene node. Lives inside SceneObject's transform group, so it
 * inherits parent transforms and is animatable like any other object (targetId).
 * `makeDefault` follows the store's activeCameraId — switching cameras is just a
 * makeDefault flip; Drei restores the previous camera when this one unmounts.
 */
export function CameraObject({ objectConfig: cfg, active, selected, selectionColor }: CameraObjectProps) {
  const camRef = useRef<PerspectiveCamera | OrthographicCamera | null>(null)

  // Track the look-at point every frame — keeps aim correct while this camera
  // (or any ancestor) is being animated. lookAt works in world space.
  const target = cfg.target
  useFrame(() => {
    if (target && camRef.current) camRef.current.lookAt(target[0], target[1], target[2])
  })

  const gizmoColor = selected ? selectionColor : '#ffcc00'

  return (
    <>
      {(cfg.cameraType ?? 'perspective') === 'perspective' ? (
        <DreiPerspectiveCamera
          ref={camRef as React.RefObject<PerspectiveCamera>}
          makeDefault={active}
          fov={cfg.fov ?? 50}
          near={cfg.near ?? 0.1}
          far={cfg.far ?? 1000}
        />
      ) : (
        <DreiOrthographicCamera
          ref={camRef as React.RefObject<OrthographicCamera>}
          makeDefault={active}
          zoom={cfg.zoom ?? 1}
          near={cfg.near ?? 0.1}
          far={cfg.far ?? 1000}
        />
      )}

      {/* Authoring gizmo — only while not looking through this camera */}
      {!active && cfg.helper && (
        <group>
          <mesh>
            <boxGeometry args={[0.4, 0.28, 0.5]} />
            <meshBasicMaterial wireframe color={gizmoColor} />
          </mesh>
          {/* lens cone pointing down the camera's -Z */}
          <mesh position={[0, 0, -0.45]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.2, 0.4, 4]} />
            <meshBasicMaterial wireframe color={gizmoColor} />
          </mesh>
        </group>
      )}
    </>
  )
}
