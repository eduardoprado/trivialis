export type MultipleChoiceQuestion = {
  id: string
  kind: 'multiple'
  text: string
  points: number
  options: string[]
  correctIndex: number
}

export type OpenQuestion = {
  id: string
  kind: 'open'
  text: string
  points: number
  answer: string
}

export type Question = MultipleChoiceQuestion | OpenQuestion

export type QuestionKind = Question['kind']

export type Quiz = {
  id: string
  title: string
  description: string
  questions: Question[]
  createdAt: number
  updatedAt: number
}

export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 6
