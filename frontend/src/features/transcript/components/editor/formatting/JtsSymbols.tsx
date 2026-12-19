const symbols = [
  ['↑', 'Pitch rise'], ['↓', 'Pitch fall'], ['→', 'Right arrow'], ['←', 'Left arrow'],
  ['↗', 'Rising intonation'], ['↘', 'Falling intonation'], ['£', 'Smiling voice'],
  ['°', 'Quiet speech'], ['¿', 'Inverted question mark'], ['~', 'Tilde'],
]

export default function JtsSymbols({ disabled, onInsert }: { disabled: boolean; onInsert: (symbol: string) => void }) {
  return (
    <fieldset id="jts-symbols" aria-label="JTS symbol palette" disabled={disabled}
      className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
      {symbols.map(([symbol, meaning]) => (
        <button key={symbol} type="button" title={meaning} aria-label={`${meaning}: ${symbol}`}
          className="min-w-9 px-2 py-1 font-mono" onClick={() => onInsert(symbol)}>{symbol}</button>
      ))}
    </fieldset>
  )
}
