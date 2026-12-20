import type { Quiz } from '../quiz/types'

export type Team = {
  id: string
  name: string
}

export type Game = {
  /** Cópia do quiz no início da partida: editar o quiz depois não muda o jogo em andamento. */
  quiz: Quiz
  teams: Team[]
  current: number
  revealed: boolean
  /** Para cada pergunta, os ids dos times que acertaram. */
  correct: Record<string, string[]>
  finished: boolean
  startedAt: number
}

export type Standing = {
  team: Team
  score: number
  hits: number
  position: number
}
