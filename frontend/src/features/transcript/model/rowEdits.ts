import type { EditRow, LineRow } from './transcript'

export function makeLine(speakerId = '', line = ''): LineRow {
  return { id: crypto.randomUUID(), segment_type: 'line', speaker_id: speakerId, line, metadata: {} }
}

export function splitTranscriptLine(rows: EditRow[], row: LineRow, position: number) {
  const index = rows.indexOf(row)
  const first = { ...row, line: row.line.slice(0, position) }
  const second = { ...makeLine(row.speaker_id, row.line.slice(position)), text_format: row.text_format }
  return {
    rows: [...rows.slice(0, index), first, second, ...rows.slice(index + 1)],
    secondId: second.id,
  }
}

export function combineTranscriptLines(rows: EditRow[], first: LineRow, second: LineRow): EditRow[] {
  const combined = {
    ...first,
    line: [first.line, second.line].filter(Boolean).join(' '),
    metadata: mergeMetadata(first.metadata, second.metadata),
  }
  return rows.filter((row) => row.id !== second.id).map((row) => row === first ? combined : row)
}

function mergeMetadata(first: LineRow['metadata'], second: LineRow['metadata']): LineRow['metadata'] {
  const entries = Object.entries(second).map(([key, value]) => {
    const left = first[key]
    return [key, Object.hasOwn(first, key) && JSON.stringify(left) !== JSON.stringify(value) ? [left, value] : value]
  })
  return { ...first, ...Object.fromEntries(entries) }
}
