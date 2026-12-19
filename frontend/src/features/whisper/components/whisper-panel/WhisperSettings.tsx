import type { WhisperConfig } from '@/types/schema'
import DiarizationGuide from './DiarizationGuide'

const otherModels = [
  'tiny.en', 'tiny', 'base.en', 'base', 'small', 'medium.en', 'medium', 'large-v1', 'large-v2', 'large-v3',
  'large', 'large-v3-turbo', 'turbo', 'distil-medium.en', 'distil-small.en', 'distil-large-v2', 'distil-large-v3', 'distil-large-v3.5',
] satisfies NonNullable<WhisperConfig['model']>[]

type Props = {
  diarize: boolean
  onDiarizeChange: (enabled: boolean) => void
}

export default function WhisperSettings({ diarize, onDiarizeChange }: Props) {
  return (
    <>
      <details>
        <summary>Whisper model settings</summary>
        <p className="my-2">Leave a field blank to use its default. English-only models end in <code>.en</code>.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1">Model
            <select name="model" defaultValue="">
              <option value="">small.en (default)</option>
              {otherModels.map((model) => <option key={model}>{model}</option>)}
            </select>
          </label>
          <label className="grid gap-1">Language code
            <input name="language" placeholder="Auto (e.g. en, es, zh)" pattern="auto|[a-z]{2,3}"
              title="Use auto or a lowercase Whisper language code such as en, es, or zh." />
          </label>
          <label className="grid gap-1">Device
            <select name="device" defaultValue="">
              <option value="">CPU (default)</option><option value="cuda">CUDA</option>
            </select>
          </label>
          <label className="grid gap-1">Compute type
            <select name="compute_type" defaultValue="">
              <option value="">int8 (default)</option><option value="default">Automatic for device</option>
              <option value="float32">float32</option><option value="float16">float16 (CUDA only)</option>
            </select>
          </label>
          <label className="grid gap-1">Batch size
            <input name="batch_size" type="number" min={1} max={64} step={1} placeholder="4" />
          </label>
        </div>
      </details>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="diarize" value="true" checked={diarize}
          onChange={(event) => onDiarizeChange(event.target.checked)} />
        Identify speakers (diarization)
      </label>
      {diarize && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1">Minimum speakers
              <input name="min_speakers" type="number" min={1} step={1} placeholder="Auto" />
            </label>
            <label className="grid gap-1">Maximum speakers
              <input name="max_speakers" type="number" min={1} step={1} placeholder="Auto" />
            </label>
          </div>
          <DiarizationGuide />
        </div>
      )}
    </>
  )
}
