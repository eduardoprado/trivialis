import type { Game, Standing } from './types'

/** O que a pontuação usa da partida: o laboratório monta só isto. */
export type Results = Pick<Game, 'quiz' | 'teams' | 'correct'>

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
        if (game.correct[question.id]?.includes(team.id)) {
          sectionScore += question.points
          hits += 1
        }
      }
      score += sectionScore
      return sectionScore
    })
    return { team, score, hits, bySection, position: 0 }
  })
  return rank(rows)
}
