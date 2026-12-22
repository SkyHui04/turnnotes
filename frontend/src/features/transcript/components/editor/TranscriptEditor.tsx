import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { anchorTimestampAtInsertion, getAnchorLayout, stepAnchor } from '../../model/anchors'
import { combineTranscriptLines, makeLine, splitTranscriptLine } from '../../model/rowEdits'
import { moveTimelineLine } from '../../model/timeline'
import type { AnchorRow, EditRow, EditTranscript, LineRow } from '../../model/transcript'
import JtsSymbols from './formatting/JtsSymbols'
import SegmentFormatPanel from './formatting/SegmentFormatPanel'
import { useTranscriptFieldEraser } from './formatting/useTranscriptFieldEraser'
import { useTranscriptTextEditing } from './formatting/useTranscriptTextEditing'
import TranscriptTable from './table/TranscriptTable'
import TranscriptToolbar from './toolbar/TranscriptToolbar'
import type { TranscriptView } from './toolbar/TranscriptViewToggle'
import TranscriptEditorHeader from './TranscriptEditorHeader'
import { handleCopyTable } from './util/handleCopyTable'

type Props = {
  transcript: EditTranscript
  columns: string[]
  onChange: (transcript: EditTranscript) => void
  onSeek?: (timestamp: number) => void
  duration?: number
  locked: boolean
  followTime?: number
  followSeekCount: number
  view: TranscriptView
  onViewChange: (view: TranscriptView) => void
}

