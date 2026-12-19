import type { KeyboardEvent } from 'react'
import { editSelection } from './editSelection'

const pairs = new Map([
  ['(', ')'], ['[', ']'], ['<', '>'], ['>', '<'],
  ['£', '£'], ['$', '$'], ['#', '#'], ['~', '~'], ['*', '*'], ['°', '°'],
])

export function wrapSegmentSelection(event: KeyboardEvent<HTMLTextAreaElement>, onChange: (text: string) => void) {
  const { currentTarget: textarea, key } = event
  const { selectionStart, selectionEnd } = textarea
  // Option and AltGr can produce literal symbols such as ° and £.
  if (selectionStart === selectionEnd || textarea.readOnly || event.defaultPrevented ||
    event.nativeEvent.isComposing || event.metaKey ||
    (event.ctrlKey && !event.getModifierState('AltGraph'))) return

  const close = pairs.get(key)
  if (close === undefined) return

  event.preventDefault()
  const selection = textarea.value.slice(selectionStart, selectionEnd)
  editSelection(textarea, `${key}${selection}${close}`, onChange, key.length, key.length + selection.length)
}
