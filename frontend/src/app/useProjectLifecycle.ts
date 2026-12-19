import { useState } from 'react'
import { restoreMedia, type MediaReference } from '@/features/media/storage/mediaFiles'
import { blankProject, type Project } from '@/features/project/model/project'
import { readProject, saveProject } from '@/features/project/storage/projectArchive'
import { useMediaPlayback } from '@/hooks/useMediaPlayback'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning'
import { useWorkspaceOperation } from './useWorkspaceOperation'

export function useProjectLifecycle(onProjectReplaced: () => void) {
  const [project, setProject] = useState(blankProject)
  const [dirty, setDirty] = useState(false)
  const [editorKey, setEditorKey] = useState(0)
  const [warning, setWarning] = useState('')
  const { busy, error, notice, setError, setNotice, run } = useWorkspaceOperation()
  const media = useMediaPlayback(() => {
    setWarning(`This browser could not play ${project.media?.name ?? 'the selected file'}. You can still try transcribing it under Media upload.`)
  })

  useUnsavedChangesWarning(dirty)

  function changeProject(changes: Partial<Project>) {
    setProject((previous) => ({ ...previous, ...changes }))
    setDirty(true)
    setNotice('')
  }

  function resetEditor() {
    setEditorKey((key) => key + 1)
  }

  function replaceProject(next: Project, file: File | null) {
    setProject(next)
    setDirty(false)
    resetEditor()
    media.load(file)
    setWarning(next.media && !file ? `Could not reopen ${next.media.name}. Reselect it to restore playback.` : '')
    onProjectReplaced()
  }

  function startBlankProject() {
    if (dirty && !confirm('Start a new project and discard unsaved changes?')) return
    setError('')
    setNotice('')
    replaceProject(blankProject(), null)
  }

  function openProject(file: File) {
    if (dirty && !confirm('Open another project and discard unsaved changes?')) return
    void run('Opening project…', async () => {
      const next = await readProject(file)
      const recording = next.media ? await restoreMedia(next.media) : null
      replaceProject(next, recording)
      setNotice(`Opened ${file.name}.`)
    })
  }

  function downloadProject() {
    void run('Saving project…', async () => {
      await saveProject(project)
      setDirty(false)
      setNotice('Project download started.')
    })
  }

  function attachMedia(file: File, reference: MediaReference) {
    media.load(file)
    setWarning('')
    changeProject({ media: reference })
  }

  function detachMedia() {
    media.load(null)
    setWarning('')
    changeProject({ media: undefined })
  }

  return {
    project, dirty, editorKey, media, warning, busy, error, notice, run, setNotice,
    changeProject, resetEditor, startBlankProject, openProject, downloadProject, attachMedia, detachMedia,
  }
}
