import type { KeyboardEventHandler, ReactNode } from 'react'

type Props = {
  label: string
  rowId: string
  noteColumn?: string
  value: string
  widthClass: string
  height?: number
  selected: boolean
  locked: boolean
  onChange: (value: string) => void
  onKeyDown?: KeyboardEventHandler<HTMLTextAreaElement>
  registerSpeech?: (element: HTMLTextAreaElement | null) => void
  children?: ReactNode
}

export default function TranscriptTextCell({ label, rowId, noteColumn, value, widthClass, height, selected, locked, onChange,
  onKeyDown, registerSpeech, children }: Props) {
  return (
    <td className={`line-field ${widthClass}`}>
      {selected ? <>
        {/* The mirror contributes to table layout; the visible editor fills the resulting cell. */}
        <div className="field-size" aria-hidden="true" style={{ height }}>{value}{'\u200b'}</div>
        <textarea aria-label={label} rows={1} readOnly={locked} data-primary-editor={registerSpeech ? true : undefined}
          data-transcript-text-row={rowId} data-transcript-note-column={noteColumn}
          ref={registerSpeech} value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={onKeyDown} />
      </> : <div className="segment-text" style={{ height }}>{children ?? value}</div>}
    </td>
  )
}
