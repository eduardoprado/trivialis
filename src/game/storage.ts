import { useSyncExternalStore } from 'react'
import { parseQuiz } from '../quiz/storage'
import { questionCount } from '../quiz/structure'
import type { Game, PartialHit, Team, TimerState } from './types'

const STORAGE_KEY = 'trivialis:games:v1'

type Games = Record<string, Game>
const listeners = new Set<() => void>()
let cache: Games | null = null

function parseTeam(raw: unknown): Team | null {
  if (!raw || typeof raw !== 'object') return null
  const t = raw as Record<string, unknown>
  return typeof t.id === 'string' && typeof t.name === 'string' ? { id: t.id, name: t.name } : null
}

function parseTimer(raw: unknown): TimerState | null {
  if (!raw || typeof raw !== 'object') return null
  const t = raw as Record<string, unknown>
  if (typeof t.questionId !== 'string' || typeof t.remainingMs !== 'number') return null
  return { questionId: t.questionId, remainingMs: t.remainingMs, endsAt: typeof t.endsAt === 'number' ? t.endsAt : null }
}

function parseSequence(raw: unknown): Game['sequence'] {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  if (typeof s.questionId !== 'string') return null
  return { questionId: s.questionId, startedAt: typeof s.startedAt === 'number' ? s.startedAt : null }
}

/** Partidas salvas antes da pontuação por partes não têm este campo. */
function parsePartial(raw: unknown): Game['partial'] {
  const partial: Game['partial'] = {}
  if (!raw || typeof raw !== 'object') return partial
  for (const [questionId, teams] of Object.entries(raw)) {
    if (!teams || typeof teams !== 'object') continue
    const hits = Object.entries(teams).filter((entry): entry is [string, PartialHit] => entry[1] === 'song' || entry[1] === 'artist')
    partial[questionId] = Object.fromEntries(hits)
  }
  return partial
}

function parseGame(raw: unknown): Game | null {
  if (!raw || typeof raw !== 'object') return null
  const g = raw as Record<string, unknown>
  const quiz = parseQuiz(g.quiz)
  if (!quiz || questionCount(quiz) === 0 || !Array.isArray(g.teams)) return null
  const teams = g.teams.map(parseTeam)
  if (teams.length === 0 || teams.some((team) => team === null)) return null
  if (typeof g.current !== 'number' || !g.correct || typeof g.correct !== 'object') return null
  const correct: Record<string, string[]> = {}
  for (const [questionId, ids] of Object.entries(g.correct as Record<string, unknown>)) {
    if (Array.isArray(ids)) correct[questionId] = ids.filter((id): id is string => typeof id === 'string')
  }
  return {
    quiz,
    teams: teams as Team[],
    current: Math.min(Math.max(0, Math.floor(g.current)), questionCount(quiz) - 1),
    revealed: g.revealed === true,
    correct,
    partial: parsePartial(g.partial),
    finished: g.finished === true,
    podiumStage: typeof g.podiumStage === 'number' && g.podiumStage >= 0 ? Math.floor(g.podiumStage) : 0,
    startedAt: typeof g.startedAt === 'number' ? g.startedAt : Date.now(),
    timer: parseTimer(g.timer),
    sequence: parseSequence(g.sequence),
    audienceView: g.audienceView === 'scoreboard' || g.audienceView === 'section' ? g.audienceView : 'question',
    hostSeesAnswer: g.hostSeesAnswer !== false,
  }
}

function read(): Games {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (!parsed || typeof parsed !== 'object') return {}
    const games: Games = {}
    for (const [quizId, raw] of Object.entries(parsed as Record<string, unknown>)) {
      const game = parseGame(raw)
      if (game) games[quizId] = game
    }
    return games
  } catch {
    return {}
  }
}

function getSnapshot(): Games {
  if (cache === null) cache = read()
  return cache
}

function write(games: Games): void {
  cache = games
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(games))
  } catch {
    // Sem armazenamento (modo privado, cota cheia, iframe com sandbox): os dados ficam só na memória.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cache = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Partidas guardadas, uma por quiz. */
export function useGames(): Games {
  return useSyncExternalStore(subscribe, getSnapshot)
}

export function saveGame(game: Game): void {
  write({ ...getSnapshot(), [game.quiz.id]: game })
}

export function clearGame(quizId: string): void {
  const { [quizId]: _removed, ...rest } = getSnapshot()
  write(rest)
}
