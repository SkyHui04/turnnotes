import type { MouseEventHandler, ReactNode } from 'react'
import IconTooltip from './IconTooltip'

type Props = {
  label: string
  children: ReactNode
  onClick: () => void
  onMouseDown?: MouseEventHandler<HTMLButtonElement>
  disabled?: boolean
  danger?: boolean
  expanded?: boolean
  className?: string
}

export default function IconButton({ label, children, onClick, onMouseDown, disabled, danger, expanded, className }: Props) {
  const classes = ['icon-control', danger && 'danger-action', className].filter(Boolean).join(' ')
  return (
    <span className="icon-action">
      <button type="button" aria-label={label} aria-expanded={expanded} disabled={disabled} onClick={onClick} onMouseDown={onMouseDown}
        className={classes}>{children}</button>
      <IconTooltip label={label} />
    </span>
  )
}
