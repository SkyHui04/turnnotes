import { isRecord } from '@/shared/lib/isRecord'
import type { AnchorSegment, ContentSegment, Speaker, Transcript } from '@/types/schema'

export type AnchorRow = AnchorSegment & { id: string; segment_type: 'anchor' }
export type LineRow = ContentSegment & { id: string; segment_type: 'line' }
export type EditRow = AnchorRow | LineRow

export type EditTranscript = { speakers: Transcript['speakers']; rows: EditRow[] }

export function toTranscript({ speakers, rows }: EditTranscript): Transcript {
  return { speakers, segments: rows.map(({ id: _id, ...segment }) => segment) }
}

export function readTranscript(value: unknown): EditTranscript {
  if (!isRecord(value) || !isRecord(value.speakers) || !Array.isArray(value.segments)) {
    throw new Error('The transcript must contain a speaker map and a segment list.')
  }
  const speakers = Object.fromEntries(Object.entries(value.speakers).map(([id, speaker]) => {
    if (!isRecord(speaker) || typeof speaker.name !== 'string' ||
        typeof speaker.avg_relative_word_duration !== 'number' ||
        !Number.isFinite(speaker.avg_relative_word_duration)) {
      throw new Error(`Invalid speaker entry: ${id}`)
    }
    const entry: Speaker = {
      speaker_id: id,
      name: speaker.name,
      avg_relative_word_duration: speaker.avg_relative_word_duration,
    }
    return [id, entry]
  }))
  const rows = value.segments.map((row: unknown, index): EditRow => {
    if (isRecord(row)) {
      const id = crypto.randomUUID()
      if ((row.segment_type === 'anchor' || row.segment_type === undefined) &&
          typeof row.timestamp === 'number' && Number.isFinite(row.timestamp) && row.timestamp >= 0) {
        return { id, segment_type: 'anchor', timestamp: row.timestamp }
      }
      if ((row.segment_type === 'line' || row.segment_type === undefined) &&
          typeof row.speaker_id === 'string' && typeof row.line === 'string' && isRecord(row.metadata) &&
          (row.text_format === undefined || row.text_format === 'plain' || row.text_format === 'markdown')) {
        return { id, segment_type: 'line', speaker_id: row.speaker_id, line: row.line, metadata: row.metadata,
          text_format: row.text_format }
      }
    }
    throw new Error(`Invalid transcript segment at row ${index + 1}.`)
  })
  return { speakers, rows }
}

export function metadataFields(rows: EditRow[]) {
  return [...new Set(rows.flatMap((row) => row.segment_type === 'line' ? Object.keys(row.metadata) : []))]
}
