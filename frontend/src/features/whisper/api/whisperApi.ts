import type { WhisperTranscript } from '@/types/schema'

export type WhisperProgress = { type: 'progress'; stage: string; percent: number | null }
type WhisperResult = { type: 'result'; transcript: WhisperTranscript; cached: boolean }
type WhisperEvent = WhisperProgress | WhisperResult | { type: 'error'; message: string } | { type: 'heartbeat' }

export async function transcribeMedia(file: File, settings: URLSearchParams, signal: AbortSignal,
  onProgress: (progress: WhisperProgress) => void): Promise<WhisperResult> {
  const response = await fetch(`/api/transcripts/whisper?${settings}`, {
    method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file, signal,
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    if (typeof body?.detail === 'string') throw new Error(body.detail)
    if (Array.isArray(body?.detail) && body.detail[0]) throw new Error(body.detail[0].msg)
    throw new Error(`Could not start transcription (HTTP ${response.status}).`)
  }
  if (!response.body) throw new Error('The browser did not receive a transcription stream.')

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) throw new Error('The transcription connection closed. Retry to check for a saved result.')
      const lines = (buffer + value).split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        const event = JSON.parse(line) as WhisperEvent
        if (event.type === 'error') throw new Error(event.message)
        if (event.type === 'result') return event
        if (event.type === 'progress') onProgress(event)
      }
    }
  } finally {
    reader.releaseLock()
  }
}
