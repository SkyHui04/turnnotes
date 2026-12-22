import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { AnchorLimits } from '../../../model/anchors'
import { playbackRows, visibleTranscriptRows } from '../../../model/timeline'
import type { AnchorRow, EditTranscript, LineRow } from '../../../model/transcript'
import AnchorCell from './rows/anchor/AnchorCell'
import ContentCells from './rows/content/ContentCells'
import TranscriptRow from './rows/TranscriptRow'

type DropPosition = { targetId: string; after: boolean }

type Props = {
  transcript: EditTranscript
  columns: string[]
  bounds: ReadonlyMap<string, AnchorLimits>
  locked: boolean
  timeline: boolean
  followTime?: number
  followSeekCount: number
  selectedId?: string
  tableRef: RefObject<HTMLTableElement | null>
  onSelect: (id: string) => void
  onChangeLine: (row: LineRow) => void
  onSplit: (row: LineRow, position: number) => void
  onMove: (id: string, targetId: string, after: boolean) => void
  onStepAnchor: (row: AnchorRow, delta: number) => void
  onSeek?: (timestamp: number) => void
  registerSpeech: (id: string, element: HTMLTextAreaElement | null) => void
}

export default function TranscriptTable({ transcript: { rows, speakers }, columns, bounds, locked, timeline, followTime, followSeekCount,
  selectedId, tableRef, onSelect, onChangeLine, onSplit, onMove, onStepAnchor, onSeek, registerSpeech }: Props) {
  const [draggedId, setDraggedId] = useState<string>()
  const [dropPosition, setDropPosition] = useState<DropPosition>()
  const tableViewport = useRef<HTMLDivElement>(null)
  const lastFollowSeekCount = useRef(followSeekCount)
  const visibleRows = useMemo(() => visibleTranscriptRows(rows, timeline), [rows, timeline])
  const { highlightedId, scrollId } = playbackRows(rows, followTime, timeline)

  useEffect(() => {
    const seekCompleted = lastFollowSeekCount.current !== followSeekCount
    lastFollowSeekCount.current = followSeekCount
    const viewport = tableViewport.current
    if (!viewport || !scrollId || (!seekCompleted && !locked && viewport.contains(document.activeElement))) return
    const row = viewport.querySelector(`[data-row-id="${scrollId}"]`)
    if (!row) return
    const bounds = viewport.getBoundingClientRect()
    const headerHeight = viewport.querySelector('thead')?.getBoundingClientRect().height ?? 0
    const rowBounds = row.getBoundingClientRect()
    if (!highlightedId || rowBounds.top < bounds.top + headerHeight || rowBounds.bottom > bounds.bottom) {
      viewport.scrollTop += rowBounds.top - bounds.top - headerHeight
    }
  }, [scrollId, highlightedId, locked, followSeekCount])

  function clearDrag() {
    setDraggedId(undefined)
    setDropPosition(undefined)
  }

  if (rows.length === 0) return <p className="empty">No transcript yet. Insert a line or apply a generated draft.</p>
  if (visibleRows.length === 0) return <p className="empty">No dialogue yet. Switch to Timeline to see the timestamp anchors.</p>

  return (
    <div ref={tableViewport} className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200">
      <table ref={tableRef} className="transcript-table w-full text-left select-text" data-dragging={(timeline && !!draggedId) || undefined}>
        <thead><tr>
          {timeline && <th scope="col" className="row-handles"><span className="sr-only">Row controls</span></th>}
          <th scope="col" className="speaker-column">Speaker</th><th scope="col">Segment content</th>
          {columns.map((name) => <th scope="col" key={name}>{name}</th>)}
        </tr></thead>
        <tbody onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDropPosition(undefined)
        }}>{visibleRows.map(({ row, index, previousTimestamp }) => {
          const selected = row.id === selectedId
          const drop = timeline && row.id === dropPosition?.targetId ? dropPosition : undefined
          const classes = [row.segment_type === 'line' && 'content-row', selected && 'selected-row',
            row.id === highlightedId && 'playing-line', timeline && draggedId === row.id && 'dragged-row',
            drop && (drop.after ? 'drop-after' : 'drop-before')].filter(Boolean).join(' ')
          return (
            <TranscriptRow key={row.id} id={row.id} className={classes} selected={selected} locked={locked} onSelect={onSelect}
              onDragOver={(event) => {
                if (!timeline || locked || !draggedId || draggedId === row.id) { setDropPosition(undefined); return }
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                const rect = event.currentTarget.getBoundingClientRect()
                const after = event.clientY > rect.top + rect.height / 2
                if (dropPosition?.targetId !== row.id || dropPosition.after !== after) setDropPosition({ targetId: row.id, after })
              }} onDrop={(event) => {
                if (!timeline || !draggedId || locked) return
                event.preventDefault()
                const rect = event.currentTarget.getBoundingClientRect()
                onMove(draggedId, row.id, event.clientY > rect.top + rect.height / 2)
                clearDrag()
              }}>
              {row.segment_type === 'anchor' ? (
                <AnchorCell timestamp={row.timestamp} rowNumber={index + 1} colSpan={3 + columns.length}
                  limits={bounds.get(row.id)} locked={locked} selected={selected}
                  onStep={(delta) => onStepAnchor(row, delta)} onSeek={onSeek} />
              ) : (
                <ContentCells row={row} index={index} speakers={speakers} columns={columns} locked={locked}
                  selected={selected} timeline={timeline}
                  onJump={!timeline && onSeek && previousTimestamp !== undefined ? () => onSeek(previousTimestamp) : undefined}
                  onChange={onChangeLine} onSplit={(position) => onSplit(row, position)}
                  registerSpeech={(element) => registerSpeech(row.id, element)}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', row.id)
                    setDraggedId(row.id)
                  }} onDragEnd={clearDrag}
                  onMove={(direction) => {
                    const neighbor = rows[index + direction]
                    if (neighbor) onMove(row.id, neighbor.id, direction > 0)
                  }} />
              )}
            </TranscriptRow>
          )
        })}</tbody>
      </table>
    </div>
  )
}
