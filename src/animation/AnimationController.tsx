import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Mesh, type Object3D, type Material } from 'three'
import { useSceneStore } from '../store/scene.store'
import type { AnimationConfig, AnimationLifecycleEvent } from '../types/config'
import { toScale } from '../utils/math'

gsap.registerPlugin(ScrollTrigger)

const DEG2RAD = Math.PI / 180

/**
 * Play for repeatable triggers (click, cmd:play). A finished timeline parked at its end
 * would make play() a no-op — replay it instead. invalidate() re-records start values from
 * the target's CURRENT state, so timelines animating the same object compose naturally
 * (e.g. one click-animation moves it up, another moves it back — alternating clicks keep
 * working instead of jumping to stale cached starts).
 */
function replay(tl: gsap.core.Timeline) {
  if (tl.totalProgress() === 1) tl.invalidate().restart(true)
  else tl.play()
}

/** Collects every material under an object so opacity keyframes can tween them all. */
function collectMaterials(target: Object3D): Material[] {
  const mats: Material[] = []
  target.traverse((child) => {
    if (!(child instanceof Mesh) || !child.material) return
    if (Array.isArray(child.material)) mats.push(...child.material)
    else mats.push(child.material)
  })
  return mats
}

interface AnimationControllerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
}

function buildTimeline(
  anim: AnimationConfig,
  target: Object3D,
  degreesRotation: boolean,
): gsap.core.Timeline | null {
  const tl = gsap.timeline({
    paused: true,
    repeat: anim.repeat,
    yoyo: anim.yoyo,
    delay: anim.delay ?? 0,
  })

  const sorted = [...anim.keyframes].sort((a, b) => a.at - b.at)
  const total = anim.duration ?? 1
  const ease = anim.ease ?? 'none'

  // Opacity tweens the materials, not the transform. Collect them once and flip
  // `transparent` on so partial opacity actually renders. NOTE: async-loaded models may
  // not have their meshes mounted yet when this runs — opacity best-effort applies to
  // whatever is present (primitives/text always; models only once loaded).
  const materials = sorted.some((k) => k.opacity !== undefined) ? collectMaterials(target) : []
  for (const mat of materials) mat.transparent = true

  for (let i = 0; i < sorted.length; i++) {
    const kf = sorted[i]!
    const prevAt = i === 0 ? 0 : (sorted[i - 1]?.at ?? 0)
    // Absolute start position on the timeline so that position/rotation/scale of the
    // same keyframe animate *concurrently* (all pinned to `start`), not one after another.
    const start = prevAt * total
    const duration = (kf.at - prevAt) * total

    if (kf.position) {
      tl.to(
        target.position,
        { x: kf.position[0], y: kf.position[1], z: kf.position[2], duration, ease },
        start,
      )
    }

    if (kf.rotation) {
      const f = degreesRotation ? DEG2RAD : 1
      tl.to(
        target.rotation,
        { x: kf.rotation[0] * f, y: kf.rotation[1] * f, z: kf.rotation[2] * f, duration, ease },
        start,
      )
    }

    if (kf.scale !== undefined) {
      const s = toScale(kf.scale)
      tl.to(target.scale, { x: s[0], y: s[1], z: s[2], duration, ease }, start)
    }

    if (kf.opacity !== undefined) {
      for (const mat of materials) {
        tl.to(mat, { opacity: kf.opacity, duration, ease }, start)
      }
    }
  }

  return tl
}

