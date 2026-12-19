import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import type { WhisperSource } from '@/features/draft/model/draft'
import { downloadFile } from '@/shared/lib/downloadFile'
import { transcribeMedia, type WhisperProgress } from '../api/whisperApi'
import TranscriptionProgress from './whisper-panel/TranscriptionProgress'
import WhisperSettings from './whisper-panel/WhisperSettings'

export default function WhisperPanel({ file, onUse }: { file: File; onUse: (source: WhisperSource) => void }) {
  const [diarize, setDiarize] = useState(false)
  const [started, setStarted] = useState<number>()
  const [progress, setProgress] = useState<WhisperProgress>({ type: 'progress', stage: 'Sending recording', percent: null })
  const [result, setResult] = useState<{ source: WhisperSource; cached: boolean }>()
  const [error, setError] = useState('')
  const request = useRef<AbortController | undefined>(undefined)
  useEffect(() => () => request.current?.abort(), [])

  async function generate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.current) return
    const settings = new URLSearchParams()
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === 'string' && value.trim()) settings.set(name, value.trim())
    }
    const min = settings.get('min_speakers')
    const max = settings.get('max_speakers')
    if (min && max && Number(min) > Number(max)) {
      setError('Minimum speakers must be at most maximum speakers.')
      return
    }
    if (settings.get('compute_type') === 'float16' && settings.get('device') !== 'cuda') {
      setError('Float16 requires CUDA. Use int8 or float32 on CPU.')
      return
    }

    const controller = new AbortController()
    request.current = controller
    setError('')
    setProgress({ type: 'progress', stage: 'Sending recording', percent: null })
    setStarted(Date.now())
    try {
      const { transcript, cached } = await transcribeMedia(file, settings, controller.signal, setProgress)
      if (!controller.signal.aborted) {
        const name = `${file.name.replace(/\.[^.]+$/, '')}.whisper.json`
        setResult({ source: { name, data: transcript }, cached })
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      request.current = undefined
      if (!controller.signal.aborted) setStarted(undefined)
    }
  }

  return (
    <section className="panel" aria-labelledby="whisper-title">
      <div>
        <h2 id="whisper-title">Generate a Whisper transcript</h2>
        <p>Transcribe {file.name} with WhisperX on the Turnnotes server.</p>
        <p>The first run may download models. Diarization can take twice the recording length or longer, depending on your hardware. Keep Turnnotes open to receive the result.</p>
      </div>
      <form onSubmit={generate} onInvalid={(event) => {
        const details = (event.target as HTMLElement).closest('details')
        if (details) details.open = true
      }}>
        <fieldset className="space-y-3" disabled={started !== undefined}>
          <WhisperSettings diarize={diarize} onDiarizeChange={setDiarize} />
          <button className="primary" type="submit">Generate Whisper transcript</button>
        </fieldset>
      </form>
      {started !== undefined && <TranscriptionProgress progress={progress} started={started} />}
      {error && <p className="message error" role="alert">{error}</p>}
      {result && <div className="space-y-2">
        <p role="status">{result.cached ? 'Loaded from cache: ' : 'Ready: '}{result.source.name}</p>
        <div className="toolbar">
          <button type="button" onClick={() => {
            downloadFile(new Blob([JSON.stringify(result.source.data, null, 2)], { type: 'application/json' }), result.source.name)
          }}>Download Whisper JSON</button>
          <button type="button" onClick={() => onUse(result.source)}>Use in draft creation</button>
        </div>
      </div>}
    </section>
  )
}
