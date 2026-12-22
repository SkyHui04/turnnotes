import { useState } from 'react'
import SegmentText from '../../segment-text/SegmentText'
import type { LineRow } from '../../../model/transcript'
import { wrapSegmentSelection } from './wrapSegmentSelection'

type Props = {
  row: LineRow
  rowNumber: number
  locked: boolean
  onChange: (text: string) => void
  onToggleMarkdown: () => void
  onWrap: (open: string, close: string) => void
  registerInput: (element: HTMLTextAreaElement | null) => void
}

export default function SegmentFormatPanel({ row, rowNumber, locked, onChange, onToggleMarkdown, onWrap, registerInput }: Props) {
  const [preview, setPreview] = useState(false)
  const markdown = row.text_format === 'markdown'

  return (
    <section id="segment-format" aria-label={`Format segment ${rowNumber}`} className="space-y-2 rounded-lg border border-slate-200 p-3">
      <div className="toolbar">
        <button type="button" className="aria-pressed:bg-teal-100" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
        <button type="button" className="aria-pressed:bg-teal-100" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={markdown} disabled={locked} onChange={onToggleMarkdown} />
          Enable Markdown for this segment
        </label>
      </div>
      {preview ? (
        <div aria-label="Segment preview" className="min-h-12 whitespace-pre-wrap break-words rounded-md bg-slate-50 p-2">
          <SegmentText source={row.line} markdown={markdown} />
        </div>
      ) : <>
        {markdown && <fieldset className="toolbar" aria-label="Inline formatting" disabled={locked}>
          <button type="button" onClick={() => onWrap('*', '*')}>Italic</button>
          <button type="button" onClick={() => onWrap('<u>', '</u>')}>Underline</button>
          <button type="button" onClick={() => onWrap('**', '**')}>Bold</button>
        </fieldset>}
        <textarea aria-label="Selected segment text" ref={registerInput} rows={3} className="w-full"
          data-transcript-text-row={row.id}
          readOnly={locked} value={row.line} onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => wrapSegmentSelection(event.currentTarget, event.key, onChange, event)} />
      </>}
    </section>
  )
}
