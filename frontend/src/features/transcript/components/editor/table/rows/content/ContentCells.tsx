import { useRef, useState, type DragEvent } from 'react'
import ResizeHandle from '@/shared/ui/ResizeHandle'
import SegmentText from '@/features/transcript/components/segment-text/SegmentText'
import type { LineRow, EditTranscript } from '@/features/transcript/model/transcript'
import { wrapSegmentSelection } from '../../../formatting/wrapSegmentSelection'
import RowGrabber from './RowGrabber'
import SpeakerCell from './SpeakerCell'
import TranscriptTextCell from './TranscriptTextCell'

const minHeight = 32
const maxHeight = 400

type Props = {
  row: LineRow
  index: number
  speakers: EditTranscript['speakers']
  columns: string[]
  locked: boolean
  selected: boolean
  timeline: boolean
  onJump?: () => void
  onChange: (row: LineRow) => void
  onSplit: (position: number) => void
  registerSpeech: (element: HTMLTextAreaElement | null) => void
  onDragStart: (event: DragEvent) => void
  onDragEnd: () => void
  onMove: (direction: -1 | 1) => void
}

export default function ContentCells({ row, index, speakers, columns, locked, selected, timeline, onJump, onChange, onSplit,
  registerSpeech, onDragStart, onDragEnd, onMove }: Props) {
  const speech = useRef<HTMLTextAreaElement | null>(null)
  const [manualHeight, setManualHeight] = useState<number>()
  const rowNumber = index + 1
  const changeText = (line: string) => onChange({ ...row, line })

  return (
    <>
      {timeline && <td className="row-handles">
        <RowGrabber rowNumber={rowNumber} locked={locked} onDragStart={onDragStart} onDragEnd={onDragEnd} onMove={onMove} />
      </td>}
      <SpeakerCell speakerId={row.speaker_id} speakers={speakers} rowNumber={rowNumber} selected={selected}
        locked={locked} onChange={(speaker_id) => onChange({ ...row, speaker_id })} onJump={onJump}>
        {selected && <ResizeHandle axis="y" label={`Resize content row ${rowNumber}`} value={manualHeight ?? minHeight}
          readValue={manualHeight === undefined ? () => speech.current?.offsetHeight ?? minHeight : undefined}
          min={minHeight} max={maxHeight} onChange={setManualHeight} onReset={() => setManualHeight(undefined)} />}
      </SpeakerCell>
      <TranscriptTextCell label={`Segment content for row ${rowNumber}`} rowId={row.id} widthClass="min-w-52" height={manualHeight}
        selected={selected} locked={locked} value={row.line} onChange={changeText}
        registerSpeech={(element) => { speech.current = element; registerSpeech(element) }}
        onKeyDown={(event) => {
          wrapSegmentSelection(event.currentTarget, event.key, changeText, event)
          if (locked || event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          onSplit(event.currentTarget.selectionStart)
        }}>
        <SegmentText source={row.line} markdown={row.text_format === 'markdown'} />
      </TranscriptTextCell>
      {columns.map((name) => {
        const note = Object.hasOwn(row.metadata, name) ? row.metadata[name] : undefined
        const text = note == null ? '' : typeof note === 'string' ? note : JSON.stringify(note)
        return <TranscriptTextCell key={name} label={`${name} for row ${rowNumber}`} rowId={row.id} noteColumn={name} widthClass="min-w-36"
          height={manualHeight} selected={selected} locked={locked} value={text}
          onChange={(value) => onChange({ ...row, metadata: { ...row.metadata, [name]: value } })} />
      })}
    </>
  )
}
