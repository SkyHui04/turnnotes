import type { MediaPlaybackBindings } from '@/hooks/useMediaPlayback'

export default function MediaPlayer({ file, url, followPlayback, onFollowChange, elementProps }: MediaPlaybackBindings) {
  const isAudio = file.type.startsWith('audio/') || /\.(wav|mp3|m4a|ogg|flac|aac|opus)$/i.test(file.name)

  return (
    <section className="panel min-w-0" aria-labelledby="player-title">
      <h2 id="player-title">Media playback</h2>
      <p className="break-all">{file.name}</p>
      {isAudio ? <audio key={url} className="w-full" controls src={url} {...elementProps} />
        : <video key={url} className="max-h-[55vh] w-full rounded-lg bg-slate-900" controls src={url} {...elementProps} />}
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={followPlayback} onChange={(event) => onFollowChange(event.target.checked)} />
        Follow playback in transcript
      </label>
    </section>
  )
}
