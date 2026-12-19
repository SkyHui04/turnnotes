import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { canSplitMarkdown, markdownRuns, markdownToText } from '../src/features/transcript/model/transcriptMarkdown.ts'

const examples = JSON.parse(readFileSync(new URL('../../backend/tests/fixtures/transcript_markdown.json', import.meta.url), 'utf8'))

for (const { source, plain } of examples) {
  test(`preview text: ${source}`, () => assert.equal(markdownToText(source), plain))
}

test('only paired underline tokens and inline emphasis contribute styling', () => {
  assert.deepEqual(markdownRuns('<u>*word*</u> <img src=x>'), [
    { text: 'word', italic: true, bold: false, underline: true },
    { text: ' <img src=x>', italic: false, bold: false, underline: false },
  ])
})

test('splits may not change Markdown styling or remove escapes', () => {
  assert.equal(canSplitMarkdown('*one* two', 6), true)
  assert.equal(canSplitMarkdown('*one* two', 2), false)
  assert.equal(canSplitMarkdown('<u>one</u> two', 5), false)
  assert.equal(canSplitMarkdown('\\*text', 1), false)
})
