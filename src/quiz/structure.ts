import type { MusicQuestion, Question, Quiz, Section, SplitPoints } from './types'

export type QuestionEntry = {
  question: Question
  section: Section
  sectionIndex: number
}

/** Todas as perguntas na ordem do jogo, com a seção de cada uma. */
export function allQuestions(quiz: Quiz): QuestionEntry[] {
  return quiz.sections.flatMap((section, sectionIndex) =>
    section.questions.map((question) => ({ question, section, sectionIndex })),
  )
}

export function questionCount(quiz: Quiz): number {
  return quiz.sections.reduce((sum, section) => sum + section.questions.length, 0)
}

export function totalPoints(quiz: Quiz): number {
  return allQuestions(quiz).reduce((sum, { question }) => sum + (Number.isFinite(question.points) ? question.points : 0), 0)
}

/** A pontuação por partes da pergunta, ou null se ela só vale por inteiro. */
export function splitPointsOf(question: Question): SplitPoints | null {
  return question.kind === 'music' && question.splitPoints.enabled ? question.splitPoints : null
}

export function sectionName(section: Section, index: number): string {
  return section.title.trim() || `Seção ${index + 1}`
}

/**
 * A seção abre com a tela do tema? Só não abre quando não há o que mostrar: quiz de uma seção só,
 * sem tema nem descrição.
 */
export function hasSectionIntro(quiz: Quiz, section: Section): boolean {
  return quiz.sections.length > 1 || section.title.trim() !== '' || section.description.trim() !== ''
}

/** Tempo que vale para a seção: o dela ou o do quiz. Em segundos, ou null sem cronômetro. */
export function sectionTimeLimit(quiz: Quiz, section: Section): number | null {
  const limit = section.timeLimit === 'inherit' ? quiz.timeLimit : section.timeLimit
  return limit === 'none' ? null : limit
}

/** Tempo que vale para a pergunta: o dela, o da seção ou o do quiz. */
export function questionTimeLimit(quiz: Quiz, section: Section, question: Question): number | null {
  if (question.timeLimit === 'inherit') return sectionTimeLimit(quiz, section)
  return question.timeLimit === 'none' ? null : question.timeLimit
}

/** 45 → "45 s", 90 → "1 min 30 s", 120 → "2 min". */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  if (minutes === 0) return `${rest} s`
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`
}

/** Relógio do cronômetro: 75 → "1:15". */
export function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

export function describeLimit(limit: number | null): string {
  return limit === null ? 'sem cronômetro' : formatDuration(limit)
}

/** Linhas da resposta da pergunta de música, sem as vazias: música; artista; álbum · ano. */
export function musicAnswerLines(question: MusicQuestion): { title: string; artist: string; details: string } {
  const details = [question.album.trim(), question.year.trim()].filter(Boolean).join(' · ')
  return { title: question.songTitle.trim(), artist: question.artist.trim(), details }
}
