import { downloadFile } from '@/shared/lib/downloadFile'
import type { ExportRequest } from '@/types/schema'
import { toTranscript, type EditTranscript } from '../model/transcript'

export type ExportFormat = 'json' | ExportRequest['format']
export type ExportOptions = Pick<ExportRequest, 'include_timestamps' | 'include_speaker_labels'>

export async function exportTranscript(transcript: EditTranscript, format: ExportFormat, options: ExportOptions) {
  if (format === 'json') {
    downloadFile(new Blob([JSON.stringify(transcript, null, 2)], { type: 'application/json' }), 'transcript.json')
    return
  }

  const request: ExportRequest = { transcript: toTranscript(transcript), format, ...options }
  const response = await fetch('/api/transcripts/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    if (typeof body?.detail === 'string') throw new Error(body.detail)
    throw new Error(`Transcript export failed (HTTP ${response.status}).`)
  }
  downloadFile(await response.blob(), `transcript.${format}`)
}
