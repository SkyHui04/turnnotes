export async function handleCopyTable(table: HTMLTableElement) {
  const copy = table.cloneNode(true) as HTMLTableElement
  const fields = table.querySelectorAll<HTMLTextAreaElement | HTMLSelectElement>('textarea, select')
  copy.querySelectorAll('textarea, select').forEach((field, index) => {
    const original = fields[index]
    const text = original instanceof HTMLSelectElement
      ? original.selectedOptions[0]?.textContent ?? ''
      : original.value
    field.replaceWith(text)
  })
  copy.querySelectorAll('button, [aria-hidden="true"], [role="separator"], .sr-only').forEach((control) => control.remove())

  const text = Array.from(copy.rows, (row) =>
    Array.from(row.cells, (cell) => cell.textContent ?? '').join('\t'),
  ).join('\n')
  await navigator.clipboard.write([new ClipboardItem({
    'text/html': new Blob([copy.outerHTML], { type: 'text/html' }),
    'text/plain': new Blob([text], { type: 'text/plain' }),
  })])
}
