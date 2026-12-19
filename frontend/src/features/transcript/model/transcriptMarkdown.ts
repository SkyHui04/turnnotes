import MarkdownIt from 'markdown-it'

const parser = new MarkdownIt('zero', { html: true }).enable(['emphasis', 'escape', 'html_inline'])

type TextRun = { text: string; italic: boolean; bold: boolean; underline: boolean }

function appendRun(runs: TextRun[], run: TextRun) {
  if (!run.text) return
  const last = runs.at(-1)
  if (last && last.italic === run.italic && last.bold === run.bold && last.underline === run.underline) {
    last.text += run.text
  } else {
    runs.push({ ...run })
  }
}

export function markdownRuns(source: string): TextRun[] {
  const tokens = parser.parseInline(source, {})[0].children ?? []
  const openUnderlines: number[] = []
  const underlinePairs = new Set<number>()
  tokens.forEach((token, index) => {
    if (token.type !== 'html_inline') return
    if (token.content === '<u>') openUnderlines.push(index)
    if (token.content === '</u>' && openUnderlines.length) {
      underlinePairs.add(openUnderlines.pop()!)
      underlinePairs.add(index)
    }
  })

  const runs: TextRun[] = []
  let italic = 0, bold = 0, underline = 0
  tokens.forEach((token, index) => {
    if (underlinePairs.has(index)) underline += token.content === '<u>' ? 1 : -1
    else if (token.type === 'em_open' || token.type === 'em_close') italic += token.nesting
    else if (token.type === 'strong_open' || token.type === 'strong_close') bold += token.nesting
    else appendRun(runs, {
      text: token.type === 'hardbreak' || token.type === 'softbreak' ? '\n' : token.content,
      italic: italic > 0, bold: bold > 0, underline: underline > 0,
    })
  })
  return runs
}

export function markdownToText(source: string) {
  return markdownRuns(source).map(({ text }) => text).join('')
}

export function canSplitMarkdown(source: string, position: number) {
  const split: TextRun[] = []
  for (const part of [source.slice(0, position), source.slice(position)]) {
    for (const run of markdownRuns(part)) appendRun(split, run)
  }
  return JSON.stringify(split) === JSON.stringify(markdownRuns(source))
}
