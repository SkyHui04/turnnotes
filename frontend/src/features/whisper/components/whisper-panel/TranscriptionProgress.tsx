import { useEffect, useState } from 'react'
import type { WhisperProgress } from '../../api/whisperApi'

export default function TranscriptionProgress({ progress, started }: { progress: WhisperProgress; started: number }) {
  const [now, setNow] = useState(started)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const elapsed = Math.max(0, Math.floor((now - started) / 1000))
  const elapsedLabel = `${Math.floor(elapsed / 60)}m ${elapsed % 60}s elapsed`
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap justify-between gap-x-3">
        <p role="status">{progress.stage}{progress.percent === null ? '…' : ` (${progress.percent}% of this step)`}</p>
        <p>{elapsedLabel}</p>
      </div>
      <progress className="block h-3 w-full accent-teal-700" aria-label={progress.stage}
        max={100} value={progress.percent ?? undefined} />
    </div>
  )
}
