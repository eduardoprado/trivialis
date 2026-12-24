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

/** O que o time acertou quando não acertou tudo, na pergunta de música com pontuação por partes. */
export type PartialHit = 'song' | 'artist'

/** O que a tela dos jogadores mostra durante a partida. */
export type AudienceView = 'question' | 'scoreboard' | 'section'

export type Game = {
  /** Cópia do quiz no início da partida: editar o quiz depois não muda o jogo em andamento. */
  quiz: Quiz
  teams: Team[]
  current: number
  revealed: boolean
  /** Para cada pergunta, os ids dos times que acertaram (tudo, na pontuação por partes). */
  correct: Record<string, string[]>
  /** Para cada pergunta com pontuação por partes, os times que acertaram só uma delas. */
  partial: Record<string, Record<string, PartialHit>>
  finished: boolean
  /**
   * Revelação do pódio na tela dos jogadores, depois do fim: 0 é o suspense, e cada passo
   * mostra mais um degrau (3º, 2º, 1º) e, por fim, a classificação completa. Ver game/podium.ts.
   */
  podiumStage: number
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
