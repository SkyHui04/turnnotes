import { isRecord } from '@/shared/lib/isRecord'
import type { DraftRequest } from '@/types/schema'

export type DraftSettings = Omit<DraftRequest, 'whisper_transcript'>
export type WhisperSource = { name: string; data: unknown }

export async function readWhisperSource(file: File): Promise<WhisperSource> {
  const data: unknown = JSON.parse(await file.text())
  if (!isRecord(data) || !Array.isArray(data.segments)) {
    throw new Error('Choose a Whisper JSON file containing a segments array.')
  }
  return { name: file.name, data }
}
