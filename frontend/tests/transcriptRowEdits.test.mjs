import assert from 'node:assert/strict'
import test from 'node:test'
import { combineTranscriptLines, splitTranscriptLine } from '../src/features/transcript/model/rowEdits.ts'

const anchor = (id, timestamp) => ({ id, segment_type: 'anchor', timestamp })
const line = (id, text, metadata) => ({
  id, segment_type: 'line', speaker_id: id, line: text, text_format: 'markdown', metadata,
})

test('splitting a line keeps its notes on the original row and preserves adjacent anchors', () => {
  const start = anchor('start', 1)
  const end = anchor('end', 2)
  const original = line('first', '**one** two', { note: 'gesture' })
  const { rows, secondId } = splitTranscriptLine([start, original, end], original, 8)

  assert.notEqual(secondId, original.id)
  assert.deepEqual(rows.slice(1, 3), [
    { ...original, line: '**one** ' },
    { ...original, id: secondId, line: 'two', metadata: {} },
  ])
  assert.equal(rows[0], start)
  assert.equal(rows[3], end)
})

test('combining lines retains the first speaker, both notes, and intervening anchors', () => {
  const first = line('first', 'one', { gesture: 'nod', setting: 'indoors' })
  const middle = anchor('middle', 1.25)
  const second = line('second', 'two', { gesture: 'wave', setting: 'indoors', cut: true })
  const end = anchor('end', 2)
  const rows = combineTranscriptLines([first, middle, second, end], first, second)

  assert.deepEqual(rows[0], {
    ...first, line: 'one two', metadata: { gesture: ['nod', 'wave'], setting: 'indoors', cut: true },
  })
  assert.equal(rows.length, 3)
  assert.equal(rows[1], middle)
  assert.equal(rows[2], end)
})
