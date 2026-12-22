import { Combine, Copy, Eraser, Keyboard, ListPlus, Scissors, Timer, Trash2, Type } from 'lucide-react'
import IconButton from '@/shared/ui/IconButton'

type Props = {
  locked: boolean
  hasSelection: boolean
  hasLineSelection: boolean
  canCombine: boolean
  onInsertLine: () => void
  onInsertAnchor?: () => void
  onSplit: () => void
  onCombine: () => void
  onDelete: () => void
  canErase: boolean
  onErase: () => void
  symbolsOpen: boolean
  formatOpen: boolean
  onToggleSymbols: () => void
  onToggleFormat: () => void
  canCopy: boolean
  onCopy: () => void
}

export default function TranscriptToolbar({ locked, hasSelection, hasLineSelection, canCombine, onInsertLine,
  onInsertAnchor, onSplit, onCombine, onDelete, canErase, onErase, symbolsOpen, formatOpen,
  onToggleSymbols, onToggleFormat, canCopy, onCopy }: Props) {
  return (
    <fieldset className="toolbar row-actions" aria-label="Transcript row actions" disabled={locked}>
      <IconButton label="Insert line" onClick={onInsertLine}><ListPlus size={18} aria-hidden="true" /></IconButton>
      {onInsertAnchor && <IconButton label="Insert anchor" onClick={onInsertAnchor}><Timer size={18} aria-hidden="true" /></IconButton>}
      <IconButton label="Split at cursor" disabled={!hasLineSelection} onClick={onSplit}><Scissors size={18} aria-hidden="true" /></IconButton>
      <IconButton label="Combine with next line" disabled={!canCombine} onClick={onCombine}>
        <Combine size={18} aria-hidden="true" />
      </IconButton>
      <IconButton label="Delete selected row" danger disabled={!hasSelection} onClick={onDelete}>
        <Trash2 size={18} aria-hidden="true" />
      </IconButton>
      <IconButton label="Clear active text field" danger className="erase-text-field" disabled={!canErase} onClick={onErase}
        onMouseDown={(event) => event.preventDefault()}>
        <Eraser size={18} aria-hidden="true" />
      </IconButton>
      <IconButton label="JTS symbols" expanded={symbolsOpen} onClick={onToggleSymbols}>
        <Keyboard size={18} aria-hidden="true" />
      </IconButton>
      <IconButton label="Format segment" expanded={formatOpen} disabled={!hasLineSelection} onClick={onToggleFormat}>
        <Type size={18} aria-hidden="true" />
      </IconButton>
      <IconButton label="Copy table" disabled={!canCopy} onClick={onCopy}>
        <Copy size={18} aria-hidden="true" />
      </IconButton>
    </fieldset>
  )
}
