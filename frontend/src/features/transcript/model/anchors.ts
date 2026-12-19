import { centiseconds } from '@/shared/lib/timestamp'
import type { AnchorRow, EditRow } from './transcript'

export type AnchorLimits = { min: number; max: number }
type IndexedAnchor = { row: AnchorRow; index: number }

export function getAnchorLayout(rows: EditRow[], duration?: number) {
  const anchors = rows.flatMap((row, index) => row.segment_type === 'anchor' ? [{ row, index }] : [])
  const bounds = new Map<string, AnchorLimits>()
  let hasConflicts = false
  for (const [index, { row }] of anchors.entries()) {
    const limits = anchorLimits(anchors[index - 1]?.row.timestamp, anchors[index + 1]?.row.timestamp, duration)
    bounds.set(row.id, limits)
    if (anchorOutOfBounds(row.timestamp, limits)) hasConflicts = true
  }
  return { anchors, bounds, hasConflicts }
}

export function anchorLimits(previous?: number, next?: number, duration?: number): AnchorLimits {
  const min = previous === undefined ? 0 : centiseconds(previous) + 1
  const nextLimit = next === undefined ? Infinity : centiseconds(next) - 1
  const mediaLimit = duration === undefined ? Infinity : Math.floor(duration * 100 + 1e-8)
  return { min, max: Math.min(nextLimit, mediaLimit) }
}

export function anchorOutOfBounds(timestamp: number, limits: AnchorLimits) {
  const ticks = centiseconds(timestamp)
  return ticks < limits.min || ticks > limits.max
}

export function anchorTimestampAtInsertion(anchors: IndexedAnchor[], index: number, duration?: number): number | undefined {
  const nextAnchor = anchors.findIndex((anchor) => anchor.index >= index)
  const next = nextAnchor < 0 ? undefined : anchors[nextAnchor].row.timestamp
  const previous = (nextAnchor < 0 ? anchors.at(-1) : anchors[nextAnchor - 1])?.row.timestamp
  return anchorInsertionTimestamp(previous, next, duration)
}

export function anchorInsertionTimestamp(previous?: number, next?: number, duration?: number): number | undefined {
  const { min, max } = anchorLimits(previous, next, duration)
  if (min > max) return undefined
  const ticks = next !== undefined ? Math.floor((min + max) / 2) : Math.min(max, previous !== undefined ? min + 99 : min)
  return ticks / 100
}

export function stepAnchor(timestamp: number, delta: number, { min, max }: AnchorLimits): number | undefined {
  const ticks = centiseconds(timestamp)
  if (min > max || (delta < 0 ? ticks <= min : ticks >= max)) return undefined
  return Math.min(max, Math.max(min, ticks + delta)) / 100
}
