import { allQuestions, type QuestionEntry } from '../quiz/structure'
import { rank, type Results } from './score'
import type { Team } from './types'

/** Posição de cada time depois de cada pergunta, para o gráfico de linhas. */
export type RankPoint = { position: number; score: number }

/** Para cada time (na ordem da partida), um ponto por pergunta. */
export function rankTimeline(game: Results): RankPoint[][] {
  const entries = allQuestions(game.quiz)
  const scores = game.teams.map(() => 0)
  const timeline: RankPoint[][] = game.teams.map(() => [])
  for (const { question } of entries) {
    const hits = game.correct[question.id] ?? []
    game.teams.forEach((team, i) => {
      if (hits.includes(team.id)) scores[i] += question.points
    })
    const ranked = rank(game.teams.map((team, i) => ({ team, score: scores[i], hits: 0, bySection: [], position: 0 })))
    game.teams.forEach((team, i) => {
      const row = ranked.find((item) => item.team.id === team.id)!
      timeline[i].push({ position: row.position, score: scores[i] })
    })
  }
  return timeline
}

export type SectionScores = {
  sectionIndex: number
  /** Pontos possíveis na seção, a escala das barras. */
  max: number
  /** Do maior para o menor; `teamIndex` é a posição do time na partida (a cor dele). */
  rows: { teamIndex: number; team: Team; score: number }[]
}

export function sectionScores(game: Results): SectionScores[] {
  return game.quiz.sections.map((section, sectionIndex) => {
    const max = section.questions.reduce((sum, question) => sum + question.points, 0)
    const rows = game.teams
      .map((team, teamIndex) => ({
        teamIndex,
        team,
        score: section.questions.reduce(
          (sum, question) => sum + (game.correct[question.id]?.includes(team.id) ? question.points : 0),
          0,
        ),
      }))
      .sort((a, b) => b.score - a.score || a.teamIndex - b.teamIndex)
    return { sectionIndex, max, rows }
  })
}

export type QuestionHits = { entry: QuestionEntry; number: number; hits: number }

/**
 * Pergunta que menos times acertaram e a que mais acertaram. Empate na mais difícil: a que vale
 * mais pontos; na mais fácil: a que vale menos. null quando não há o que comparar (todas iguais).
 */
export function hardestAndEasiest(game: Results): { hardest: QuestionHits; easiest: QuestionHits } | null {
  const list = allQuestions(game.quiz).map((entry, i) => ({
    entry,
    number: i + 1,
    hits: game.correct[entry.question.id]?.length ?? 0,
  }))
  if (list.length < 2) return null
  const hardest = list.reduce((best, item) =>
    item.hits < best.hits || (item.hits === best.hits && item.entry.question.points > best.entry.question.points) ? item : best,
  )
  const easiest = list.reduce((best, item) =>
    item.hits > best.hits || (item.hits === best.hits && item.entry.question.points < best.entry.question.points) ? item : best,
  )
  return hardest.hits === easiest.hits ? null : { hardest, easiest }
}

/** Maior sequência de acertos seguidos; com empate, todos os times que chegaram nela. */
export function longestStreak(game: Results): { teams: Team[]; length: number } | null {
  const entries = allQuestions(game.quiz)
  let length = 0
  let teams: Team[] = []
  for (const team of game.teams) {
    let best = 0
    let current = 0
    for (const { question } of entries) {
      current = game.correct[question.id]?.includes(team.id) ? current + 1 : 0
      best = Math.max(best, current)
    }
    if (best > length) {
      length = best
      teams = [team]
    } else if (best === length && best > 0) {
      teams.push(team)
    }
  }
  return length > 1 ? { teams, length } : null
}
