import { useState, type FocusEvent } from 'react'
import type { LineRow } from '../../../model/transcript'
import { editSelection } from './editSelection'

export function useTranscriptFieldEraser(row: LineRow | undefined, locked: boolean, updateRow: (next: LineRow) => void) {
  const [input, setInput] = useState<HTMLTextAreaElement>()
  const canErase = !!row && !locked && input?.dataset.transcriptTextRow === row.id

  function onFocus({ target }: FocusEvent<HTMLElement>) {
    if (target instanceof HTMLTextAreaElement && target.dataset.transcriptTextRow !== undefined && !target.readOnly) {
      setInput(target)
    }
  }

  function onBlur({ relatedTarget }: FocusEvent<HTMLElement>) {
    if (!(relatedTarget instanceof Element && relatedTarget.closest('.erase-text-field'))) setInput(undefined)
  }

  function erase() {
    if (!canErase || !input?.isConnected || !row || !input.value) return
    const column = input.dataset.transcriptNoteColumn
    input.focus({ preventScroll: true })
    input.select()
    editSelection(input, '', (value) => {
      updateRow(column === undefined ? { ...row, line: value } : { ...row, metadata: { ...row.metadata, [column]: value } })
    })
  }

  return { canErase, onFocus, onBlur, erase }
}
