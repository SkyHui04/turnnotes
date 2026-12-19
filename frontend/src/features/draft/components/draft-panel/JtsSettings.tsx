import { useState } from 'react'
import type { JtsConfig } from '@/types/schema'

const configFields: { key: keyof JtsConfig; label: string; defaultValue: number; step: number; min?: number }[] = [
  { key: 'fast_pace_scaler', label: 'Fast pace scaler', defaultValue: 0.5, step: 0.05, min: 0 },
  { key: 'slow_pace_scaler', label: 'Slow pace scaler', defaultValue: 1.5, step: 0.1, min: 0 },
  { key: 'slower_pace_scaler', label: 'Slower pace scaler', defaultValue: 2, step: 0.1, min: 0 },
  { key: 'small_pause', label: 'Short pause (s)', defaultValue: 0.08, step: 0.01, min: 0 },
  { key: 'long_pause', label: 'Long pause (s)', defaultValue: 0.2, step: 0.05, min: 0 },
  { key: 'uncertainty_threshold', label: 'Uncertainty threshold', defaultValue: 0.025, step: 0.025, min: 0 },
]

export default function JtsSettings({ config, onChange }: { config?: JtsConfig | null; onChange: (config: JtsConfig) => void }) {
  const [clearedField, setClearedField] = useState<keyof JtsConfig>()

  return (
    <details>
      <summary>Advanced Jeffersonian settings</summary>
      <p className="my-2">Clear a field to restore its default.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {configFields.map(({ key, label, defaultValue, step, min }) => (
          <label key={key} className="grid gap-1">{label}
            <input type="number" step={step} min={min}
              value={clearedField === key ? '' : config?.[key] ?? defaultValue}
              onBlur={() => setClearedField(undefined)}
              onChange={(event) => {
                const input = event.currentTarget
                if (input.validity.badInput || input.validity.rangeUnderflow) return

                const isEmpty = input.value === ''
                setClearedField(isEmpty ? key : undefined)
                onChange({ ...config, [key]: isEmpty ? undefined : input.valueAsNumber })
              }} />
          </label>
        ))}
      </div>
    </details>
  )
}
