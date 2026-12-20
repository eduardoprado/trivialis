import type { Question, QuestionKind, Quiz, Section } from './types'
import { DEFAULT_AUTO_REVEAL, DEFAULT_LANGUAGES } from './types'

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createQuestion(kind: QuestionKind): Question {
  if (kind === 'multiple') {
    const options = ['', '', '', '']
    const base = { id: newId(), text: '', translatedText: '', points: 1, timeLimit: 'inherit' as const, media: null }
    return { ...base, kind, options, translatedOptions: [...options], correctIndex: 0 }
  }
  return { id: newId(), kind, text: '', translatedText: '', points: 1, timeLimit: 'inherit', media: null, answer: '', translatedAnswer: '' }
}

export function createSection(withQuestion = true): Section {
  return { id: newId(), title: '', translatedTitle: '', timeLimit: 'inherit', questions: withQuestion ? [createQuestion('multiple')] : [] }
}

export function createQuiz(): Quiz {
  const now = Date.now()
  return {
    id: newId(),
    title: '',
    translatedTitle: '',
    description: '',
    translatedDescription: '',
    languages: { ...DEFAULT_LANGUAGES },
    timeLimit: 'none',
    autoReveal: { ...DEFAULT_AUTO_REVEAL },
    sections: [createSection()],
    createdAt: now,
    updatedAt: now,
  }
}

/** Copia a pergunta com um id novo. */
export function duplicateQuestion(question: Question): Question {
  return { ...structuredClone(question), id: newId() }
}

/** Troca o tipo da pergunta mantendo o enunciado, os pontos, o tempo e o que der para aproveitar. */
export function changeQuestionKind(question: Question, kind: QuestionKind): Question {
  if (question.kind === kind) return question
  const base = {
    id: question.id,
    text: question.text,
    translatedText: question.translatedText,
    points: question.points,
    timeLimit: question.timeLimit,
    media: question.media,
  }
  if (kind === 'open') {
    if (question.kind !== 'multiple') return { ...base, kind, answer: '', translatedAnswer: '' }
    const answer = question.options[question.correctIndex] ?? ''
    const translatedAnswer = question.translatedOptions[question.correctIndex] ?? ''
    return { ...base, kind, answer, translatedAnswer }
  }
  const options = ['', '', '', '']
  const translatedOptions = ['', '', '', '']
  if (question.kind === 'open') {
    options[0] = question.answer
    translatedOptions[0] = question.translatedAnswer
  }
  return { ...base, kind, options, translatedOptions, correctIndex: 0 }
}
