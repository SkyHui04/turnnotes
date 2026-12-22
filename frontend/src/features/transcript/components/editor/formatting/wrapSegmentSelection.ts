import type { KeyboardEvent } from 'react'
import { editSelection } from './editSelection'

const pairs = new Map([
  ['(', ')'], ['[', ']'], ['<', '>'], ['>', '<'],
  ['£', '£'], ['$', '$'], ['#', '#'], ['~', '~'], ['*', '*'], ['°', '°'],
])

/**
  Wrap the selected text by a symbol pair within a text area, 
  e.g. input "(" while highlighting "hello" in "hello world" => "(hello) world".

  Return true if wrapping is performed .
*/
export function wrapSegmentSelection(textarea: HTMLTextAreaElement, key: string, onChange: (text: string) => void, keyboardEvent?: KeyboardEvent<HTMLTextAreaElement>): boolean {
  const { selectionStart, selectionEnd } = textarea
  // Option and AltGr can produce literal symbols such as ° and £.
  if (selectionStart === selectionEnd || textarea.readOnly) return false
  if (keyboardEvent && (
    keyboardEvent.defaultPrevented ||
    keyboardEvent.nativeEvent.isComposing || 
    keyboardEvent.metaKey ||
    (keyboardEvent.ctrlKey && !keyboardEvent.getModifierState('AltGraph'))
  )) return false

  const close = pairs.get(key)
  if (close === undefined) return false

  if (keyboardEvent)
    keyboardEvent.preventDefault()

  const selection = textarea.value.slice(selectionStart, selectionEnd)
  editSelection(textarea, `${key}${selection}${close}`, onChange, key.length, key.length + selection.length)
  return true
}
