type Props = {
  busy: boolean
  onNew: () => void
  onOpen: (file: File) => void
  onSave: () => void
}

export default function ProjectActions({ busy, onNew, onOpen, onSave }: Props) {
  return (
    <fieldset className="toolbar" disabled={busy} aria-label="Project actions">
      <IconButton label="New blank project" onClick={onNew}><FilePlus2 size={18} aria-hidden="true" /></IconButton>
      <label className="file-button icon-control icon-action">
        <FolderOpen size={18} aria-hidden="true" />
        <input type="file" aria-label="Open project" className="sr-only" accept=".zip,.json,application/zip,application/json" onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) onOpen(file)
        }} />
        <IconTooltip label="Open project" />
      </label>
      <IconButton label="Save project" className="primary" onClick={onSave}><Save size={18} aria-hidden="true" /></IconButton>
    </fieldset>
  )
}
import { FilePlus2, FolderOpen, Save } from 'lucide-react'
import IconButton from '@/shared/ui/IconButton'
import IconTooltip from '@/shared/ui/IconTooltip'
