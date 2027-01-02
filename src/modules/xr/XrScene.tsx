import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useStore } from '@react-three/fiber'
import {
  Matrix4,
  Quaternion,
  Ray,
  Vector3,
  type ArrayCamera,
  type Group,
  type Mesh,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three'
import type { XrMode } from '../../types/config'
import { tickAnimations, useSceneStore } from '../api'
import type { XrArConfig, XrVrConfig } from './types'

const UP = new Vector3(0, 1, 0)
/** Closest visible distance in real meters */
const NEAR = 0.05
const FAR = 1000
/** Length of the pointer of a controller in meters */
const RAY_LENGTH = 3
/** Seconds between two checks of what a controller points at; big models are slow to test */
const HOVER_INTERVAL = 0.05
const TURN = Math.PI / 6

/** Angle around Y from +Z to the direction */
const heading = (direction: Vector3) => Math.atan2(direction.x, direction.z)

/**
 * The rig maps the real space (meters, its origin chosen by the device) to the scene. The
 * scene itself never moves, so lights, shadows and everything that counts in world
 * coordinates work as usual.
 */
function placeRig(rig: Group, scenePoint: Vector3, realPoint: Vector3, yaw: number, unitsPerMeter: number) {
  rig.quaternion.setFromAxisAngle(UP, yaw)
  rig.scale.setScalar(unitsPerMeter)
  rig.position.copy(scenePoint).sub(realPoint.clone().multiplyScalar(unitsPerMeter).applyQuaternion(rig.quaternion))
  rig.updateWorldMatrix(true, true)
}
const rigYaw = (rig: Group) => 2 * Math.atan2(rig.quaternion.y, rig.quaternion.w)

function readPose(pose: XRPose) {
  const { position: p, orientation: o } = pose.transform
  return {
    position: new Vector3(p.x, p.y, p.z),
    forward: new Vector3(0, 0, -1).applyQuaternion(new Quaternion(o.x, o.y, o.z, o.w)),
  }
}

/**
 * For two eyes Three culls with a camera behind them, and moves its near plane by the
 * distance in scene units. In a scaled scene that would cut off everything within reach.
 */
function fixCulling({ xr }: WebGLRenderer) {
  const camera: ArrayCamera = xr.getCamera()
  if (camera.cameras.length < 2) return
  const e = camera.projectionMatrix.elements
  e[10] = -(FAR + NEAR) / (FAR - NEAR)
  e[14] = (-2 * FAR * NEAR) / (FAR - NEAR)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

interface XrSceneProps {
  session: XRSession
  mode: XrMode
  ar: XrArConfig
  vr: XrVrConfig
  /** AR: the scene follows the surface the viewer looks at, until a tap */
  placing: boolean
  onPlaced: () => void
}

export function XrScene({ session, mode, ar, vr, placing, onPlaced }: XrSceneProps) {
  const store = useStore()
  const objectRefs = useSceneStore((s) => s.objectRefs)
  const objectsMap = useSceneStore((s) => s.objectsMap)
  const cameraTarget = useSceneStore((s) => s.cameraTarget)
  const isHovering = useSceneStore((s) => s.hoveredId !== null)

  const rigRef = useRef<Group>(null)
  const cameraRef = useRef<PerspectiveCamera>(null)
  const raysRef = useRef<Group>(null)
  /** Position of the camera before the session */
  const startRef = useRef(new Vector3())
  /** AR: a surface was found; VR: the viewer was put to the start */
  const placedRef = useRef(false)
  /** undefined = not known yet, null = the device has no hit test */
  const hitTestRef = useRef<XRHitTestSource | null | undefined>(undefined)
  const pointerRef = useRef<XRInputSource | null>(null)
  const rayRef = useRef(new Ray())
  const hoverRef = useRef({ wait: 0, active: false })
  const turnedRef = useRef(false)

  // ─── Camera ──────────────────────────────────────────────────────────────────
  // Three writes the pose of the viewer into the camera it renders with, so the session has
  // its own; the one of the scene stays where it was. Layout effect: a frame of the headset
  // can come before the ordinary ones run, and it needs the start position.
  useLayoutEffect(() => {
    const camera = cameraRef.current!
    const { gl } = store.getState()
    let original = store.getState().camera
    original.getWorldPosition(startRef.current)

    const take = () => {
      const current = store.getState().camera
      if (current === camera) return
      original = current // e.g. the setCamera action of an object; will apply after the session
      store.setState({ camera })
    }
    take()
    const unsubscribe = store.subscribe(take)

    const restore = () => {
      gl.xr.removeEventListener('sessionend', restore)
      unsubscribe()
      store.setState({ camera: original })
      // Three returns to the size from before the session, but the phone may have been turned
      const { size, viewport } = store.getState()
      gl.setPixelRatio(viewport.dpr)
      gl.setSize(size.width, size.height)
    }
    return () => {
      // The module was turned off during a session: frames still come until it ends
      if (gl.xr.isPresenting) gl.xr.addEventListener('sessionend', restore)
      else restore()
    }
  }, [store])

  // ─── AR: real world instead of the background ────────────────────────────────
  const hideKey = mode === 'ar' ? JSON.stringify(ar.hide ?? []) : '[]'
  const objectsRef = useRef({ objectRefs, objectsMap })
  useEffect(() => {
    objectsRef.current = { objectRefs, objectsMap }
  }, [objectRefs, objectsMap])
  useEffect(
    () => () => {
      const { objectRefs, objectsMap } = objectsRef.current
      for (const id of JSON.parse(hideKey) as string[]) {
        const object = objectRefs.get(id)
        if (object) object.visible = objectsMap[id]?.visible !== false
      }
    },
    [hideKey],
  )

  const removedRef = useRef<Pick<ReturnType<typeof store.getState>['scene'], 'background' | 'fog'>>({
    background: null,
    fog: null,
  })
  useEffect(() => {
    if (mode !== 'ar') return
    const { scene, gl } = store.getState()
    const removed = removedRef.current
    // The overlay lies over the image from the camera, and the canvas in it holds its last frame
    const { style } = gl.domElement
    const { visibility } = style
    style.visibility = 'hidden'
    return () => {
      style.visibility = visibility
      scene.visible = true
      scene.background ??= removed.background
      scene.fog ??= removed.fog
    }
  }, [store, mode])

  useEffect(() => {
    if (mode !== 'ar') return
    let source: XRHitTestSource | null = null
    let current = true
    const request = async () => {
      try {
        const viewer = await session.requestReferenceSpace('viewer')
        source = (await session.requestHitTestSource?.({ space: viewer })) ?? null
      } catch {
        source = null
      }
      if (current) hitTestRef.current = source
      else source?.cancel()
    }
    void request()
    return () => {
      current = false
      // Throws when the session is over
      try {
        source?.cancel()
      } catch {
        /* nothing to cancel */
      }
    }
  }, [session, mode])

  // ─── Pointing ────────────────────────────────────────────────────────────────
  // Goes through Fiber's own events, with the ray of the controller (or of the tap) in place
  // of the one from the mouse: selection, hover and interactions need nothing special.
  const send = (name: 'onPointerMove' | 'onPointerDown' | 'onPointerUp' | 'onClick', source: XRInputSource, pose: XRPose) => {
    const { position, forward } = readPose(pose)
    const rig = rigRef.current!
    rayRef.current.set(position, forward).applyMatrix4(rig.matrixWorld)
    const event = {
      pointerId: 1,
      pointerType: source.targetRayMode === 'screen' ? 'touch' : 'xr',
      button: 0,
      offsetX: 0,
      offsetY: 0,
    }
    store.getState().events.handlers?.[name](event as unknown as PointerEvent & WheelEvent)
  }

  const onSelect = ({ frame, inputSource }: XRInputSourceEvent) => {
    if (mode === 'ar' && placing) {
      if (placedRef.current) onPlaced()
      return
    }
    const space = store.getState().gl.xr.getReferenceSpace()
    const pose = space && frame.getPose(inputSource.targetRaySpace, space)
    if (!pose) return
    if (inputSource.targetRayMode === 'tracked-pointer') pointerRef.current = inputSource
    send('onPointerDown', inputSource, pose)
    send('onPointerUp', inputSource, pose)
    send('onClick', inputSource, pose)
  }
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  })

  useLayoutEffect(() => {
    const { events, setEvents } = store.getState()
    const { connected, compute, handlers } = events
    // Touches of the overlay would be handled twice, the second time with a wrong ray
    events.disconnect?.()
    setEvents({
      compute: (_event, state) => {
        state.pointer.set(0, 0)
        state.raycaster.ray.copy(rayRef.current)
        state.raycaster.camera = state.camera
      },
    })
    const listener = (e: XRInputSourceEvent) => onSelectRef.current(e)
    session.addEventListener('select', listener)
    return () => {
      session.removeEventListener('select', listener)
      handlers?.onPointerLeave(new PointerEvent('pointerleave') as PointerEvent & WheelEvent)
      setEvents({ compute })
      if (connected) events.connect?.(connected as HTMLElement)
    }
  }, [store, session])

  // ─── Every frame ─────────────────────────────────────────────────────────────

  /** AR: puts the anchor on the surface in front of the viewer */
  const followSurface = (rig: Group, frame: XRFrame, space: XRReferenceSpace, viewer: ReturnType<typeof readPose>) => {
    const source = hitTestRef.current
    if (source === undefined) return
    let point: Vector3 | undefined
    if (source) {
      for (const hit of frame.getHitTestResults(source)) {
        const pose = hit.getPose(space)
        if (!pose) continue
        const matrix = new Matrix4().fromArray(pose.transform.matrix)
        // Y of a hit is the normal of the surface: skip walls
        if (new Vector3().setFromMatrixColumn(matrix, 1).y < 0.8) continue
        point = new Vector3().setFromMatrixPosition(matrix)
        break
      }
    } else if (!placedRef.current) {
      const ahead = viewer.forward.clone().setY(0).normalize().multiplyScalar(1.5)
      point = viewer.position.clone().add(ahead)
      point.y -= 1.2
    }
    if (!point) return
    const anchor = new Vector3(...(ar.anchor ?? [0, 0, 0]))
    // Turned to the viewer by the side that was seen on the screen
    const yaw = heading(startRef.current.clone().sub(anchor)) - heading(viewer.position.clone().sub(point))
    placeRig(rig, anchor, point, yaw, 1 / (ar.scale || 1))
    placedRef.current = true
  }

  /** VR: left stick walks where the viewer looks, right one turns */
  const walk = (rig: Group, viewer: ReturnType<typeof readPose>, delta: number) => {
    const speed = vr.speed ?? 2
    let turn = 0
    for (const { gamepad, handedness } of session.inputSources) {
      if (!gamepad || gamepad.axes.length < 4) continue
      const x = gamepad.axes[2]!
      const y = gamepad.axes[3]!
      if (handedness === 'right') {
        turn = x
      } else if (speed && Math.hypot(x, y) > 0.15) {
        // Forward is -Y on the stick
        const direction = new Vector3(-x, 0, -y).applyAxisAngle(UP, heading(viewer.forward) + rigYaw(rig))
        rig.position.addScaledVector(direction, speed * Math.min(delta, 0.1))
        rig.updateWorldMatrix(true, true)
      }
    }
    if (Math.abs(turn) < 0.3) turnedRef.current = false
    else if (Math.abs(turn) > 0.7 && !turnedRef.current) {
      turnedRef.current = true
      const head = viewer.position.clone().applyMatrix4(rig.matrixWorld)
      placeRig(rig, head, viewer.position, rigYaw(rig) - Math.sign(turn) * TURN, rig.scale.x)
    }
  }

  const point = (frame: XRFrame, space: XRReferenceSpace, delta: number, enabled: boolean) => {
    const sources = [...session.inputSources].filter((s) => s.targetRayMode === 'tracked-pointer')
    raysRef.current?.children.forEach((ray, i) => {
      const pose = sources[i] && frame.getPose(sources[i].targetRaySpace, space)
      ray.visible = !!pose
      if (!pose) return
      const { position: p, orientation: o } = pose.transform
      ray.position.set(p.x, p.y, p.z)
      ray.quaternion.set(o.x, o.y, o.z, o.w)
    })

    const hover = hoverRef.current
    hover.wait -= delta
    if (hover.wait > 0) return
    hover.wait = HOVER_INTERVAL
    // The hand that clicked last, at first the right one; there is one hovered object at a time
    const source =
      sources.find((s) => s === pointerRef.current) ?? sources.find((s) => s.handedness === 'right') ?? sources[0]
    const pose = enabled && source && frame.getPose(source.targetRaySpace, space)
    if (pose) {
      send('onPointerMove', source, pose)
      hover.active = true
    } else if (hover.active) {
      store.getState().events.handlers?.onPointerLeave(new PointerEvent('pointerleave') as PointerEvent & WheelEvent)
      hover.active = false
    }
  }

  useFrame(({ gl, scene }, delta, frame) => {
    const rig = rigRef.current
    const camera = cameraRef.current
    const space = gl.xr.getReferenceSpace()
    if (!frame || !space || !rig || !camera) return
    // Headsets pause requestAnimationFrame of the page, which GSAP runs on
    tickAnimations()

    const pose = frame.getViewerPose(space)
    if (pose) {
      const viewer = readPose(pose)
      if (mode === 'ar') {
        if (placing) followSurface(rig, frame, space, viewer)
      } else if (!placedRef.current) {
        const position = new Vector3(...(vr.position ?? [startRef.current.x, 0, startRef.current.z]))
        const ahead = new Vector3(...(vr.target ?? cameraTarget)).sub(position)
        placeRig(rig, position, viewer.position.clone().setY(0), heading(ahead) - heading(viewer.forward), 1)
        placedRef.current = true
      } else {
        walk(rig, viewer, delta)
      }
    }

    if (mode === 'ar') {
      scene.visible = placedRef.current
      // They load and change at any time
      const removed = removedRef.current
      if (scene.background) {
        removed.background = scene.background
        scene.background = null
      }
      if (scene.fog) {
        removed.fog = scene.fog
        scene.fog = null
      }
      for (const id of ar.hide ?? []) {
        const object = objectRefs.get(id)
        if (object) object.visible = false
      }
    }

    point(frame, space, delta, placedRef.current && !placing)

    rig.updateWorldMatrix(true, true)
    gl.xr.updateCamera(camera)
    if (rig.scale.x !== 1) fixCulling(gl)
  })

  return (
    <group ref={rigRef}>
      <perspectiveCamera ref={cameraRef} near={NEAR} far={FAR} />
      <group ref={raysRef}>
        {[0, 1].map((i) => (
          <group key={i} visible={false}>
            <mesh position={[0, 0, -RAY_LENGTH / 2]} raycast={noRaycast}>
              <boxGeometry args={[0.003, 0.003, RAY_LENGTH]} />
              <meshBasicMaterial color={isHovering ? '#00aaff' : '#ffffff'} transparent opacity={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

const noRaycast: Mesh['raycast'] = () => {}
