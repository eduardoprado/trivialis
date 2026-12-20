import type { Game, Standing } from './types'

export function standings(game: Game): Standing[] {
  const rows = game.teams.map((team) => {
    let score = 0
    let hits = 0
    for (const question of game.quiz.questions) {
      if (game.correct[question.id]?.includes(team.id)) {
        score += question.points
        hits += 1
      }
    }
    return { team, score, hits, position: 0 }
  })
  rows.sort((a, b) => b.score - a.score || a.team.name.localeCompare(b.team.name, 'pt-BR'))
  // Empates dividem a mesma posição (1, 1, 3...).
  rows.forEach((row, index) => {
    row.position = index > 0 && row.score === rows[index - 1].score ? rows[index - 1].position : index + 1
  })
  return rows
}
