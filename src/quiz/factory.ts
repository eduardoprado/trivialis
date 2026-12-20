import type { Question, QuestionKind, Quiz } from './types'

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createQuestion(kind: QuestionKind): Question {
  if (kind === 'multiple') {
    return { id: newId(), kind, text: '', points: 1, options: ['', '', '', ''], correctIndex: 0 }
  }
  return { id: newId(), kind, text: '', points: 1, answer: '' }
}

export function createQuiz(): Quiz {
  const now = Date.now()
  return {
    id: newId(),
    title: '',
    description: '',
    questions: [createQuestion('multiple')],
    createdAt: now,
    updatedAt: now,
  }
}

/** Troca o tipo da pergunta mantendo o enunciado, os pontos e o que der para aproveitar. */
export function changeQuestionKind(question: Question, kind: QuestionKind): Question {
  if (question.kind === kind) return question
  const base = { id: question.id, text: question.text, points: question.points }
  if (kind === 'open') {
    const answer = question.kind === 'multiple' ? (question.options[question.correctIndex] ?? '') : ''
    return { ...base, kind, answer }
  }
  const options = ['', '', '', '']
  if (question.kind === 'open') options[0] = question.answer
  return { ...base, kind, options, correctIndex: 0 }
}
