import type { EditTranscript } from '../../model/transcript'

type Props = { transcript: EditTranscript; onChange: (transcript: EditTranscript) => void }

export default function SpeakerSettings({ transcript, onChange }: Props) {
  const { rows, speakers } = transcript

  function removeSpeaker(id: string) {
    if (!confirm(`Remove ${speakers[id].name}? Their lines will become unassigned.`)) return
    onChange({
      speakers: Object.fromEntries(Object.entries(speakers).filter(([key]) => key !== id)),
      rows: rows.map((row) => row.segment_type === 'line' && row.speaker_id === id ? { ...row, speaker_id: '' } : row),
    })
  }

  return (
    <details>
      <summary>Manage speakers ({Object.keys(speakers).length})</summary>
      <div className="mt-3 space-y-2">
        {Object.entries(speakers).map(([id, speaker]) => (
          <div key={id} className="flex flex-wrap items-end gap-2">
            <label className="grid flex-1 gap-1">Speaker name <span className="sr-only">({id})</span>
              <input value={speaker.name} onChange={(event) => onChange({
                ...transcript, speakers: { ...speakers, [id]: { ...speaker, name: event.target.value } },
              })} />
            </label>
            <button type="button" className="danger-action" onClick={() => removeSpeaker(id)}>Remove speaker</button>
          </div>
        ))}
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const name = String(new FormData(form).get('speaker') ?? '').trim()
          if (!name) return
          const id = crypto.randomUUID()
          onChange({ ...transcript, speakers: { ...speakers, [id]: { speaker_id: id, name, avg_relative_word_duration: 1 } } })
          form.reset()
        }}>
          <label className="grid flex-1 gap-1">New speaker name<input name="speaker" required /></label>
          <button type="submit">Add speaker</button>
        </form>
      </div>
    </details>
  )
}
