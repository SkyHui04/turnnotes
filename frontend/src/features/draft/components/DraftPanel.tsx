import type { EditTranscript } from '@/features/transcript/model/transcript'
import FilePicker from '@/shared/ui/FilePicker'
import type { DraftSettings, WhisperSource } from '../model/draft'
import DraftPreview from './draft-panel/DraftPreview'
import JtsSettings from './draft-panel/JtsSettings'

type Props = {
  source?: WhisperSource
  settings: DraftSettings
  draft?: EditTranscript
  onImport: (file: File) => void
  onSettingsChange: (settings: DraftSettings) => void
  onGenerate: () => void
  onApply: () => void
}

export default function DraftPanel({ source, settings, draft, onImport, onSettingsChange, onGenerate, onApply }: Props) {
  return (
    <section className="panel" aria-labelledby="draft-title">
      <div className="heading-row">
        <div>
          <h2 id="draft-title">Create a draft</h2>
          <p>Generate a Whisper transcript under Media upload or import an existing Whisper JSON file.</p>
        </div>
        {source && <span className="tag max-w-64 truncate" title={source.name}>{source.name}</span>}
      </div>
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); onGenerate() }}>
        <div className="toolbar">
          <FilePicker label={source ? 'Choose another file' : 'Choose Whisper JSON'}
            accept=".json,application/json" fileType="a Whisper JSON file" onFile={onImport} />
          <label className="grid gap-1">Notation
            <select value={settings.notation} onChange={(event) => onSettingsChange({
              ...settings, notation: event.target.value === 'jts' ? 'jts' : 'plain',
            })}>
              <option value="plain">Simple</option><option value="jts">Jeffersonian</option>
            </select>
          </label>
          <button type="submit" className="primary" disabled={!source}>Generate draft</button>
        </div>
        {settings.notation === 'jts' && <JtsSettings config={settings.jts_config}
          onChange={(jts_config) => onSettingsChange({ ...settings, jts_config })} />}
      </form>
      {draft && <DraftPreview draft={draft} onApply={onApply} />}
    </section>
  )
}
