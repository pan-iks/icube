import { useEffect } from 'react'
import { useProgress } from '@react-three/drei'
import { useSceneStore } from '../store/scene.store'

/**
 * Bridges Drei's useProgress (Three.js DefaultLoadingManager) into the Zustand store
 * so SceneConfigurator can dispatch icube:loading events without being inside the Canvas.
 */
export function LoadingTracker() {
  const { active, progress } = useProgress()
  const setLoadingState = useSceneStore((s) => s.setLoadingState)

  useEffect(() => {
    setLoadingState(active, progress)
  }, [active, progress, setLoadingState])

  return null
}
