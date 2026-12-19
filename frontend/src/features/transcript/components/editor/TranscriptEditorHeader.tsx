import TranscriptViewToggle, { type TranscriptView } from './toolbar/TranscriptViewToggle'

type Props = {
  lineCount: number
  locked: boolean
  view: TranscriptView
  onViewChange: (view: TranscriptView) => void
}

export default function TranscriptEditorHeader({ lineCount, locked, view, onViewChange }: Props) {
  const viewHint = view === 'timeline'
    ? 'Drag a line by its left handle.'
    : 'Switch to Timeline to edit anchors or reorder lines.'
  const instructions = locked
    ? 'Playback is running. Pause to edit.'
    : `Select a row to edit it. ${viewHint} Enter splits a line; Shift+Enter inserts a newline.`

  return (
    <div className="heading-row">
      <div>
        <h2 id="editor-title">Transcript editor</h2>
        <p className="min-h-10">{instructions}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="tag">{lineCount} lines</span>
        <TranscriptViewToggle view={view} onChange={onViewChange} />
      </div>
    </div>
  )
}
