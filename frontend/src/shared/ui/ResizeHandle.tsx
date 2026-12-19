import { useRef } from 'react'

type Props = {
  axis: 'x' | 'y'
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  onReset?: () => void
  disabled?: boolean
  readValue?: () => number
}

export default function ResizeHandle({ axis, label, value, min, max, onChange, onReset, disabled, readValue }: Props) {
  const drag = useRef<{ pointerId: number; origin: number; value: number } | undefined>(undefined)
  const horizontal = axis === 'x'
  const resize = (next: number) => onChange(Math.max(min, Math.min(max, next)))
  return (
    <div role="separator" aria-label={label} aria-orientation={horizontal ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(value)} aria-valuemin={min} aria-valuemax={max} aria-disabled={disabled || undefined}
      aria-valuetext={readValue ? 'Automatic height' : undefined}
      className={`resize-handle resize-${axis}`} tabIndex={disabled ? -1 : 0} title={label}
      onDoubleClick={disabled ? undefined : onReset}
      onPointerDown={(event) => {
        if (disabled || event.button !== 0) return
        event.preventDefault()
        event.currentTarget.focus()
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { pointerId: event.pointerId, origin: horizontal ? event.clientX : event.clientY, value: readValue?.() ?? value }
      }}
      onPointerMove={(event) => {
        if (disabled || drag.current?.pointerId !== event.pointerId) return
        const point = horizontal ? event.clientX : event.clientY
        resize(drag.current.value + point - drag.current.origin)
      }}
      onLostPointerCapture={() => { drag.current = undefined }}
      onKeyDown={(event) => {
        if (disabled) return
        const step = horizontal ? 24 : 12
        if (event.key === (horizontal ? 'ArrowLeft' : 'ArrowUp')) resize((readValue?.() ?? value) - step)
        else if (event.key === (horizontal ? 'ArrowRight' : 'ArrowDown')) resize((readValue?.() ?? value) + step)
        else if (event.key === 'Home') (onReset ?? (() => resize(min)))()
        else if (event.key === 'End') resize(max)
        else return
        event.preventDefault()
      }}
    />
  )
}