export function AnimationController({ containerRef }: AnimationControllerProps) {
  const animations = useSceneStore((s) => s.config.animations)
  const objectRefs = useSceneStore((s) => s.objectRefs)
  const degreesRotation = useSceneStore((s) => s.config.degreesRotation ?? true)
  const { scene } = useThree()

  const timelinesRef = useRef<Map<string, gsap.core.Timeline>>(new Map())
  // IDs already wired up — objectRefs registers one-by-one as objects mount, so this effect
  // re-runs many times during load. Building incrementally (skip already-built) avoids
  // tearing down and restarting every timeline (and re-firing 'load' animations) each time.
  const builtRef = useRef<Set<string>>(new Set())
  // Track only the ScrollTriggers this instance created, so teardown doesn't kill triggers
  // belonging to other SceneConfigurator instances on the page.
  const scrollTriggersRef = useRef<ScrollTrigger[]>([])

  useEffect(() => {
    if (!animations?.length) return

    const timelines = timelinesRef.current
    const built = builtRef.current

    for (const anim of animations) {
      if (built.has(anim.id)) continue
      const target = objectRefs.get(anim.targetId)
      if (!target) continue // target not mounted yet — a later run will pick it up

      const tl = buildTimeline(anim, target, degreesRotation)
      if (!tl) continue

      const el = containerRef.current
      const emit = (state: AnimationLifecycleEvent['state']) =>
        el?.dispatchEvent(
          new CustomEvent('icube:animation', { bubbles: true, detail: { id: anim.id, state } }),
        )
      tl.eventCallback('onStart', () => emit('start'))
      tl.eventCallback('onComplete', () => emit('complete'))
      tl.eventCallback('onRepeat', () => emit('repeat'))
      tl.eventCallback('onReverseComplete', () => emit('reverseComplete'))

      timelines.set(anim.id, tl)
      built.add(anim.id)

      switch (anim.trigger) {
        case 'load':
          tl.play()
          break

        case 'manual':
          // built paused — driven exclusively via icube:cmd:animate / vanilla API
          break

        case 'scroll': {
          const scroller = anim.scrollContainer
            ? document.querySelector(anim.scrollContainer)
            : undefined

          // Map scrollRange [0,1] progress to pixel offsets on document.body.
          // "Npx top" means: fire when the body's Npx mark reaches the viewport top
          // = when scrollY === N. This gives exact progress-based ranges.
          const [startP, endP] = anim.scrollRange ?? [0, 1]
          const maxScroll = Math.max(
            document.body.scrollHeight - window.innerHeight,
            1,
          )

          const start = startP <= 0
            ? 'top top'
            : `${Math.round(startP * maxScroll)}px top`
          const end = endP >= 1
            ? 'bottom bottom'
            : `${Math.round(endP * maxScroll)}px top`

          const st = ScrollTrigger.create({
            trigger: document.body,
            scroller: scroller ?? undefined,
            start,
            end,
            scrub: 1,
            animation: tl,
          })
          scrollTriggersRef.current.push(st)
          break
        }

        case 'click': {
          const el = anim.triggerElementId
            ? document.getElementById(anim.triggerElementId)
            : containerRef.current

          const handler = () => replay(tl)
          el?.addEventListener('click', handler)
          timelines.set(`${anim.id}:cleanup`, { kill: () => el?.removeEventListener('click', handler) } as unknown as gsap.core.Timeline)
          break
        }

        case 'hover': {
          const el = anim.triggerElementId
            ? document.getElementById(anim.triggerElementId)
            : containerRef.current

          const onIn = () => tl.play()
          const onOut = () => tl.reverse()
          el?.addEventListener('pointerover', onIn)
          el?.addEventListener('pointerout', onOut)
          timelines.set(`${anim.id}:cleanup`, {
            kill: () => {
              el?.removeEventListener('pointerover', onIn)
              el?.removeEventListener('pointerout', onOut)
            },
          } as unknown as gsap.core.Timeline)
          break
        }
      }
    }
  }, [animations, objectRefs, degreesRotation, containerRef, scene])

  // Teardown keyed only on the config that invalidates timelines (not objectRefs) — so
  // incremental builds above don't trigger a full rebuild, but a config change does.
  useEffect(() => {
    const timelines = timelinesRef.current
    const built = builtRef.current
    const scrollTriggers = scrollTriggersRef.current
    return () => {
      timelines.forEach((tl) => tl.kill())
      timelines.clear()
      built.clear()
      scrollTriggers.forEach((st) => st.kill())
      scrollTriggersRef.current = []
    }
  }, [animations, degreesRotation])

  // Listen for icube:internal:animate commands — forwarded from SceneConfigurator (the
  // icube:cmd:animate event / vanilla API) AND dispatched directly by SceneObject for a
  // `playAnimation` interaction action. One event, one handler, regardless of the source.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handler = (e: Event) => {
      const { id, action, progress } = (e as CustomEvent<{ id: string; action: string; progress?: number }>).detail
      const tl = timelinesRef.current.get(id)
      if (!tl) return
      switch (action) {
        case 'play':    replay(tl); break
        case 'pause':   tl.pause(); break
        case 'stop':    tl.pause(0); break
        case 'reverse': tl.reverse(); break
        case 'scrub':   if (progress !== undefined) tl.progress(progress); break
      }
    }

    el.addEventListener('icube:internal:animate', handler)
    return () => el.removeEventListener('icube:internal:animate', handler)
  }, [containerRef])

  return null
}
