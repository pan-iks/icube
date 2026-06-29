import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Object3D } from 'three'
import { useSceneStore } from '../store/scene.store'
import type { AnimationConfig, AnimationKeyframe } from '../types/config'
import { toScale } from '../utils/math'

gsap.registerPlugin(ScrollTrigger)

const DEG2RAD = Math.PI / 180

interface AnimationControllerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
}

function buildTimeline(
  anim: AnimationConfig,
  target: Object3D,
  degreesRotation: boolean,
): gsap.core.Timeline | null {
  const tl = gsap.timeline({ paused: true, repeat: anim.repeat, yoyo: anim.yoyo })

  const sorted = [...anim.keyframes].sort((a, b) => a.at - b.at)

  for (let i = 0; i < sorted.length; i++) {
    const kf = sorted[i] as AnimationKeyframe
    const position = i === 0 ? 0 : (sorted[i - 1]?.at ?? 0)
    const duration = ((kf.at - position) * (anim.duration ?? 1))

    const vars: gsap.TweenVars = {
      duration,
      ease: anim.ease ?? 'none',
      delay: i === 0 ? (anim.delay ?? 0) : 0,
    }

    if (kf.position) {
      vars['x'] = kf.position[0]
      vars['y'] = kf.position[1]
      vars['z'] = kf.position[2]
    }

    if (kf.rotation) {
      const f = degreesRotation ? DEG2RAD : 1
      vars['rotation.x'] = kf.rotation[0] * f
      vars['rotation.y'] = kf.rotation[1] * f
      vars['rotation.z'] = kf.rotation[2] * f
    }

    if (kf.scale !== undefined) {
      const s = toScale(kf.scale)
      vars['scale.x'] = s[0]
      vars['scale.y'] = s[1]
      vars['scale.z'] = s[2]
    }

    // Build a tween object pointing to the right sub-properties
    const positionTweens: gsap.TweenVars = {}
    const rotationTweens: gsap.TweenVars = {}
    const scaleTweens: gsap.TweenVars = {}

    if (kf.position) {
      positionTweens.x = kf.position[0]
      positionTweens.y = kf.position[1]
      positionTweens.z = kf.position[2]
    }
    if (kf.rotation) {
      const f = degreesRotation ? DEG2RAD : 1
      rotationTweens.x = kf.rotation[0] * f
      rotationTweens.y = kf.rotation[1] * f
      rotationTweens.z = kf.rotation[2] * f
    }
    if (kf.scale !== undefined) {
      const s = toScale(kf.scale)
      scaleTweens.x = s[0]
      scaleTweens.y = s[1]
      scaleTweens.z = s[2]
    }

    const pos = i === 0 ? 0 : undefined

    if (Object.keys(positionTweens).length > 0) {
      tl.to(target.position, { ...positionTweens, duration, ease: anim.ease ?? 'none' }, pos)
    }
    if (Object.keys(rotationTweens).length > 0) {
      tl.to(target.rotation, { ...rotationTweens, duration, ease: anim.ease ?? 'none' }, pos)
    }
    if (Object.keys(scaleTweens).length > 0) {
      tl.to(target.scale, { ...scaleTweens, duration, ease: anim.ease ?? 'none' }, pos)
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

  useEffect(() => {
    if (!animations?.length) return

    const timelines = timelinesRef.current

    for (const anim of animations) {
      const target = objectRefs.get(anim.targetId)
      if (!target) continue

      const tl = buildTimeline(anim, target, degreesRotation)
      if (!tl) continue

      timelines.set(anim.id, tl)

      switch (anim.trigger) {
        case 'load':
          tl.play()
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

          ScrollTrigger.create({
            trigger: document.body,
            scroller: scroller ?? undefined,
            start,
            end,
            scrub: 1,
            animation: tl,
          })
          break
        }

        case 'click': {
          const el = anim.triggerElementId
            ? document.getElementById(anim.triggerElementId)
            : containerRef.current

          const handler = () => tl.play()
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

    return () => {
      timelines.forEach((tl) => tl.kill())
      timelines.clear()
      ScrollTrigger.getAll().forEach((st) => st.kill())
    }
  }, [animations, objectRefs, degreesRotation, containerRef, scene])

  // Listen for icube:internal:animate commands forwarded from SceneConfigurator
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handler = (e: Event) => {
      const { id, action } = (e as CustomEvent<{ id: string; action: string }>).detail
      const tl = timelinesRef.current.get(id)
      if (!tl) return
      switch (action) {
        case 'play':    tl.play(); break
        case 'pause':   tl.pause(); break
        case 'stop':    tl.pause(0); break
        case 'reverse': tl.reverse(); break
      }
    }

    el.addEventListener('icube:internal:animate', handler)
    return () => el.removeEventListener('icube:internal:animate', handler)
  }, [containerRef])

  return null
}
