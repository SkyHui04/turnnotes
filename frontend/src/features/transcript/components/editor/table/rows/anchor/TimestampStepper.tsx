import { centiseconds, formatTimestamp } from '@/shared/lib/timestamp'
import type { AnchorLimits } from '@/features/transcript/model/anchors'

type Props = {
  timestamp: number
  rowNumber: number
  limits?: AnchorLimits
  disabled: boolean
  invalid: boolean
  onStep: (delta: number) => void
}

export default function TimestampStepper({ timestamp, rowNumber, limits, disabled, invalid, onStep }: Props) {
  const ticks = centiseconds(timestamp)
  const label = formatTimestamp(timestamp)

  return (
    <div className="anchor-stepper">
      <div role="spinbutton" tabIndex={disabled ? -1 : 0} className="anchor-value" data-primary-editor={!disabled || undefined}
        aria-label={`Timestamp anchor for row ${rowNumber}`} aria-valuenow={ticks / 100}
        aria-valuetext={label} aria-valuemin={limits && limits.min / 100}
        aria-valuemax={limits && Number.isFinite(limits.max) ? limits.max / 100 : undefined}
        aria-invalid={invalid || undefined} aria-disabled={disabled || undefined}
        title="Arrow keys: 0.01 s. Shift + arrows: 1 s. Page Up/Down: 1 minute."
        onKeyDown={(event) => {
          const step = event.shiftKey ? 100 : 1
          if (event.key === 'ArrowUp') onStep(step)
          else if (event.key === 'ArrowDown') onStep(-step)
          else if (event.key === 'PageUp') onStep(6000)
          else if (event.key === 'PageDown') onStep(-6000)
          else return
          event.preventDefault()
        }}>{label}</div>
      <button type="button" title="Decrease by 0.01 s (Shift: 1 s)" aria-label={`Decrease anchor for row ${rowNumber}`}
        disabled={disabled || !limits || ticks <= limits.min}
        onClick={(event) => onStep(event.shiftKey ? -100 : -1)}>−</button>
      <button type="button" title="Increase by 0.01 s (Shift: 1 s)" aria-label={`Increase anchor for row ${rowNumber}`}
        disabled={disabled || !limits || ticks >= limits.max}
        onClick={(event) => onStep(event.shiftKey ? 100 : 1)}>+</button>
    </div>
  )
}
