import type { Quiz } from '../quiz/types'

export type Team = {
  id: string
  name: string
}

/** Cronômetro da pergunta atual. Rodando: endsAt marca quando acaba. Pausado: endsAt é null. */
export type TimerState = {
  questionId: string
  remainingMs: number
  endsAt: number | null
}

/**
 * Revelação automática da pergunta atual. startedAt é quando o enunciado apareceu;
 * null quando ficou em espera (a tela dos jogadores saiu da pergunta antes do fim).
 */
export type RevealSequence = {
  questionId: string
  startedAt: number | null
}

/** O que a tela dos jogadores mostra durante a partida. */
export type AudienceView = 'question' | 'scoreboard' | 'section'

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
  timer: TimerState | null
  sequence: RevealSequence | null
  audienceView: AudienceView
  /** Na tela de controle, mostrar a resposta certa antes de revelar. */
  hostSeesAnswer: boolean
}

export type Standing = {
  team: Team
  score: number
  hits: number
  /** Pontos em cada seção, na ordem do quiz. */
  bySection: number[]
  position: number
}
