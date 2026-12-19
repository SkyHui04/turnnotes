import { useState } from 'react'
import { Download } from 'lucide-react'
import IconButton from '@/shared/ui/IconButton'
import type { ExportFormat, ExportOptions } from '../api/exportTranscript'

const formats: Record<ExportFormat, string> = {
  json: 'JSON', txt: 'TXT', md: 'Markdown', srt: 'SRT', ttml: 'TTML1', csv: 'CSV', tex: 'LaTeX',
}

export default function TranscriptExport({ busy, onExport }: {
  busy: boolean
  onExport: (format: ExportFormat, options: ExportOptions) => void
}) {
  const [format, setFormat] = useState<ExportFormat>('json')
  const [open, setOpen] = useState(false)
  const [includeTimestamps, setIncludeTimestamps] = useState(false)
  const [includeSpeakerLabels, setIncludeSpeakerLabels] = useState(true)
  const timed = format === 'srt' || format === 'ttml'

  return (
    <div>
      <IconButton label="Export transcript" disabled={busy} expanded={open} onClick={() => setOpen(!open)}>
        <Download size={18} aria-hidden="true" />
      </IconButton>
      {open && <form className="absolute top-full right-0 z-30 mt-2 w-60 space-y-3 rounded-lg border border-slate-200 bg-white p-3 shadow-md"
        onSubmit={(event) => {
          event.preventDefault()
          onExport(format, { include_timestamps: includeTimestamps, include_speaker_labels: includeSpeakerLabels })
        }}>
        <fieldset className="space-y-3" disabled={busy}>
          <label className="grid gap-1">Export format
            <select value={format} onChange={(event) => setFormat(event.target.value as ExportFormat)}>
              {Object.entries(formats).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {(format === 'txt' || format === 'md') && <label className="flex items-center gap-2">
            <input type="checkbox" checked={includeTimestamps} onChange={(event) => setIncludeTimestamps(event.target.checked)} />
            Include timestamps
          </label>}
          {timed && <>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={includeSpeakerLabels} onChange={(event) => setIncludeSpeakerLabels(event.target.checked)} />
              Include inline speaker labels
            </label>
            <p>Text needs an anchor before and after each timed interval.</p>
          </>}
          <button type="submit" className="primary">Download transcript</button>
        </fieldset>
      </form>}
    </div>
  )
}
