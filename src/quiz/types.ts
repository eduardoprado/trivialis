/**
 * Tempo para responder, em segundos.
 * - 'inherit': usa o tempo do nível de cima (pergunta → seção → quiz).
 * - 'none': sem cronômetro.
 */
export type TimeLimit = number | 'inherit' | 'none'

type QuestionBase = {
  id: string
  text: string
  points: number
  timeLimit: TimeLimit
}

export type MultipleChoiceQuestion = QuestionBase & {
  kind: 'multiple'
  options: string[]
  correctIndex: number
}

export type OpenQuestion = QuestionBase & {
  kind: 'open'
  answer: string
}

export type Question = MultipleChoiceQuestion | OpenQuestion

export type QuestionKind = Question['kind']

/** Seção temática (rodada) do quiz, como "Cinema" ou "Geografia". */
export type Section = {
  id: string
  title: string
  timeLimit: TimeLimit
  questions: Question[]
}

/**
 * Revelação automática: ao entrar na pergunta aparece só o enunciado; depois de `questionDelay`
 * segundos surgem as alternativas, uma a cada `optionInterval` segundos, e então o cronômetro começa.
 */
export type AutoReveal = {
  enabled: boolean
  questionDelay: number
  optionInterval: number
}

export const DEFAULT_AUTO_REVEAL: AutoReveal = { enabled: false, questionDelay: 3, optionInterval: 1.5 }
export const MAX_REVEAL_DELAY = 30

export type Quiz = {
  id: string
  title: string
  description: string
  /** Tempo padrão de todas as perguntas; o quiz não tem de quem herdar. */
  timeLimit: number | 'none'
  autoReveal: AutoReveal
  sections: Section[]
  createdAt: number
  updatedAt: number
}

export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 6

export const MIN_TIME = 5
export const MAX_TIME = 3600
export const TIME_PRESETS = [10, 15, 20, 30, 45, 60, 90, 120, 180, 300]
