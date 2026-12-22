import { useLayoutEffect, useRef } from 'react'
import type { EditRow, LineRow } from '../../../model/transcript'
import { editSelection } from './editSelection'
import { wrapSegmentSelection } from './wrapSegmentSelection'

type Options = {
  rows: EditRow[]
  selectedId?: string
  locked: boolean
  updateRow: (row: LineRow) => void
  onSplit: (row: LineRow, position: number) => string
  onFeedback: (message: string) => void
}

export function useTranscriptTextEditing({ rows, selectedId, locked, updateRow, onSplit, onFeedback }: Options) {
  const formatInput = useRef<HTMLTextAreaElement | null>(null)
  const speechInputs = useRef(new Map<string, HTMLTextAreaElement>())
  const latest = useRef({ rows, locked, selectedId })
  useLayoutEffect(() => { latest.current = { rows, locked, selectedId } }, [rows, locked, selectedId])

  function isCurrentSelection(row: LineRow) {
    return latest.current.rows === rows && !latest.current.locked && latest.current.selectedId === row.id
  }

  async function split(row: LineRow, position: number) {
    if (locked || position <= 0 || position >= row.line.length) return
    if (row.text_format === 'markdown') {
      const { canSplitMarkdown } = await import('../../../model/transcriptMarkdown')
      if (!isCurrentSelection(row)) return
      if (!canSplitMarkdown(row.line, position)) {
        onFeedback('Split outside the formatted text so its formatting stays intact.')
        return
      }
    }
    const newId = onSplit(row, position)
    requestAnimationFrame(() => speechInputs.current.get(newId)?.focus())
  }

  async function toggleMarkdown(row: LineRow) {
    if (locked) return
    if (row.text_format !== 'markdown') {
      // Enter Markdown mode without interpreting any existing literal notation.
      updateRow({ ...row, line: row.line.replace(/[\\*_<>]/g, '\\$&'), text_format: 'markdown' })
      return
    }
    const { markdownToText } = await import('../../../model/transcriptMarkdown')
    if (!isCurrentSelection(row)) return
    const line = markdownToText(row.line)
    if (line !== row.line && !confirm('Remove Markdown formatting from this segment?')) return
    updateRow({ ...row, line, text_format: 'plain' })
  }

  function splitSelection(row: LineRow) {
    const input = formatInput.current ?? speechInputs.current.get(row.id)
    if (input) void split(row, input.selectionStart)
  }

  function insertSymbol(row: LineRow, symbol: string) {
    if (locked) return
    const input = formatInput.current ?? speechInputs.current.get(row.id)

    if (!input || input.readOnly) return

    const changeText = (line: string) => updateRow({ ...row, line })
    if (!wrapSegmentSelection(input, symbol, changeText)) {
      editSelection(input, symbol, changeText)
    }
  }

  function wrapSelection(row: LineRow, open: string, close: string) {
    const input = formatInput.current
    if (locked || !input || row.text_format !== 'markdown') return
    const selection = input.value.slice(input.selectionStart, input.selectionEnd)
    const text = selection.trim()
    if (selection && !text) return
    const leading = selection.slice(0, selection.length - selection.trimStart().length)
    const trailing = selection.slice(selection.trimEnd().length)
    const start = leading.length + open.length
    editSelection(input, `${leading}${open}${text}${close}${trailing}`,
      (line) => updateRow({ ...row, line }), start, start + text.length)
  }

  return {
    split, splitSelection, toggleMarkdown, insertSymbol, wrapSelection,
    registerFormatInput: (element: HTMLTextAreaElement | null) => { formatInput.current = element },
    registerSpeechInput: (id: string, element: HTMLTextAreaElement | null) => {
      if (element) speechInputs.current.set(id, element)
      else speechInputs.current.delete(id)
    },
  }
}
