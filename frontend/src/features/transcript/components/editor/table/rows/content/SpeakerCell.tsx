import type { ReactNode } from 'react'
import type { EditTranscript } from '@/features/transcript/model/transcript'
import JumpToTimestamp from '../JumpToTimestamp'

type Props = {
  speakerId: string
  speakers: EditTranscript['speakers']
  rowNumber: number
  selected: boolean
  locked: boolean
  onChange: (speakerId: string) => void
  onJump?: () => void
  children?: ReactNode
}

export default function SpeakerCell({ speakerId, speakers, rowNumber, selected, locked, onChange, onJump, children }: Props) {
  const speaker = speakerId && Object.hasOwn(speakers, speakerId) ? speakers[speakerId] : undefined
  const speakerName = speaker?.name.trim() || speakerId

  return (
    <td className="speaker-column">
      <div className="flex items-center gap-2">
        {onJump && <div className="line-jump"><JumpToTimestamp onJump={onJump} /></div>}
        {selected ? <select aria-label={`Speaker for row ${rowNumber}`} value={speakerId} disabled={locked}
          onChange={(event) => onChange(event.target.value)}>
          <option value="" aria-label="No speaker" />
          {speakerId && !speaker && <option value={speakerId}>Unrecognized speaker</option>}
          {Object.entries(speakers).map(([id, entry]) => (
            <option key={id} value={id}>{entry.name || 'Unnamed speaker'}</option>
          ))}
        </select> : speakerName && <span className="block max-w-48 truncate py-1 text-sm font-medium" title={speakerName}><b>{speakerName}</b>:</span>}
      </div>
      {children}
    </td>
  )
}
