import { useSyncExternalStore } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'new-quiz' }
  | { name: 'edit-quiz'; id: string }
  | { name: 'play-quiz'; id: string }
  | { name: 'player-screen'; id: string }
  | { name: 'dev-podium' }
  | { name: 'not-found' }

function subscribe(listener: () => void): () => void {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

function getHash(): string {
  return window.location.hash
}

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  if (path === '/') return { name: 'home' }
  if (path === '/quizzes/new') return { name: 'new-quiz' }
  const edit = path.match(/^\/quizzes\/([^/]+)\/edit$/)
  if (edit) return { name: 'edit-quiz', id: decodeURIComponent(edit[1]) }
  const play = path.match(/^\/quizzes\/([^/]+)\/play$/)
  if (play) return { name: 'play-quiz', id: decodeURIComponent(play[1]) }
  const screen = path.match(/^\/quizzes\/([^/]+)\/screen$/)
  if (screen) return { name: 'player-screen', id: decodeURIComponent(screen[1]) }
  if (path === '/dev/podio' && import.meta.env.DEV) return { name: 'dev-podium' }
  return { name: 'not-found' }
}

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, getHash))
}

export const paths = {
  home: '#/',
  newQuiz: '#/quizzes/new',
  editQuiz: (id: string) => `#/quizzes/${encodeURIComponent(id)}/edit`,
  playQuiz: (id: string) => `#/quizzes/${encodeURIComponent(id)}/play`,
  playerScreen: (id: string) => `#/quizzes/${encodeURIComponent(id)}/screen`,
}

export function navigate(path: string): void {
  window.location.hash = path
}
