import type { Question, QuestionKind, Quiz, Section } from './types'
import { DEFAULT_AUTO_REVEAL, DEFAULT_CLIP_DURATION, DEFAULT_LANGUAGES, DEFAULT_SPLIT_POINTS } from './types'
import type { MusicQuestion } from './types'

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Campos próprios da pergunta de música, vazios. */
function musicFields(): Omit<MusicQuestion, 'id' | 'kind' | 'text' | 'translatedText' | 'points' | 'timeLimit' | 'media'> {
  return {
    splitPoints: { ...DEFAULT_SPLIT_POINTS },
    source: 'youtube',
    youtubeUrl: '',
    audio: null,
    clipStart: 0,
    clipDuration: DEFAULT_CLIP_DURATION,
    songTitle: '',
    artist: '',
    album: '',
    year: '',
    cover: null,
  }
}

export const DEFAULT_MUSIC_PROMPT = 'Preste atenção: qual é a música?'

export function createQuestion(kind: QuestionKind): Question {
  if (kind === 'music') {
    const base = { id: newId(), text: DEFAULT_MUSIC_PROMPT, translatedText: '', points: 1, timeLimit: 'inherit' as const, media: null }
    return { ...base, kind, ...musicFields() }
  }
  if (kind === 'multiple') {
    const options = ['', '', '', '']
    const base = { id: newId(), text: '', translatedText: '', points: 1, timeLimit: 'inherit' as const, media: null }
    return { ...base, kind, options, translatedOptions: [...options], correctIndex: 0 }
  }
  return { id: newId(), kind, text: '', translatedText: '', points: 1, timeLimit: 'inherit', media: null, answer: '', translatedAnswer: '' }
}

export function createSection(withQuestion = true): Section {
  return { id: newId(), title: '', translatedTitle: '', description: '', translatedDescription: '', timeLimit: 'inherit', questions: withQuestion ? [createQuestion('multiple')] : [] }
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
  if (kind === 'music') {
    // A pergunta de música tem fonte e capa próprias; a imagem ou música anexa não vale para ela.
    const text = question.text.trim() ? question.text : DEFAULT_MUSIC_PROMPT
    const songTitle = question.kind === 'open' ? question.answer : question.kind === 'multiple' ? (question.options[question.correctIndex] ?? '') : ''
    return { ...base, text, media: null, kind, ...musicFields(), songTitle }
  }
  if (question.kind === 'music') {
    // O texto padrão da música não faz sentido em outro tipo de pergunta.
    if (base.text === DEFAULT_MUSIC_PROMPT) base.text = ''
  }
  if (kind === 'open') {
    if (question.kind === 'music') return { ...base, kind, answer: question.songTitle, translatedAnswer: '' }
    if (question.kind !== 'multiple') return { ...base, kind, answer: '', translatedAnswer: '' }
    const answer = question.options[question.correctIndex] ?? ''
    const translatedAnswer = question.translatedOptions[question.correctIndex] ?? ''
    return { ...base, kind, answer, translatedAnswer }
  }
  const options = ['', '', '', '']
  const translatedOptions = ['', '', '', '']
  if (question.kind === 'music') {
    options[0] = question.songTitle
  } else if (question.kind === 'open') {
    options[0] = question.answer
    translatedOptions[0] = question.translatedAnswer
  }
  return { ...base, kind, options, translatedOptions, correctIndex: 0 }
}
