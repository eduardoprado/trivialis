import type { Game, Standing } from './types'

export function standings(game: Game): Standing[] {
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
  rows.sort((a, b) => b.score - a.score || a.team.name.localeCompare(b.team.name, 'pt-BR'))
  // Empates dividem a mesma posição (1, 1, 3...).
  rows.forEach((row, index) => {
    row.position = index > 0 && row.score === rows[index - 1].score ? rows[index - 1].position : index + 1
  })
  return rows
}
