import { formatTimestamp } from '@/shared/lib/timestamp'
import { anchorOutOfBounds, type AnchorLimits } from '@/features/transcript/model/anchors'
import JumpToTimestamp from '../JumpToTimestamp'
import TimestampStepper from './TimestampStepper'

type Props = {
  timestamp: number
  rowNumber: number
  colSpan: number
  limits?: AnchorLimits
  locked: boolean
  selected: boolean
  onStep: (delta: number) => void
  onSeek?: (timestamp: number) => void
}

export default function AnchorCell({ timestamp, rowNumber, colSpan, limits, locked, selected, onStep, onSeek }: Props) {
  const invalid = !!limits && anchorOutOfBounds(timestamp, limits)

  return (
    <td colSpan={colSpan} className="anchor-cell">
      <div className="anchor-controls flex items-stretch gap-2 whitespace-nowrap">
        {onSeek && <JumpToTimestamp onJump={() => onSeek(timestamp)} />}
        {selected ? <TimestampStepper timestamp={timestamp} rowNumber={rowNumber} limits={limits}
          disabled={locked || !limits || limits.min > limits.max} invalid={invalid} onStep={onStep} /> : (
          <span className="anchor-value border border-transparent">{formatTimestamp(timestamp)}</span>
        )}
        {invalid && <span className="self-center text-xs text-amber-900">Check timestamp</span>}
      </div>
    </td>
  )
}
