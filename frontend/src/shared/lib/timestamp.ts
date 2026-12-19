export const centiseconds = (seconds: number) => Math.round(seconds * 100)

export function formatTimestamp(seconds: number): string {
  const ticks = centiseconds(seconds)
  const parts = [Math.floor(ticks / 360000), Math.floor(ticks / 6000) % 60, Math.floor(ticks / 100) % 60, ticks % 100]
  const [hours, minutes, wholeSeconds, fraction] = parts.map((part) => String(part).padStart(2, '0'))
  return `${hours}:${minutes}:${wholeSeconds}.${fraction}`
}
