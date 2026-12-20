import { allQuestions, questionTimeLimit } from '../quiz/structure'
import type { Question, Quiz } from '../quiz/types'
import type { Game, RevealSequence } from './types'

/** Quanto dura a revelação da pergunta, em ms, do enunciado até o cronômetro começar. */
export function sequenceDurationMs(quiz: Quiz, question: Question): number {
  const { questionDelay, optionInterval } = quiz.autoReveal
  const options = question.kind === 'multiple' ? question.options.length : 0
  return (questionDelay + Math.max(0, options - 1) * optionInterval) * 1000
}

/** A revelação desta pergunta, se houver. */
export function sequenceFor(game: Game, question: Question): RevealSequence | null {
  return game.sequence?.questionId === question.id ? game.sequence : null
}

/**
 * Quantas alternativas os jogadores já veem. Sem revelação automática, todas.
 * Em espera (startedAt null), nenhuma.
 */
export function visibleOptions(quiz: Quiz, question: Question, sequence: RevealSequence | null, now: number): number {
  const total = question.kind === 'multiple' ? question.options.length : 0
  if (!sequence) return total
  if (sequence.startedAt === null) return 0
  const elapsed = (now - sequence.startedAt) / 1000 - quiz.autoReveal.questionDelay
  if (elapsed < 0) return 0
  const interval = quiz.autoReveal.optionInterval
  if (interval <= 0) return total
  return Math.min(total, Math.floor(elapsed / interval) + 1)
}

/** Se a revelação já terminou (ou não existe). */
export function sequenceDone(quiz: Quiz, question: Question, sequence: RevealSequence | null, now: number): boolean {
  if (!sequence) return true
  if (sequence.startedAt === null) return false
  return now - sequence.startedAt >= sequenceDurationMs(quiz, question)
}

/**
 * Estado ao entrar numa pergunta (ainda não revelada). Com revelação automática, o enunciado
 * aparece agora e o cronômetro já fica marcado para começar sozinho no fim da revelação.
 */
export function enterQuestion(game: Pick<Game, 'quiz'>, index: number, now = Date.now()): Partial<Game> {
  const { question, section } = allQuestions(game.quiz)[index]
  const base = { current: index, revealed: false, audienceView: 'question' as const }
  if (!game.quiz.autoReveal.enabled) return { ...base, timer: null, sequence: null }
  const limit = questionTimeLimit(game.quiz, section, question)
  const startsAt = now + sequenceDurationMs(game.quiz, question)
  return {
    ...base,
    sequence: { questionId: question.id, startedAt: now },
    timer: limit === null ? null : { questionId: question.id, remainingMs: limit * 1000, endsAt: startsAt + limit * 1000 },
  }
}

/** Pula para o fim da revelação: todas as alternativas na tela e o cronômetro começando agora. */
export function skipSequence(game: Game, question: Question, now = Date.now()): Partial<Game> {
  const sequence = sequenceFor(game, question)
  if (!sequence) return {}
  const timer = game.timer?.questionId === question.id ? game.timer : null
  return {
    sequence: { ...sequence, startedAt: now - sequenceDurationMs(game.quiz, question) },
    timer: timer ? { ...timer, endsAt: now + timer.remainingMs } : null,
  }
}
