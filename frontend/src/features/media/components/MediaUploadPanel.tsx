import FilePicker from '@/shared/ui/FilePicker'
import { mediaAccept, type MediaReference } from '../storage/mediaFiles'

type Props = {
  fileName?: string
  hasReference: boolean
  canOpenEditor: boolean
  onAttach: (file: File, reference: MediaReference) => void
  onDetach: () => void
  onOpenEditor: () => void
}

export default function MediaUploadPanel({ fileName, hasReference, canOpenEditor, onAttach, onDetach, onOpenEditor }: Props) {
  const chooseLabel = fileName ? 'Choose another recording' : hasReference ? 'Reselect media' : 'Choose media'

  return (
    <div className="panel">
      <div className="heading-row">
        <div>
          <h2>Media upload</h2>
          <p>{fileName ?? 'Choose a local audio or video file to play alongside the transcript.'}</p>
        </div>
        <div className="toolbar items-start">
          <FilePicker label={chooseLabel}
            accept={mediaAccept} fileType="an audio or video file" onFile={(file) => {
              onAttach(file, { id: crypto.randomUUID(), name: file.name, path: file.webkitRelativePath || undefined })
            }} />
          {hasReference && <button className="min-h-14" type="button" onClick={onDetach}>Detach media</button>}
        </div>
      </div>
      {canOpenEditor && <button type="button" onClick={onOpenEditor}>Open editor with media</button>}
    </div>
  )
}
