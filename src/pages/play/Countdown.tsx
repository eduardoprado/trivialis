import { useEffect, useRef, useState } from 'react'
import { isRunning, remainingMs } from '../../game/timer'
import type { TimerState } from '../../game/types'
import { formatClock } from '../../quiz/structure'
import { playTimeUp } from '../../ui/beep'

type Props = {
  /** Tempo total da pergunta, em segundos. */
  limit: number
  /** Estado guardado do cronômetro desta pergunta, ou null se ainda não começou. */
  timer: TimerState | null
  /** Sem controles, o cronômetro só é exibido (tela dos jogadores). */
  controls?: { onStart: () => void; onPause: () => void; onReset: () => void }
  /** Bipar ao terminar. Só uma das janelas deve bipar. */
  sound?: boolean
  className?: string
  /** Texto enquanto o cronômetro espera para começar sozinho. */
  pendingLabel?: string
}

export default function Countdown({ limit, timer, controls, sound = false, className = '', pendingLabel = 'Começa depois das alternativas' }: Props) {
  const running = isRunning(timer)
  const [now, setNow] = useState(() => Date.now())
  const beeped = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [running, timer])

  const left = remainingMs(timer, limit, now)
  // Marcado para começar sozinho (revelação automática): o fim está mais longe do que o tempo da pergunta.
  const pending = timer !== null && timer.endsAt !== null && timer.endsAt - now > timer.remainingMs
  const over = running && left <= 0
  const seconds = Math.ceil(left / 1000)

  // Bipa uma vez quando o tempo acaba com a tela aberta (não ao recarregar uma pergunta já esgotada).
  useEffect(() => {
    if (!over || !timer?.endsAt || beeped.current === timer.endsAt) return
    beeped.current = timer.endsAt
    if (sound && now - timer.endsAt < 2000) playTimeUp()
  }, [over, timer, now, sound])

  const fraction = Math.min(1, left / (limit * 1000))
  const state = over ? ' over' : pending ? ' pending' : seconds <= 5 && running ? ' urgent' : ''
  const status = over
    ? 'Tempo esgotado!'
    : pending
      ? pendingLabel
      : running
        ? 'Correndo'
        : timer
          ? 'Pausado'
          : 'Pronto para começar'

  return (
    <div className={`countdown${state} ${className}`} role="timer" aria-label="Cronômetro">
      <div className="countdown-main">
        <span className="countdown-clock" aria-live={over ? 'assertive' : 'off'}>
          {over ? '0:00' : formatClock(seconds)}
        </span>
        <span className="countdown-status">{status}</span>
      </div>
      <div className="countdown-bar" aria-hidden="true">
        <div style={{ width: `${fraction * 100}%` }} />
      </div>
      {controls && (
        <div className="actions compact">
          {!over &&
            (pending ? (
              <button type="button" className="button primary" onClick={controls.onStart}>
                Começar agora
              </button>
            ) : running ? (
              <button type="button" className="button" onClick={controls.onPause}>
                Pausar
              </button>
            ) : (
              <button type="button" className="button primary" onClick={controls.onStart}>
                {timer ? 'Continuar' : `Iniciar cronômetro`}
              </button>
            ))}
          {timer && (
            <button type="button" className="button ghost" onClick={controls.onReset}>
              Reiniciar
            </button>
          )}
        </div>
      )}
    </div>
  )
}
