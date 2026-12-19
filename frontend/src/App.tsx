import { useState } from 'react'
import { useProjectLifecycle } from './app/useProjectLifecycle'
import WorkspaceEditor from './app/WorkspaceEditor'
import WorkspaceNavigation, { type WorkspaceTab } from './app/WorkspaceNavigation'
import { generateDraft } from '@/features/draft/api/draftApi'
import DraftPanel from '@/features/draft/components/DraftPanel'
import { readWhisperSource, type DraftSettings, type WhisperSource } from '@/features/draft/model/draft'
import MediaUploadPanel from '@/features/media/components/MediaUploadPanel'
import ProjectActions from '@/features/project/components/ProjectActions'
import { exportTranscript, type ExportFormat, type ExportOptions } from '@/features/transcript/api/exportTranscript'
import TranscriptExport from '@/features/transcript/components/TranscriptExport'
import { metadataFields, type EditTranscript } from '@/features/transcript/model/transcript'
import WhisperPanel from '@/features/whisper/components/WhisperPanel'

export default function App() {
  const [tab, setTab] = useState<WorkspaceTab>('editor')
  const [draft, setDraft] = useState<EditTranscript>()
  const {
    project, dirty, editorKey, media, warning, busy, error, notice, run, setNotice,
    changeProject, resetEditor, startBlankProject, openProject, downloadProject, attachMedia, detachMedia,
  } = useProjectLifecycle(() => {
    setDraft(undefined)
    setTab('editor')
  })

  function navigate(next: WorkspaceTab) {
    if (next !== 'editor') media.pause()
    setTab(next)
  }

  function downloadTranscript(format: ExportFormat, options: ExportOptions) {
    void run('Exporting transcript…', async () => {
      await exportTranscript(project.transcript, format, options)
      setNotice('Transcript download started.')
    })
  }

  function importWhisper(file: File) {
    void run('Reading Whisper JSON…', async () => {
      changeProject({ whisper: await readWhisperSource(file) })
      setDraft(undefined)
    })
  }

  function useGeneratedWhisper(source: WhisperSource) {
    if (project.whisper?.data === source.data) {
      navigate('draft')
      return
    }
    if (project.whisper && !confirm('Replace the current Whisper source and any draft preview?')) return
    changeProject({ whisper: source })
    setDraft(undefined)
    navigate('draft')
  }

  function updateDraftSettings(draftSettings: DraftSettings) {
    changeProject({ draftSettings })
    setDraft(undefined)
  }

  function createDraft() {
    const source = project.whisper
    if (source) void run('Generating draft…', async () => setDraft(await generateDraft(source, project.draftSettings)))
  }

  function applyDraft() {
    if (!draft) return
    const hasTranscript = project.transcript.rows.length > 0 || Object.keys(project.transcript.speakers).length > 0
    if (hasTranscript && !confirm('Replace the working transcript and its notes with this draft?')) return
    const columns = [...new Set([...project.metadataColumns, ...metadataFields(draft.rows)])]
    changeProject({ transcript: draft, metadataColumns: columns })
    setDraft(undefined)
    resetEditor()
    navigate('editor')
  }

  return (
    <main className="workspace">
      <header className="heading-row app-header">
        <div>
          <span className="eyebrow">Transcription workspace</span>
          <h1>Turnnotes</h1>
          <p>{dirty ? 'Unsaved project changes' : 'Create, edit, and annotate a transcript.'}</p>
        </div>
        <div className="toolbar relative">
          <ProjectActions busy={!!busy} onNew={startBlankProject} onOpen={openProject} onSave={downloadProject} />
          <TranscriptExport busy={!!busy} onExport={downloadTranscript} />
        </div>
      </header>

      {(busy || notice) && <p className="message" role="status">{busy || notice}</p>}
      {error && <p className="message error" role="alert">{error}</p>}
      {warning && <p className="message warning" role="alert">{warning}</p>}

      <div className="workspace-layout">
        <WorkspaceNavigation tab={tab} onNavigate={navigate} />
        <fieldset className="min-w-0" disabled={!!busy}>
          <section className="space-y-3" role="tabpanel" id="panel-media" aria-labelledby="tab-media" hidden={tab !== 'media'}>
            <MediaUploadPanel fileName={media.file?.name} hasReference={!!project.media} canOpenEditor={!!media.playerProps}
              onAttach={attachMedia} onDetach={detachMedia} onOpenEditor={() => navigate('editor')} />
            {media.file && <WhisperPanel key={media.selection} file={media.file} onUse={useGeneratedWhisper} />}
          </section>

          <div role="tabpanel" id="panel-draft" aria-labelledby="tab-draft" hidden={tab !== 'draft'}>
            <DraftPanel source={project.whisper} settings={project.draftSettings} draft={draft}
              onImport={importWhisper} onSettingsChange={updateDraftSettings} onGenerate={createDraft} onApply={applyDraft} />
          </div>

          <div role="tabpanel" id="panel-editor" aria-labelledby="tab-editor" hidden={tab !== 'editor'}>
            <WorkspaceEditor transcript={project.transcript} columns={project.metadataColumns} editorKey={editorKey} media={media}
              onChangeTranscript={(transcript) => changeProject({ transcript })}
              onChangeColumns={(metadataColumns) => changeProject({ metadataColumns })} />
          </div>
        </fieldset>
      </div>
    </main>
  )
}
