import { useMemo } from 'react'
import type { EditRow } from '../../model/transcript'

type Props = { rows: EditRow[]; columns: string[]; onChange: (columns: string[]) => void }

export default function NoteColumnSettings({ rows, columns, onChange }: Props) {
  const hiddenFields = useMemo(() => [...new Set(rows.flatMap((row) => row.segment_type === 'line'
    ? Object.entries(row.metadata).filter(([, value]) => value != null && value !== '').map(([name]) => name) : []))]
    .filter((name) => !columns.includes(name)).sort(), [rows, columns])

  return (
    <details>
      <summary>Manage note columns ({columns.length})</summary>
      <div className="mt-3 space-y-2">
        <p>Each column stores a field in the line’s metadata. Hiding a column keeps its notes.</p>
        <div className="flex flex-wrap gap-2">
          {columns.map((name) => (
            <button key={name} type="button" onClick={() => onChange(columns.filter((column) => column !== name))}>
              Hide {name}
            </button>
          ))}
        </div>
        {hiddenFields.length > 0 && <div className="space-y-2">
          <p>Hidden fields with saved notes</p>
          <div className="flex flex-wrap gap-2">
            {hiddenFields.map((name) => <button key={name} type="button"
              onClick={() => onChange([...columns, name])}>Show {name}</button>)}
          </div>
        </div>}
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const name = String(new FormData(form).get('column') ?? '').trim()
          if (!name || columns.includes(name)) return
          onChange([...columns, name])
          form.reset()
        }}>
          <label className="grid flex-1 gap-1">Note field name<input name="column" placeholder="e.g. Gesture" required /></label>
          <button type="submit">Add column</button>
        </form>
      </div>
    </details>
  )
}
