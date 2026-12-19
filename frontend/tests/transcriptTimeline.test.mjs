import assert from 'node:assert/strict'
import test from 'node:test'
import { moveTimelineLine, playbackRows, visibleTranscriptRows } from '../src/features/transcript/model/timeline.ts'

const anchor = (id, timestamp) => ({ id, segment_type: 'anchor', timestamp })
const line = (id) => ({ id, segment_type: 'line', speaker_id: '', line: id, metadata: {} })

test('moving dialogue across anchors preserves their order, timestamps, and identity', () => {
  const rows = [anchor('start', 1), line('first'), anchor('gap', 2), line('second')]
  const moved = moveTimelineLine(rows, 'first', 'second', true)
  assert.deepEqual(moved, [rows[0], rows[2], rows[3], rows[1]])
  assert.equal(moved[0], rows[0])
  assert.equal(moved[1], rows[2])
  assert.deepEqual(moveTimelineLine(rows, 'second', 'start', false), [rows[3], rows[0], rows[1], rows[2]])
  assert.equal(moveTimelineLine(rows, 'first', 'start', true), rows)
  assert.equal(moveTimelineLine(rows, 'start', 'second', true), undefined)
  assert.equal(moveTimelineLine(rows, 'first', 'missing', true), undefined)
})

test('compact rows retain their source index and nearest preceding anchor in transcript order', () => {
  const rows = [line('untimed'), anchor('start', 0), line('first'), anchor('end', 2), anchor('other', 1), line('second')]
  assert.deepEqual(visibleTranscriptRows(rows, false), [
    { row: rows[0], index: 0, previousTimestamp: undefined },
    { row: rows[2], index: 2, previousTimestamp: 0 },
    { row: rows[5], index: 5, previousTimestamp: 1 },
  ])
  assert.deepEqual(visibleTranscriptRows(rows, true).map(({ row }) => row), rows)
})

test('follow playback scrolls to a gap anchor only in Timeline view', () => {
  const rows = [anchor('start', 1), line('first'), anchor('gap', 2), anchor('next', 3), line('second')]
  assert.deepEqual(playbackRows(rows, 1.5, false), { highlightedId: 'first', scrollId: 'first' })
  assert.deepEqual(playbackRows(rows, 2.5, true), { highlightedId: undefined, scrollId: 'gap' })
  assert.deepEqual(playbackRows(rows, 2.5, false), { highlightedId: undefined, scrollId: undefined })
})

test('a rounded media seek reaches its anchor without advancing early by a millisecond', () => {
  const rows = [anchor('start', 12), line('first'), anchor('next', 13.1234567), line('second')]
  assert.equal(playbackRows(rows, 13.122456, false).highlightedId, 'first')
  assert.equal(playbackRows(rows, 13.123456, false).highlightedId, 'second')
  assert.equal(playbackRows(rows, 13.1234567, true).highlightedId, 'second')
})
