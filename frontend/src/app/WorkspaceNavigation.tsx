const tabs = [
  { id: 'media', label: 'Media upload' },
  { id: 'draft', label: 'Draft creation' },
  { id: 'editor', label: 'Transcript editor' },
] as const

export type WorkspaceTab = (typeof tabs)[number]['id']

export default function WorkspaceNavigation({ tab, onNavigate }: { tab: WorkspaceTab; onNavigate: (tab: WorkspaceTab) => void }) {
  return (
    <nav className="workspace-nav" aria-label="Workspace pages">
      <div role="tablist" aria-label="Workspace" className="workspace-tabs">
        {tabs.map(({ id, label }, index) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id}
            aria-controls={`panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => onNavigate(id)}
            onKeyDown={(event) => {
              let nextIndex: number
              if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index + tabs.length - 1) % tabs.length
              else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % tabs.length
              else if (event.key === 'Home') nextIndex = 0
              else if (event.key === 'End') nextIndex = tabs.length - 1
              else return
              event.preventDefault()
              const next = tabs[nextIndex].id
              onNavigate(next)
              document.getElementById(`tab-${next}`)?.focus()
            }}>{label}</button>
        ))}
      </div>
    </nav>
  )
}
