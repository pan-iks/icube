import gsap from 'gsap'

/**
 * Everything a module may use from the core. Modules must import the core only from here:
 * their script-tag builds take this file from the main bundle (see vite.config.vanilla.ts),
 * because a second copy of the store context would not see the scene.
 */
export { useSceneStore } from '../store/scene.store'

/** Moves all animations to the current time, for when the browser doesn't run GSAP by itself */
export const tickAnimations = () => gsap.ticker.tick()
