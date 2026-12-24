import { allQuestions, hasSectionIntro, questionTimeLimit } from '../quiz/structure'
import type { Question, Quiz } from '../quiz/types'
import { MUSIC_LEAD_SECONDS } from '../quiz/types'
import type { Game, RevealSequence } from './types'

/**
 * Na pergunta de música, quanto o enunciado fica sozinho antes do trecho tocar: o mesmo tempo da
 * revelação automática, se estiver ligada.
 */
export function musicLeadSeconds(quiz: Quiz): number {
  return quiz.autoReveal.enabled ? quiz.autoReveal.questionDelay : MUSIC_LEAD_SECONDS
}

/** A revelação desta pergunta acontece sozinha? A de música sempre: o trecho toca ao entrar nela. */
export function hasSequence(quiz: Quiz, question: Question): boolean {
  return question.kind === 'music' || quiz.autoReveal.enabled
}

/** Quanto dura a revelação da pergunta, em ms, do enunciado até o cronômetro começar. */
export function sequenceDurationMs(quiz: Quiz, question: Question): number {
  if (question.kind === 'music') return (musicLeadSeconds(quiz) + question.clipDuration) * 1000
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

/**
 * Quando o trecho da música toca (ms do relógio), ou null se não for tocar: pergunta de outro tipo,
 * sem revelação em andamento ou revelação em espera.
 */
export function musicWindow(quiz: Quiz, question: Question, sequence: RevealSequence | null): { from: number; to: number } | null {
  if (question.kind !== 'music' || !sequence || sequence.startedAt === null) return null
  const from = sequence.startedAt + musicLeadSeconds(quiz) * 1000
  return { from, to: from + question.clipDuration * 1000 }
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
  if (!hasSequence(game.quiz, question)) return { ...base, timer: null, sequence: null }
  const limit = questionTimeLimit(game.quiz, section, question)
  const startsAt = now + sequenceDurationMs(game.quiz, question)
  return {
    ...base,
    sequence: { questionId: question.id, startedAt: now },
    timer: limit === null ? null : { questionId: question.id, remainingMs: limit * 1000, endsAt: startsAt + limit * 1000 },
  }
}

/** Estado na tela do tema da seção: a pergunta espera, com revelação e cronômetro parados. */
export function enterSection(game: Pick<Game, 'quiz'>, index: number): Partial<Game> {
  const { question } = allQuestions(game.quiz)[index]
  return {
    current: index,
    revealed: false,
    audienceView: 'section',
    timer: null,
    sequence: hasSequence(game.quiz, question) ? { questionId: question.id, startedAt: null } : null,
  }
}

/** A tela do tema vem antes desta pergunta? Sim, na primeira de cada seção. */
export function opensSection(quiz: Quiz, index: number): boolean {
  const entries = allQuestions(quiz)
  const { section, sectionIndex } = entries[index]
  return (index === 0 || entries[index - 1].sectionIndex !== sectionIndex) && hasSectionIntro(quiz, section)
}

/** Avança para a pergunta, passando antes pela tela do tema quando ela abre uma seção. */
export function advanceTo(game: Pick<Game, 'quiz'>, index: number): Partial<Game> {
  return opensSection(game.quiz, index) ? enterSection(game, index) : enterQuestion(game, index)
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
