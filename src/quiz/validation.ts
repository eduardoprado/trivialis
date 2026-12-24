import { languageName, secondLanguage } from './languages'
import type { Language, Question, Quiz, TimeLimit } from './types'
import { MAX_CLIP_DURATION, MAX_OPTIONS, MAX_REVEAL_DELAY, MAX_TIME, MIN_OPTIONS, MIN_TIME } from './types'
import { splitPointsOf } from './structure'
import { isYouTubeClipLink, parseYouTube } from './youtube'

export function validateTimeLimit(limit: TimeLimit): string | null {
  if (typeof limit !== 'number') return null
  if (!Number.isInteger(limit) || limit < MIN_TIME || limit > MAX_TIME) {
    return `O cronômetro precisa ter entre ${MIN_TIME} segundos e ${MAX_TIME / 60} minutos, em segundos inteiros.`
  }
  return null
}

/** `second`: a segunda língua do quiz bilíngue, que também precisa do enunciado. */
export function validateQuestion(question: Question, second: Language | null = null): string[] {
  const problems: string[] = []
  if (!question.text.trim()) problems.push('Escreva o enunciado da pergunta.')
  if (second && !question.translatedText.trim()) problems.push(`Escreva o enunciado em ${languageName(second)}.`)
  const split = splitPointsOf(question)
  const values = split ? [question.points, split.song, split.artist] : [question.points]
  if (values.some((value) => !Number.isInteger(value) || value < 1)) {
    problems.push('A pontuação precisa ser um número inteiro maior que zero.')
  } else if (split && question.points <= Math.max(split.song, split.artist)) {
    problems.push('Acertar a música e o artista precisa valer mais do que acertar só um deles.')
  }
  const time = validateTimeLimit(question.timeLimit)
  if (time) problems.push(time)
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
  } else if (question.kind === 'music') {
    if (question.source === 'youtube') {
      if (!question.youtubeUrl.trim()) problems.push('Cole o link do YouTube da música.')
      else if (isYouTubeClipLink(question.youtubeUrl)) {
        problems.push('Links de clipe do YouTube não servem: use o link do vídeo e marque o trecho aqui.')
      } else if (!parseYouTube(question.youtubeUrl)) problems.push('O link não parece ser de um vídeo do YouTube.')
    } else if (!question.audio) {
      problems.push('Escolha o arquivo de áudio da música.')
    }
    if (!Number.isFinite(question.clipStart) || question.clipStart < 0) problems.push('O início do trecho não pode ser negativo.')
    if (!Number.isInteger(question.clipDuration) || question.clipDuration < 1 || question.clipDuration > MAX_CLIP_DURATION) {
      problems.push(`O trecho precisa tocar entre 1 segundo e ${MAX_CLIP_DURATION / 60} minutos, em segundos inteiros.`)
    }
    if (split) {
      if (!question.songTitle.trim() || !question.artist.trim()) {
        problems.push('Para pontuar música e artista separados, preencha os dois na resposta.')
      }
    } else if (![question.songTitle, question.artist, question.album].some((value) => value.trim())) {
      problems.push('Preencha a resposta: pelo menos a música, o artista ou o álbum.')
    }
  } else if (!question.answer.trim()) {
    problems.push('Escreva a resposta esperada.')
  }
  return problems
}

export type QuizValidation = {
  quiz: string[]
  sections: Record<string, string[]>
  questions: Record<string, string[]>
  ok: boolean
}

export function validateQuiz(quiz: Quiz): QuizValidation {
  const quizProblems: string[] = []
  if (!quiz.title.trim()) quizProblems.push('Dê um título ao quiz.')
  if (quiz.sections.length === 0) quizProblems.push('Adicione pelo menos uma seção.')
  const second = secondLanguage(quiz)
  if (quiz.languages.bilingual && quiz.languages.primary === quiz.languages.secondary) {
    quizProblems.push('Escolha duas línguas diferentes para o quiz bilíngue.')
  }
  if (second && !quiz.translatedTitle.trim()) quizProblems.push(`Escreva o título em ${languageName(second)}.`)
  const quizTime = validateTimeLimit(quiz.timeLimit)
  if (quizTime) quizProblems.push(quizTime)
  for (const [value, label] of [
    [quiz.autoReveal.questionDelay, 'O tempo antes das alternativas'],
    [quiz.autoReveal.optionInterval, 'O tempo entre as alternativas'],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > MAX_REVEAL_DELAY) {
      quizProblems.push(`${label} precisa ficar entre 0 e ${MAX_REVEAL_DELAY} segundos (configurações avançadas).`)
    }
  }

  const sections: Record<string, string[]> = {}
  const questions: Record<string, string[]> = {}
  for (const section of quiz.sections) {
    const problems: string[] = []
    if (section.questions.length === 0) problems.push('Adicione pelo menos uma pergunta a esta seção, ou remova a seção.')
    if (second && section.title.trim() && !section.translatedTitle.trim()) {
      problems.push(`Escreva o tema da seção em ${languageName(second)}.`)
    }
    const time = validateTimeLimit(section.timeLimit)
    if (time) problems.push(time)
    if (problems.length > 0) sections[section.id] = problems
    for (const question of section.questions) {
      const questionProblems = validateQuestion(question, second)
      if (questionProblems.length > 0) questions[question.id] = questionProblems
    }
  }

  const ok = quizProblems.length === 0 && Object.keys(sections).length === 0 && Object.keys(questions).length === 0
  return { quiz: quizProblems, sections, questions, ok }
}
