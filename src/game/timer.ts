import type { TimerState } from './types'

/** Quanto falta, em ms. `now` vem de fora para a conta ser pura. */
export function remainingMs(timer: TimerState | null, limit: number, now: number): number {
  if (!timer) return limit * 1000
  if (timer.endsAt === null) return timer.remainingMs
  // Nunca mais do que havia ao dar a partida, mesmo com um `now` atrasado.
  return Math.max(0, Math.min(timer.remainingMs, timer.endsAt - now))
}

export function startTimer(questionId: string, timer: TimerState | null, limit: number): TimerState | null {
  const now = Date.now()
  const left = remainingMs(timer, limit, now)
  if (left <= 0) return timer
  return { questionId, remainingMs: left, endsAt: now + left }
}

export function pauseTimer(timer: TimerState | null, limit: number): TimerState | null {
  if (!timer || timer.endsAt === null) return timer
  return { ...timer, remainingMs: remainingMs(timer, limit, Date.now()), endsAt: null }
}

export function isRunning(timer: TimerState | null): boolean {
  return timer !== null && timer.endsAt !== null
}
