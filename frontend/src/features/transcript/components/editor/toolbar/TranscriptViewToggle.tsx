export type TranscriptView = 'compact' | 'timeline'

export default function TranscriptViewToggle({ view, onChange }: { view: TranscriptView; onChange: (view: TranscriptView) => void }) {
  return (
    <div role="group" aria-label="Transcript view" className="flex gap-1">
      <button type="button" className="aria-pressed:bg-teal-100" aria-pressed={view === 'compact'}
        onClick={() => onChange('compact')}>Compact</button>
      <button type="button" className="aria-pressed:bg-teal-100" aria-pressed={view === 'timeline'}
        onClick={() => onChange('timeline')}>Timeline</button>
    </div>
  )
}
