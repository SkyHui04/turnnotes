import type { AnchorRow, EditRow } from './transcript'

export function moveTimelineLine(rows: EditRow[], id: string, targetId: string, after: boolean): EditRow[] | undefined {
  const originalIndex = rows.findIndex((row) => row.id === id)
  const line = rows[originalIndex]
  if (line?.segment_type !== 'line' || id === targetId) return undefined
  const remaining = rows.filter((row) => row.id !== id)
  const target = remaining.findIndex((row) => row.id === targetId)
  if (target < 0) return undefined
  const index = target + Number(after)
  if (index === originalIndex) return rows
  return [...remaining.slice(0, index), line, ...remaining.slice(index)]
}

export function visibleTranscriptRows(rows: EditRow[], timeline: boolean) {
  const visible: { row: EditRow; index: number; previousTimestamp?: number }[] = []
  let previousTimestamp: number | undefined
  rows.forEach((row, index) => {
    if (row.segment_type === 'anchor') {
      previousTimestamp = row.timestamp
      if (timeline) visible.push({ row, index })
    } else {
      visible.push({ row, index, previousTimestamp })
    }
  })
  return visible
}

export function playbackRows(rows: EditRow[], followTime: number | undefined, timeline: boolean) {
  let activeAnchor: AnchorRow | undefined
  let activeIndex = -1
  if (followTime !== undefined) {
    // The media engine can truncate a seek target to whole microseconds.
    const latestTimestamp = followTime + 0.000001
    for (const [index, row] of rows.entries()) {
      if (row.segment_type === 'anchor' && row.timestamp <= latestTimestamp && (!activeAnchor || row.timestamp >= activeAnchor.timestamp)) {
        activeAnchor = row
        activeIndex = index
      }
    }
  }
  const followingRow = activeAnchor && rows[activeIndex + 1]
  const highlightedId = followingRow?.segment_type === 'line' ? followingRow.id : undefined
  return { highlightedId, scrollId: highlightedId ?? (timeline ? activeAnchor?.id : undefined) }
}