export default function TranscriptEditor({ transcript, columns, onChange, onSeek, duration, locked, followTime, followSeekCount, view, onViewChange }: Props) {
  const { rows } = transcript
  const timeline = view === 'timeline'
  const [selectedId, setSelectedId] = useState<string>()
  const [feedback, setFeedback] = useState('')
  const [symbolsOpen, setSymbolsOpen] = useState(false)
  const [formatOpen, setFormatOpen] = useState(false)
  const active = rows.find((row) => row.id === selectedId)
  const activeLine = active?.segment_type === 'line' ? active : undefined
  const insertionIndex = active ? rows.indexOf(active) + 1 : rows.length
  const nextLine = activeLine && rows.slice(insertionIndex).find((row) => row.segment_type === 'line')
  const { anchors, bounds, hasConflicts } = useMemo(() => getAnchorLayout(rows, duration), [rows, duration])
  const textEditing = useTranscriptTextEditing({ rows, selectedId, locked, updateRow, onSplit: splitLine, onFeedback: setFeedback })
  const fieldEraser = useTranscriptFieldEraser(activeLine, locked, updateRow)
  const tableRef = useRef<HTMLTableElement>(null)

  function clearSelectionOnEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing || !selectedId) return
    event.preventDefault()
    event.currentTarget.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(selectedId)}"]`)?.focus({ preventScroll: true })
    setSelectedId(undefined)
  }

  function changeView(next: TranscriptView) {
    if (next === view) return
    if (next === 'compact' && active?.segment_type === 'anchor') setSelectedId(undefined)
    setFeedback('')
    onViewChange(next)
  }

  function setRows(next: EditRow[]) {
    if (locked) return
    setFeedback('')
    onChange({ ...transcript, rows: next })
  }

  function updateRow(next: EditRow) {
    setRows(rows.map((row) => row.id === next.id ? next : row))
  }

  function insertAfter(row: EditRow) {
    setRows([...rows.slice(0, insertionIndex), row, ...rows.slice(insertionIndex)])
    setSelectedId(row.id)
  }

  function splitLine(row: LineRow, position: number) {
    const split = splitTranscriptLine(rows, row, position)
    setRows(split.rows)
    setSelectedId(split.secondId)
    return split.secondId
  }

  function insertAnchor() {
    const timestamp = anchorTimestampAtInsertion(anchors, insertionIndex, duration)
    if (timestamp === undefined) {
      setFeedback('There is no room for another anchor here. Adjust a neighboring anchor or choose another row.')
      return
    }
    insertAfter({ id: crypto.randomUUID(), segment_type: 'anchor', timestamp })
  }

  function stepTimestamp(row: AnchorRow, delta: number) {
    const limits = bounds.get(row.id)
    if (locked || !limits) return
    const timestamp = stepAnchor(row.timestamp, delta, limits)
    if (timestamp !== undefined) updateRow({ ...row, timestamp })
  }

  function moveLine(id: string, targetId: string, after: boolean) {
    if (!timeline || locked) return
    const next = moveTimelineLine(rows, id, targetId, after)
    if (!next) return
    if (next !== rows) setRows(next)
    setSelectedId(id)
  }

  function combine() {
    if (!activeLine || !nextLine) return
    if ((activeLine.text_format ?? 'plain') !== (nextLine.text_format ?? 'plain')) {
      setFeedback('Set both segments to the same text format before combining them.')
      return
    }
    if (activeLine.speaker_id !== nextLine.speaker_id && !confirm('Combine these lines under the first line’s speaker?')) return
    setRows(combineTranscriptLines(rows, activeLine, nextLine))
  }

  function deleteSelected() {
    if (active && confirm(`Delete this ${active.segment_type === 'line' ? 'line' : 'anchor'}?`)) {
      setRows(rows.filter((row) => row !== active))
      setSelectedId(undefined)
    }
  }

  async function copyTable() {
    const table = tableRef.current
    if (!table) return
    setFeedback('')
    try {
      await handleCopyTable(table)
    } catch {
      setFeedback('Could not copy the table. Check whether your browser allows clipboard access.')
    }
  }

  return (
    <section className="panel min-w-0" aria-labelledby="editor-title" onKeyDown={clearSelectionOnEscape}
      onFocus={fieldEraser.onFocus} onBlur={fieldEraser.onBlur}>
      <TranscriptEditorHeader lineCount={rows.length - anchors.length} locked={locked} view={view} onViewChange={changeView} />

      <TranscriptToolbar locked={locked} hasSelection={!!active} hasLineSelection={!!activeLine} canCombine={!!nextLine}
        onInsertLine={() => insertAfter(makeLine(activeLine?.speaker_id))}
        onInsertAnchor={timeline ? insertAnchor : undefined} onSplit={() => {
          if (activeLine) textEditing.splitSelection(activeLine)
        }} onCombine={combine} onDelete={deleteSelected} canErase={fieldEraser.canErase} onErase={fieldEraser.erase}
        symbolsOpen={symbolsOpen} formatOpen={formatOpen && !!activeLine}
        onToggleSymbols={() => setSymbolsOpen((open) => !open)}
        onToggleFormat={() => setFormatOpen((open) => !open)}
        canCopy={(timeline ? rows.length : rows.length - anchors.length) > 0} onCopy={() => void copyTable()} />

      {symbolsOpen && <JtsSymbols disabled={locked || !activeLine} onInsert={(symbol) => {
        if (activeLine) textEditing.insertSymbol(activeLine, symbol)
      }} />}
      {formatOpen && activeLine && <SegmentFormatPanel key={activeLine.id} row={activeLine}
        rowNumber={insertionIndex} locked={locked} registerInput={textEditing.registerFormatInput}
        onChange={(line) => updateRow({ ...activeLine, line })} onToggleMarkdown={() => void textEditing.toggleMarkdown(activeLine)}
        onWrap={(open, close) => textEditing.wrapSelection(activeLine, open, close)} />}

      {timeline && hasConflicts && <p className="message warning">Some anchors are out of order or outside the recording. Correct the marked timestamps without moving the others.</p>}
      {feedback && <p className="message error" role="alert">{feedback}</p>}

      <TranscriptTable transcript={transcript} columns={columns} bounds={bounds} locked={locked} timeline={timeline} followTime={followTime}
        followSeekCount={followSeekCount}
        selectedId={selectedId} tableRef={tableRef} onSelect={setSelectedId} onChangeLine={updateRow} onSplit={(row, position) => void textEditing.split(row, position)} onMove={moveLine}
        onStepAnchor={stepTimestamp} onSeek={onSeek} registerSpeech={textEditing.registerSpeechInput} />
    </section>
  )
}
