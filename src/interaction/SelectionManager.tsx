import { useEffect } from 'react'
import { useSceneStore } from '../store/scene.store'

/**
 * Resets the document cursor when nothing is selected. Deselection on empty-space
 * clicks is handled by the Canvas `onPointerMissed` in SceneCanvas.tsx; individual
 * objects handle their own onPointerDown in SceneObject.tsx.
 */
export function SelectionManager() {
  const selectedId = useSceneStore((s) => s.selectedId)

  // Reset cursor when selection changes
  useEffect(() => {
    if (!selectedId) {
      document.body.style.cursor = 'auto'
    }
  }, [selectedId])

  return null
}
