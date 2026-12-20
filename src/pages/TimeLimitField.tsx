import { useId, useState } from 'react'
import { describeLimit, formatDuration } from '../quiz/structure'
import type { TimeLimit } from '../quiz/types'
import { MAX_TIME, MIN_TIME, TIME_PRESETS } from '../quiz/types'

type Props = {
  label: string
  value: TimeLimit
  onChange: (value: TimeLimit) => void
  /** Com isto, a opção "herdar" aparece, mostrando o tempo herdado (em segundos, ou null sem cronômetro). */
  inherited?: { from: string; limit: number | null }
}

const CUSTOM = 'custom'

export default function TimeLimitField({ label, value, onChange, inherited }: Props) {
  const id = useId()
  const [custom, setCustom] = useState(typeof value === 'number' && !TIME_PRESETS.includes(value))
  const selected = custom ? CUSTOM : String(value)

  function handleSelect(choice: string) {
    if (choice === CUSTOM) {
      setCustom(true)
      if (typeof value !== 'number') onChange(60)
      return
    }
    setCustom(false)
    onChange(choice === 'inherit' || choice === 'none' ? choice : Number(choice))
  }

  return (
    <div className="field time-field">
      <label htmlFor={id}>{label}</label>
      <div className="time-inputs">
        <select id={id} value={selected} onChange={(event) => handleSelect(event.target.value)}>
          {inherited && (
            <option value="inherit">
              {`Igual ${inherited.from} (${describeLimit(inherited.limit)})`}
            </option>
          )}
          <option value="none">Sem cronômetro</option>
          {TIME_PRESETS.map((seconds) => (
            <option key={seconds} value={seconds}>
              {formatDuration(seconds)}
            </option>
          ))}
          <option value={CUSTOM}>Outro tempo…</option>
        </select>
        {custom && (
          <label className="custom-seconds">
            <input
              type="number"
              min={MIN_TIME}
              max={MAX_TIME}
              step={1}
              value={typeof value === 'number' && !Number.isNaN(value) ? value : ''}
              aria-label={`${label}, em segundos`}
              onChange={(event) => onChange(event.target.valueAsNumber)}
            />
            <span>segundos</span>
          </label>
        )}
      </div>
    </div>
  )
}
