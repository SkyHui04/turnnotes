import { readTranscript, type EditTranscript } from '@/features/transcript/model/transcript'
import type { DraftSettings, WhisperSource } from '../model/draft'

export async function generateDraft(source: WhisperSource, settings: DraftSettings): Promise<EditTranscript> {
  const response = await fetch('/api/transcripts/draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...settings, whisper_transcript: source.data }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    if (typeof body?.detail === 'string') throw new Error(body.detail)
    if (Array.isArray(body?.detail) && body.detail.length > 0) {
      const { loc = [], msg } = body.detail[0]
      throw new Error(`${loc.slice(1).join('.')}: ${msg}`)
    }
    throw new Error(`Draft conversion failed (HTTP ${response.status}).`)
  }
  return readTranscript(await response.json())
}
