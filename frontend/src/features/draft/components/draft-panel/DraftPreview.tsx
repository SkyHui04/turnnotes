import { formatTimestamp } from '@/shared/lib/timestamp'
import type { EditTranscript } from '@/features/transcript/model/transcript'

export default function DraftPreview({ draft, onApply }: { draft: EditTranscript; onApply: () => void }) {
  return (
    <div className="space-y-3 rounded-lg bg-slate-50 p-4">
      <div className="heading-row">
        <div><h3>Draft preview</h3><p>Applying this draft replaces the working transcript.</p></div>
        <button type="button" className="primary" onClick={onApply}>Use draft in editor</button>
      </div>
      <ol className="max-h-56 overflow-y-auto" aria-label="Draft segments">
        {draft.rows.map((row) => row.segment_type === 'anchor' ? (
          <li key={row.id} className="text-xs tabular-nums text-slate-500">{formatTimestamp(row.timestamp)}</li>
        ) : (
          <li key={row.id} className="whitespace-pre-wrap">
            {row.speaker_id && <strong>{Object.hasOwn(draft.speakers, row.speaker_id) ? draft.speakers[row.speaker_id].name : 'Unknown speaker'}: </strong>}
            {row.line}
          </li>
        ))}
      </ol>
      {draft.rows.length === 0 && <p>The draft contains no segments.</p>}
    </div>
  )
}
