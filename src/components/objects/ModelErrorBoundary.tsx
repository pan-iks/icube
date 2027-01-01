import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  objectId: string
  src: string
  onCatch: (objectId: string, src: string, error: Error) => void
  /** Rendered after a failure. Default: a red wireframe box */
  fallback?: ReactNode
}

interface State {
  failed: boolean
}

/**
 * Per-model error boundary. Catches errors thrown by useGLTF/useFBX (bad URLs,
 * network failures, parse errors) and keeps the rest of the scene intact.
 * Renders a wireframe placeholder so the missing model is visually obvious.
 */
export class ModelErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  override componentDidCatch(error: Error) {
    this.props.onCatch(this.props.objectId, this.props.src, error)
  }

  override render() {
    if (this.state.failed) {
      if (this.props.fallback !== undefined) return this.props.fallback
      return (
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial wireframe color="#ff4444" />
        </mesh>
      )
    }
    return this.props.children
  }
}
