import { useEffect, useRef, useState, type HTMLAttributes, type SyntheticEvent } from 'react'

export type MediaPlaybackBindings = {
  file: File
  url: string
  followPlayback: boolean
  onFollowChange: (follow: boolean) => void
  elementProps: HTMLAttributes<HTMLMediaElement> & { ref: (element: HTMLMediaElement | null) => void }
}

export function useMediaPlayback(onError: () => void) {
  const [file, setFile] = useState<File | null>(null)
  const [selection, setSelection] = useState(0)
  const [playback, setPlayback] = useState<{ file: File; url: string }>()
  const [unsupportedUrl, setUnsupportedUrl] = useState<string>()
  const [mediaInfo, setMediaInfo] = useState<{ url: string; duration?: number }>()
  const [followPlayback, setFollowPlayback] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [playhead, setPlayhead] = useState(0)
  const [followSeekCount, setFollowSeekCount] = useState(0)
  const player = useRef<HTMLMediaElement | null>(null)

  useEffect(() => {
    if (!file) { setPlayback(undefined); return }
    const url = URL.createObjectURL(file)
    setPlayback({ file, url })
    return () => URL.revokeObjectURL(url)
  }, [file])

  function load(next: File | null) {
    setFile(next)
    setSelection((previous) => previous + 1)
    setUnsupportedUrl(undefined)
    setPlaying(false)
    setPlayhead(0)
  }

  function pause() {
    player.current?.pause()
    setPlaying(false)
  }

  const url = playback && playback.file === file && playback.url !== unsupportedUrl ? playback.url : undefined
  const canSeek = !!url && mediaInfo?.url === url
  const duration = canSeek ? mediaInfo.duration : undefined

  function readMediaInfo(event: SyntheticEvent<HTMLMediaElement>) {
    const element = event.currentTarget
    if (url && element.readyState >= HTMLMediaElement.HAVE_METADATA) {
      setMediaInfo({ url, duration: Number.isFinite(element.duration) ? element.duration : undefined })
    }
  }

  function seek(timestamp: number) {
    if (player.current) player.current.currentTime = Math.min(timestamp, duration ?? timestamp)
  }

  function readPlayhead({ currentTarget }: SyntheticEvent<HTMLMediaElement>) {
    if (followPlayback && !currentTarget.seeking) setPlayhead(currentTarget.currentTime)
  }

  const playerProps: MediaPlaybackBindings | undefined = url && file ? {
    file,
    url,
    followPlayback,
    onFollowChange: (follow) => {
      setFollowPlayback(follow)
      if (follow && player.current && !player.current.seeking) setPlayhead(player.current.currentTime)
    },
    elementProps: {
      onError: () => {
        setUnsupportedUrl(url)
        setPlaying(false)
        setPlayhead(0)
        onError()
      },
      onLoadedMetadata: readMediaInfo,
      onDurationChange: readMediaInfo,
      onPlay: () => setPlaying(true),
      onPause: (event) => { setPlaying(false); readPlayhead(event) },
      onEnded: (event) => { setPlaying(false); readPlayhead(event) },
      ref: (element) => { player.current = element },
      onTimeUpdate: readPlayhead,
      onSeeked: (event) => {
        if (!followPlayback || event.currentTarget.seeking) return
        readPlayhead(event)
        setFollowSeekCount((count) => count + 1)
      },
    },
  } : undefined

  return {
    file, selection, playerProps, playing, duration, load, pause,
    seek: canSeek ? seek : undefined,
    followTime: url && followPlayback ? playhead : undefined,
    followSeekCount,
  }
}
