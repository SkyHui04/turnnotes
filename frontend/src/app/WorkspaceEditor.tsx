import { useState } from 'react'
import type { Project } from '@/features/project/model/project'
import MediaPlayer from '@/features/media/components/MediaPlayer'
import TranscriptEditor from '@/features/transcript/components/editor/TranscriptEditor'
import type { TranscriptView } from '@/features/transcript/components/editor/toolbar/TranscriptViewToggle'
import TranscriptManagement from '@/features/transcript/components/management/TranscriptManagement'
import type { useMediaPlayback } from '@/hooks/useMediaPlayback'
import EditorLayout from './EditorLayout'

type Props = {
  transcript: Project['transcript']
  columns: Project['metadataColumns']
  editorKey: number
  media: Pick<ReturnType<typeof useMediaPlayback>, 'playerProps' | 'playing' | 'seek' | 'duration' | 'followTime' | 'followSeekCount'>
  onChangeTranscript: (transcript: Project['transcript']) => void
  onChangeColumns: (columns: Project['metadataColumns']) => void
}

export default function WorkspaceEditor({ transcript, columns, editorKey, media, onChangeTranscript, onChangeColumns }: Props) {
  const [view, setView] = useState<TranscriptView>('compact')

  return (
    <EditorLayout sidebar={(
      <div className="flex min-w-0 flex-col gap-3">
        {media.playerProps && <MediaPlayer {...media.playerProps} />}
        <TranscriptManagement key={editorKey} transcript={transcript} columns={columns} locked={media.playing}
          onChange={onChangeTranscript} onColumnsChange={onChangeColumns} />
      </div>
    )}>
      <TranscriptEditor key={editorKey} transcript={transcript} columns={columns} view={view} onViewChange={setView}
        onChange={onChangeTranscript} onSeek={media.seek} duration={media.duration} locked={media.playing}
        followTime={media.followTime} followSeekCount={media.followSeekCount} />
    </EditorLayout>
  )
}
