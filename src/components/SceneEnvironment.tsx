import { Component, useMemo, type ReactNode } from 'react'
import { Environment } from '@react-three/drei'
import { useSceneStore } from '../store/scene.store'
import { toEuler } from '../utils/math'

interface BoundaryProps {
  children: ReactNode
  /** hdriUrl or `preset:<name>` — reported in the icube:error detail */
  src: string
  onCatch: (src: string, error: Error) => void
}

/**
 * Environment loads (HDRI URL or Drei preset — the latter downloads from an external
 * CDN) can fail like model loads can. Without a boundary the error unmounts the whole
 * host app; instead we drop the environment and report via icube:error, keeping the
 * scene (and the embedding page) alive.
 */
class EnvironmentErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch(error: Error) {
    this.props.onCatch(this.props.src, error)
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}

export function SceneEnvironment() {
  const env = useSceneStore((s) => s.config.environment)
  const containerEl = useSceneStore((s) => s.containerEl)
  const degrees = useSceneStore((s) => s.config.degreesRotation ?? true)
  const rotation = env?.rotation
  const environmentRotation = useMemo(() => toEuler(rotation, degrees), [rotation, degrees])
  if (!env) return null

  const src = env.hdriUrl ?? (env.preset ? `preset:${env.preset}` : null)
  if (!src) return null

  const handleError = (failedSrc: string, error: Error) => {
    console.warn(`[icube] Failed to load environment from "${failedSrc}":`, error)
    containerEl?.dispatchEvent(
      new CustomEvent('icube:error', {
        bubbles: true,
        detail: { objectId: '__environment__', src: failedSrc, error },
      }),
    )
  }

  return (
    // key: config change after a failure re-attempts the load with a fresh boundary
    <EnvironmentErrorBoundary key={src} src={src} onCatch={handleError}>
      {env.hdriUrl ? (
        <Environment
          files={env.hdriUrl}
          background={env.background ?? false}
          backgroundBlurriness={env.blur ?? 0}
          environmentIntensity={env.intensity ?? 1}
          environmentRotation={environmentRotation}
        />
      ) : (
        <Environment
          preset={env.preset}
          background={env.background ?? false}
          backgroundBlurriness={env.blur ?? 0}
          environmentIntensity={env.intensity ?? 1}
          environmentRotation={environmentRotation}
        />
      )}
    </EnvironmentErrorBoundary>
  )
}
