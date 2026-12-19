import type { DragEventHandler, ReactNode } from 'react'

type Props = {
  id: string
  className: string
  selected: boolean
  locked: boolean
  onSelect: (id: string) => void
  onDragOver?: DragEventHandler<HTMLTableRowElement>
  onDrop?: DragEventHandler<HTMLTableRowElement>
  children: ReactNode
}

export default function TranscriptRow({ id, className, selected, locked, onSelect, onDragOver, onDrop, children }: Props) {
  function select(element: HTMLTableRowElement) {
    onSelect(id)
    if (!locked) requestAnimationFrame(() => {
      element.querySelector<HTMLElement>('[data-primary-editor]')?.focus({ preventScroll: true })
    })
  }

  return (
    <tr data-row-id={id} className={className} tabIndex={selected ? -1 : 0} aria-selected={selected}
      onClick={(event) => {
        if (!selected && event.target instanceof Element && !event.target.closest('button')) {
          select(event.currentTarget)
        }
      }} onKeyDown={(event) => {
        if (!selected && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          select(event.currentTarget)
        }
      }} onDragOver={onDragOver} onDrop={onDrop}>
      {children}
    </tr>
  )
}
