import { useSyncExternalStore } from 'react'
import type { AutoReveal, Language, Languages, Question, QuestionMedia, Quiz, Section, SplitPoints, TimeLimit } from './types'
import { DEFAULT_AUTO_REVEAL, DEFAULT_CLIP_DURATION, DEFAULT_LANGUAGES, DEFAULT_SPLIT_POINTS, LANGUAGES } from './types'

const STORAGE_KEY = 'trivialis:quizzes:v1'

type Listener = () => void
const listeners = new Set<Listener>()
let cache: Quiz[] | null = null

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function parseTimeLimit(raw: unknown): TimeLimit {
  if (raw === 'none') return 'none'
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw)
  return 'inherit'
}

function stringOr(raw: unknown): string {
  return isString(raw) ? raw : ''
}

/** Traduções das alternativas sempre com o mesmo tamanho da lista original. */
function parseTranslatedOptions(raw: unknown, length: number): string[] {
  const list = Array.isArray(raw) ? raw : []
  return Array.from({ length }, (_, i) => stringOr(list[i]))
}

function parseLanguage(raw: unknown, fallback: Language): Language {
  return isString(raw) && raw in LANGUAGES ? (raw as Language) : fallback
}

function parseLanguages(raw: unknown): Languages {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LANGUAGES }
  const l = raw as Record<string, unknown>
  return {
    bilingual: l.bilingual === true,
    primary: parseLanguage(l.primary, DEFAULT_LANGUAGES.primary),
    secondary: parseLanguage(l.secondary, DEFAULT_LANGUAGES.secondary),
  }
}

function parseMedia(raw: unknown): QuestionMedia | null {
  if (!raw || typeof raw !== 'object') return null
  const m = raw as Record<string, unknown>
  if (!isString(m.id) || (m.kind !== 'image' && m.kind !== 'audio')) return null
  return { id: m.id, kind: m.kind, name: stringOr(m.name) }
}

/** Quizzes salvos antes da pontuação por partes não têm este campo: ela fica desligada. */
function parseSplitPoints(raw: unknown): SplitPoints {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SPLIT_POINTS }
  const s = raw as Record<string, unknown>
  return {
    enabled: s.enabled === true,
    song: typeof s.song === 'number' ? s.song : DEFAULT_SPLIT_POINTS.song,
    artist: typeof s.artist === 'number' ? s.artist : DEFAULT_SPLIT_POINTS.artist,
  }
}

function parseQuestion(raw: unknown): Question | null {
  if (!raw || typeof raw !== 'object') return null
  const q = raw as Record<string, unknown>
  if (!isString(q.id) || !isString(q.text) || typeof q.points !== 'number') return null
  const base = {
    id: q.id,
    text: q.text,
    translatedText: stringOr(q.translatedText),
    points: q.points,
    timeLimit: parseTimeLimit(q.timeLimit),
    media: parseMedia(q.media),
  }
  if (q.kind === 'multiple') {
    if (!Array.isArray(q.options) || !q.options.every(isString)) return null
    if (typeof q.correctIndex !== 'number') return null
    const translatedOptions = parseTranslatedOptions(q.translatedOptions, q.options.length)
    return { ...base, kind: 'multiple', options: q.options, translatedOptions, correctIndex: q.correctIndex }
  }
  if (q.kind === 'open') {
    if (!isString(q.answer)) return null
    return { ...base, kind: 'open', answer: q.answer, translatedAnswer: stringOr(q.translatedAnswer) }
  }
  if (q.kind === 'music') {
    const clipStart = typeof q.clipStart === 'number' && Number.isFinite(q.clipStart) && q.clipStart >= 0 ? q.clipStart : 0
    const clipDuration = typeof q.clipDuration === 'number' && Number.isFinite(q.clipDuration) ? q.clipDuration : DEFAULT_CLIP_DURATION
    return {
      ...base,
      media: null,
      kind: 'music',
      splitPoints: parseSplitPoints(q.splitPoints),
      source: q.source === 'file' ? 'file' : 'youtube',
      youtubeUrl: stringOr(q.youtubeUrl),
      audio: parseMedia(q.audio),
      clipStart,
      clipDuration,
      songTitle: stringOr(q.songTitle),
      artist: stringOr(q.artist),
      album: stringOr(q.album),
      year: stringOr(q.year),
      cover: parseMedia(q.cover),
    }
  }
  return null
}

function parseQuestions(raw: unknown): Question[] | null {
  if (!Array.isArray(raw)) return null
  const questions = raw.map(parseQuestion)
  return questions.some((question) => question === null) ? null : (questions as Question[])
}

function parseSection(raw: unknown): Section | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  const questions = parseQuestions(s.questions)
  if (!isString(s.id) || !questions) return null
  return {
    id: s.id,
    title: stringOr(s.title),
    translatedTitle: stringOr(s.translatedTitle),
    description: stringOr(s.description),
    translatedDescription: stringOr(s.translatedDescription),
    timeLimit: parseTimeLimit(s.timeLimit),
    questions,
  }
}

function parseDelay(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : fallback
}

function parseAutoReveal(raw: unknown): AutoReveal {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AUTO_REVEAL }
  const a = raw as Record<string, unknown>
  return {
    enabled: a.enabled === true,
    questionDelay: parseDelay(a.questionDelay, DEFAULT_AUTO_REVEAL.questionDelay),
    optionInterval: parseDelay(a.optionInterval, DEFAULT_AUTO_REVEAL.optionInterval),
  }
}

export function parseQuiz(raw: unknown): Quiz | null {
  if (!raw || typeof raw !== 'object') return null
  const q = raw as Record<string, unknown>
  if (!isString(q.id) || !isString(q.title)) return null

  let sections: Section[]
  if (Array.isArray(q.sections)) {
    const parsed = q.sections.map(parseSection)
    if (parsed.some((section) => section === null)) return null
    sections = parsed as Section[]
  } else {
    // Quizzes salvos antes das seções tinham só uma lista de perguntas: viram uma seção sem título.
    const questions = parseQuestions(q.questions)
    if (!questions) return null
    sections = [{ id: `${q.id}-s1`, title: '', translatedTitle: '', description: '', translatedDescription: '', timeLimit: 'inherit', questions }]
  }

  const quizLimit = parseTimeLimit(q.timeLimit)
  return {
    id: q.id,
    title: q.title,
    translatedTitle: stringOr(q.translatedTitle),
    description: stringOr(q.description),
    translatedDescription: stringOr(q.translatedDescription),
    languages: parseLanguages(q.languages),
    timeLimit: quizLimit === 'inherit' ? 'none' : quizLimit,
    autoReveal: parseAutoReveal(q.autoReveal),
    sections,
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
