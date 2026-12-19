import { GripVertical } from 'lucide-react'
import type { DragEvent } from 'react'

type Props = {
  rowNumber: number
  locked: boolean
  onDragStart: (event: DragEvent) => void
  onDragEnd: () => void
  onMove: (direction: -1 | 1) => void
}

export default function RowGrabber({ rowNumber, locked, onDragStart, onDragEnd, onMove }: Props) {
  return (
    <button type="button" className="row-grabber" draggable={!locked} disabled={locked}
      aria-label={`Move content row ${rowNumber}; use Up and Down arrows`} title="Drag to move, or use Up and Down"
      onDragStart={onDragStart} onDragEnd={onDragEnd}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
        event.preventDefault()
        onMove(event.key === 'ArrowUp' ? -1 : 1)
      }}><GripVertical size={18} aria-hidden="true" /></button>
  )
}
