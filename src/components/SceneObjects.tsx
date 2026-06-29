import { useSceneStore } from '../store/scene.store'
import { getRootObjectIds } from '../utils/config.normalize'
import { SceneObject } from './SceneObject'

export function SceneObjects() {
  const objectsMap = useSceneStore((s) => s.objectsMap)
  const rootIds = getRootObjectIds(objectsMap)

  return (
    <>
      {rootIds.map((id) => (
        <SceneObject key={id} id={id} />
      ))}
    </>
  )
}
