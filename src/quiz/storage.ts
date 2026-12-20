import { useSyncExternalStore } from 'react'
import type { Question, Quiz } from './types'

const STORAGE_KEY = 'trivialis:quizzes:v1'

type Listener = () => void
const listeners = new Set<Listener>()
let cache: Quiz[] | null = null

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function parseQuestion(raw: unknown): Question | null {
  if (!raw || typeof raw !== 'object') return null
  const q = raw as Record<string, unknown>
  if (!isString(q.id) || !isString(q.text) || typeof q.points !== 'number') return null
  if (q.kind === 'multiple') {
    if (!Array.isArray(q.options) || !q.options.every(isString)) return null
    if (typeof q.correctIndex !== 'number') return null
    return { id: q.id, kind: 'multiple', text: q.text, points: q.points, options: q.options, correctIndex: q.correctIndex }
  }
  if (q.kind === 'open') {
    if (!isString(q.answer)) return null
    return { id: q.id, kind: 'open', text: q.text, points: q.points, answer: q.answer }
  }
  return null
}

export function parseQuiz(raw: unknown): Quiz | null {
  if (!raw || typeof raw !== 'object') return null
  const q = raw as Record<string, unknown>
  if (!isString(q.id) || !isString(q.title) || !Array.isArray(q.questions)) return null
  const questions = q.questions.map(parseQuestion)
  if (questions.some((question) => question === null)) return null
  return {
    id: q.id,
    title: q.title,
    description: isString(q.description) ? q.description : '',
    questions: questions as Question[],
    createdAt: typeof q.createdAt === 'number' ? q.createdAt : Date.now(),
    updatedAt: typeof q.updatedAt === 'number' ? q.updatedAt : Date.now(),
  }
}

function read(): Quiz[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return []
    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) return []
    return parsed.map(parseQuiz).filter((quiz): quiz is Quiz => quiz !== null)
  } catch {
    return []
  }
}

function getSnapshot(): Quiz[] {
  if (cache === null) cache = read()
  return cache
}

function write(quizzes: Quiz[]): void {
  cache = quizzes
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(quizzes))
  } catch {
    // Sem armazenamento (modo privado, cota cheia, iframe com sandbox): os dados ficam só na memória.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    // Mantém abas diferentes do navegador em sincronia.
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

export function useQuizzes(): Quiz[] {
  return useSyncExternalStore(subscribe, getSnapshot)
}

export function getQuiz(id: string): Quiz | undefined {
  return getSnapshot().find((quiz) => quiz.id === id)
}

export function saveQuiz(quiz: Quiz): void {
  const quizzes = getSnapshot()
  const saved = { ...quiz, updatedAt: Date.now() }
  const exists = quizzes.some((item) => item.id === quiz.id)
  write(exists ? quizzes.map((item) => (item.id === quiz.id ? saved : item)) : [...quizzes, saved])
}

export function deleteQuiz(id: string): void {
  write(getSnapshot().filter((quiz) => quiz.id !== id))
}
