import { useEffect } from 'react'
import { useProgress } from '@react-three/drei'
import { useSceneStore } from '../store/scene.store'

/**
 * Bridges Drei's useProgress (Three.js DefaultLoadingManager) into the Zustand store
 * so SceneConfigurator can dispatch icube:loading events without being inside the Canvas.
 *
 * Deliberately does NOT call the useProgress() hook: loaders start synchronously during
 * another component's render (e.g. Drei <Environment>), which updates the progress store
 * and would re-render this component mid-render — React's "Cannot update a component
 * while rendering a different component" warning. Instead we subscribe transiently and
 * defer the store write out of the render phase via requestAnimationFrame.
 */
export function LoadingTracker() {
  const setLoadingState = useSceneStore((s) => s.setLoadingState)

  useEffect(() => {
    let raf = 0
    const sync = () => {
      const { active, progress } = useProgress.getState()
      setLoadingState(active, progress)
    }
    sync()
    const unsub = useProgress.subscribe(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(sync)
    })
    return () => {
      unsub()
      cancelAnimationFrame(raf)
    }
  }, [setLoadingState])

  return null
}
