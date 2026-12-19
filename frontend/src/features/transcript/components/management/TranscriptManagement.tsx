import type { EditTranscript } from '../../model/transcript'
import NoteColumnSettings from './NoteColumnSettings'
import SpeakerSettings from './SpeakerSettings'

type Props = {
  transcript: EditTranscript
  columns: string[]
  locked: boolean
  onChange: (transcript: EditTranscript) => void
  onColumnsChange: (columns: string[]) => void
}

export default function TranscriptManagement({ transcript, columns, locked, onChange, onColumnsChange }: Props) {
  return (
    <fieldset className="transcript-management" disabled={locked} aria-label="Transcript settings">
      <SpeakerSettings transcript={transcript} onChange={onChange} />
      <NoteColumnSettings rows={transcript.rows} columns={columns} onChange={onColumnsChange} />
    </fieldset>
  )
}
