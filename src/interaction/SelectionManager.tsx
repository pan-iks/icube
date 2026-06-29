import { useEffect } from 'react'
import { useSceneStore } from '../store/scene.store'

interface SelectionManagerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
}

/**
 * Clears selection when clicking on empty space in the canvas.
 * Individual objects handle their own onPointerDown in SceneObject.tsx.
 */
export function SelectionManager({ containerRef }: SelectionManagerProps) {
  const setSelected = useSceneStore((s) => s.setSelected)
  const selectedId = useSceneStore((s) => s.selectedId)

  // Click on empty canvas space → deselect
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const handleClick = (e: MouseEvent) => {
      // If the click target is the canvas itself (not a 3D object that stopped propagation)
      if (e.target instanceof HTMLCanvasElement) {
        setSelected(null)
      }
    }

    el.addEventListener('click', handleClick)
    return () => el.removeEventListener('click', handleClick)
  }, [containerRef, setSelected])

  // Reset cursor when selection changes
  useEffect(() => {
    if (!selectedId) {
      document.body.style.cursor = 'auto'
    }
  }, [selectedId])

  return null
}
