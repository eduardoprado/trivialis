/**
 * Tempo para responder, em segundos.
 * - 'inherit': usa o tempo do nível de cima (pergunta → seção → quiz).
 * - 'none': sem cronômetro.
 */
export type TimeLimit = number | 'inherit' | 'none'

export type MediaKind = 'image' | 'audio'

/** Imagem ou música da pergunta. O arquivo fica no IndexedDB (veja quiz/media.ts), com este id. */
export type QuestionMedia = {
  id: string
  kind: MediaKind
  /** Nome original do arquivo, para quem edita reconhecer. */
  name: string
}

type QuestionBase = {
  id: string
  text: string
  /** Enunciado na segunda língua (só usado com o quiz bilíngue). */
  translatedText: string
  points: number
  timeLimit: TimeLimit
  media: QuestionMedia | null
}

export type MultipleChoiceQuestion = QuestionBase & {
  kind: 'multiple'
  options: string[]
  /** Alternativas na segunda língua, na mesma ordem. Vazia = igual à original. */
  translatedOptions: string[]
  correctIndex: number
}

export type OpenQuestion = QuestionBase & {
  kind: 'open'
  answer: string
  /** Resposta na segunda língua. Vazia = igual à original. */
  translatedAnswer: string
}

/**
 * Pontuação por partes da pergunta de música: acertar só a música ou só o artista vale estes
 * pontos; acertar os dois vale `points` da pergunta. Desligada, os valores ficam guardados.
 */
export type SplitPoints = {
  enabled: boolean
  song: number
  artist: number
}

export const DEFAULT_SPLIT_POINTS: SplitPoints = { enabled: false, song: 1, artist: 1 }

/** De onde vem a música: um vídeo do YouTube (precisa de internet na hora) ou um arquivo de áudio. */
export type MusicSource = 'youtube' | 'file'

/**
 * "Qual é a música?": ao entrar na pergunta, o enunciado aparece e o trecho toca sozinho por
 * `clipDuration` segundos a partir de `clipStart`; depois começa o cronômetro. A resposta mostra
 * a capa e as informações da música.
 */
export type MusicQuestion = QuestionBase & {
  kind: 'music'
  splitPoints: SplitPoints
  source: MusicSource
  /** Link do vídeo, como foi colado. */
  youtubeUrl: string
  /** Arquivo de áudio, quando a fonte é 'file'. */
  audio: QuestionMedia | null
  /** Onde o trecho começa, em segundos. */
  clipStart: number
  /** Quanto tempo o trecho toca, em segundos. */
  clipDuration: number
  songTitle: string
  artist: string
  album: string
  year: string
  /** Capa do álbum. Sem ela, vale a miniatura do vídeo do YouTube. */
  cover: QuestionMedia | null
}

export type Question = MultipleChoiceQuestion | OpenQuestion | MusicQuestion

export type QuestionKind = Question['kind']

/** Seção temática (rodada) do quiz, como "Cinema" ou "Geografia". */
export type Section = {
  id: string
  title: string
  translatedTitle: string
  /** Texto opcional da tela do tema. */
  description: string
  translatedDescription: string
  timeLimit: TimeLimit
  questions: Question[]
}

/**
 * Revelação automática: ao entrar na pergunta aparece só o enunciado; depois de `questionDelay`
 * segundos surgem as alternativas, uma a cada `optionInterval` segundos, e então o cronômetro começa.
 */
export type AutoReveal = {
  enabled: boolean
  questionDelay: number
  optionInterval: number
}

export const DEFAULT_AUTO_REVEAL: AutoReveal = { enabled: false, questionDelay: 3, optionInterval: 1.5 }
export const MAX_REVEAL_DELAY = 30

export const LANGUAGES = {
  pt: 'Português',
  en: 'Inglês',
  es: 'Espanhol',
  fr: 'Francês',
  it: 'Italiano',
  de: 'Alemão',
} as const

export type Language = keyof typeof LANGUAGES

/**
 * Quiz bilíngue: quem cria escreve tudo nas duas línguas, e as telas mostram as duas juntas.
 * Desligar guarda as traduções; elas só deixam de aparecer.
 */
export type Languages = {
  bilingual: boolean
  primary: Language
  secondary: Language
}

export const DEFAULT_LANGUAGES: Languages = { bilingual: false, primary: 'pt', secondary: 'en' }

export type Quiz = {
  id: string
  title: string
  translatedTitle: string
  description: string
  translatedDescription: string
  languages: Languages
  /** Tempo padrão de todas as perguntas; o quiz não tem de quem herdar. */
  timeLimit: number | 'none'
  autoReveal: AutoReveal
  sections: Section[]
  createdAt: number
  updatedAt: number
}

export const MIN_OPTIONS = 2
export const MAX_OPTIONS = 6

export const DEFAULT_CLIP_DURATION = 15
export const MAX_CLIP_DURATION = 600
/** Com a revelação automática desligada, quanto o enunciado fica sozinho antes da música tocar. */
export const MUSIC_LEAD_SECONDS = 2

export const MIN_TIME = 5
export const MAX_TIME = 3600
export const TIME_PRESETS = [10, 15, 20, 30, 45, 60, 90, 120, 180, 300]
