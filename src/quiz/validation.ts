import type { Question, Quiz } from './types'
import { MAX_OPTIONS, MIN_OPTIONS } from './types'

export function validateQuestion(question: Question): string[] {
  const problems: string[] = []
  if (!question.text.trim()) problems.push('Escreva o enunciado da pergunta.')
  if (!Number.isInteger(question.points) || question.points < 1) {
    problems.push('A pontuação precisa ser um número inteiro maior que zero.')
  }
  if (question.kind === 'multiple') {
    const filled = question.options.filter((option) => option.trim())
    if (question.options.length < MIN_OPTIONS || question.options.length > MAX_OPTIONS) {
      problems.push(`Use entre ${MIN_OPTIONS} e ${MAX_OPTIONS} alternativas.`)
    }
    if (filled.length !== question.options.length) problems.push('Preencha todas as alternativas.')
    const normalized = filled.map((option) => option.trim().toLowerCase())
    if (new Set(normalized).size !== normalized.length) problems.push('Há alternativas repetidas.')
    if (!question.options[question.correctIndex]?.trim()) {
      problems.push('Marque qual alternativa é a correta.')
    }
  } else if (!question.answer.trim()) {
    problems.push('Escreva a resposta esperada.')
  }
  return problems
}

export type QuizValidation = {
  quiz: string[]
  questions: Record<string, string[]>
  ok: boolean
}

export function validateQuiz(quiz: Quiz): QuizValidation {
  const quizProblems: string[] = []
  if (!quiz.title.trim()) quizProblems.push('Dê um título ao quiz.')
  if (quiz.questions.length === 0) quizProblems.push('Adicione pelo menos uma pergunta.')

  const questions: Record<string, string[]> = {}
  let ok = quizProblems.length === 0
  for (const question of quiz.questions) {
    const problems = validateQuestion(question)
    if (problems.length > 0) {
      questions[question.id] = problems
      ok = false
    }
  }
  return { quiz: quizProblems, questions, ok }
}
