import type { DraftSettings, WhisperSource } from '@/features/draft/model/draft'
import type { MediaReference } from '@/features/media/storage/mediaFiles'
import type { EditTranscript } from '@/features/transcript/model/transcript'

export type Project = {
  transcript: EditTranscript
  metadataColumns: string[]
  whisper?: WhisperSource
  media?: MediaReference
  draftSettings: DraftSettings
}

export function blankProject(): Project {
  return { transcript: { speakers: {}, rows: [] }, metadataColumns: [], draftSettings: { notation: 'plain' } }
}
