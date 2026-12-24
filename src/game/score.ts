import { splitPointsOf } from '../quiz/structure'
import type { Question } from '../quiz/types'
import type { Game, Standing } from './types'

/** O que a pontuação usa da partida: o laboratório monta só isto. */
export type Results = Pick<Game, 'quiz' | 'teams' | 'correct' | 'partial'>

/** Pontos que o time fez na pergunta: todos, os de uma das partes ou nenhum. */
export function questionScore(game: Pick<Game, 'correct' | 'partial'>, question: Question, teamId: string): number {
  if (game.correct[question.id]?.includes(teamId)) return question.points
  const part = game.partial[question.id]?.[teamId]
  return part ? (splitPointsOf(question)?.[part] ?? 0) : 0
}

/** Ordena por pontos (empate: ordem alfabética) e dá a posição; empates dividem a posição (1, 1, 3...). */
export function rank(rows: Standing[]): Standing[] {
  const sorted = [...rows].sort((a, b) => b.score - a.score || a.team.name.localeCompare(b.team.name, 'pt-BR'))
  const ranked: Standing[] = []
  sorted.forEach((row, index) => {
    const previous = ranked[index - 1]
    ranked.push({ ...row, position: previous && row.score === previous.score ? previous.position : index + 1 })
  })
  return ranked
}

export function standings(game: Results): Standing[] {
  const rows = game.teams.map((team) => {
    let score = 0
    let hits = 0
    const bySection = game.quiz.sections.map((section) => {
      let sectionScore = 0
      for (const question of section.questions) {
        sectionScore += questionScore(game, question, team.id)
        if (game.correct[question.id]?.includes(team.id)) hits += 1
      }
      score += sectionScore
      return sectionScore
    })
    return { team, score, hits, bySection, position: 0 }
  })
  return rank(rows)
}
