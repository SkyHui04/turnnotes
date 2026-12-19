export function editSelection(textarea: HTMLTextAreaElement, replacement: string, onChange: (text: string) => void,
  selectionStart = replacement.length, selectionEnd = selectionStart) {
  const { selectionStart: start, selectionEnd: end } = textarea
  textarea.focus()
  // Native insertion participates in the browser's textarea undo history.
  if (!document.execCommand('insertText', false, replacement)) {
    textarea.setRangeText(replacement, start, end, 'end')
    onChange(textarea.value)
  }
  textarea.setSelectionRange(start + selectionStart, start + selectionEnd)
}
