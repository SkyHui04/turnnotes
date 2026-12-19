import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import ResizeHandle from '../shared/ui/ResizeHandle'

const defaultWidth = 360
const minimumWidth = 180

export default function EditorLayout({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const pane = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(defaultWidth)
  const [maxWidth, setMaxWidth] = useState(defaultWidth)

  useEffect(() => {
    const element = pane.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setMaxWidth(Math.max(minimumWidth, Math.floor(entry.contentRect.width * 0.6)))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const displayWidth = Math.min(width, maxWidth)
  return (
    <div ref={pane} className="editor-split"
      style={{ '--media-width': `${displayWidth}px` } as CSSProperties}>
      {sidebar}
      <ResizeHandle axis="x" label="Resize media and transcript panes" value={displayWidth}
        min={minimumWidth} max={maxWidth} onChange={setWidth} onReset={() => setWidth(defaultWidth)} />
      {children}
    </div>
  )
}
