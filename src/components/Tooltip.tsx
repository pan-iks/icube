import { useEffect } from 'react'
import { Html } from '@react-three/drei'
import type { TooltipConfig } from '../types/config'
import { useSceneStore } from '../store/scene.store'

const DEFAULT_STYLE: React.CSSProperties = {
  background: 'rgba(10, 10, 22, 0.88)',
  color: '#f1f5f9',
  padding: '6px 12px',
  borderRadius: '6px',
  fontSize: '13px',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  lineHeight: '1.5',
  whiteSpace: 'nowrap',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  border: '1px solid rgba(255,255,255,0.1)',
  boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
  cursor: 'text',
}

interface TooltipProps {
  config: TooltipConfig
  objectId: string
}

export function Tooltip({ config, objectId }: TooltipProps) {
  const setLockedTooltipId = useSceneStore((s) => s.setLockedTooltipId)
  const [px, py, pz] = config.position ?? [0, 1.5, 0]

  // Unlock when tooltip unmounts (e.g. object deselected while mouse still inside)
  useEffect(() => {
    return () => setLockedTooltipId(null)
  }, [setLockedTooltipId])

  return (
    <Html
      position={[px, py, pz]}
      center
      zIndexRange={[100, 200]}
    >
      <div
        className={config.className}
        style={config.className ? undefined : DEFAULT_STYLE}
        onMouseEnter={() => setLockedTooltipId(objectId)}
        onMouseLeave={() => setLockedTooltipId(null)}
        // Plain text by default (React escapes it); opt into raw HTML only for trusted config.
        {...(config.allowHtml
          ? { dangerouslySetInnerHTML: { __html: config.content } }
          : { children: config.content })}
      />
    </Html>
  )
}
