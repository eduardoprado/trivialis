import type { Language, Quiz } from './types'
import { LANGUAGES } from './types'

/** A segunda língua do quiz, ou null se ele não é bilíngue. */
export function secondLanguage(quiz: Quiz): Language | null {
  const { bilingual, primary, secondary } = quiz.languages
  return bilingual && primary !== secondary ? secondary : null
}

/** "Inglês" → "inglês", para frases como "Escreva o enunciado em inglês." */
export function languageName(language: Language): string {
  return LANGUAGES[language].toLowerCase()
}

/** Sigla mostrada na etiqueta da língua: "PT", "EN". */
export function languageTag(language: Language): string {
  return language.toUpperCase()
}

/**
 * Texto que aparece na segunda língua, ou null se não há o que mostrar: tradução vazia ou igual
 * à original (como "Au" ou "1969"), que não precisa aparecer duas vezes.
 */
export function translationOf(original: string, translated: string): string | null {
  const text = translated.trim()
  if (!text || text.toLowerCase() === original.trim().toLowerCase()) return null
  return text
}

/** Textos fixos da tela dos jogadores, em cada língua que o quiz pode usar. */
export type ScreenWords = {
  question: (n: number, total: number) => string
  points: (n: number) => string
  /** Pontuação por partes da pergunta de música. */
  splitPoints: (song: number, artist: number, both: number) => string
  answer: string
  writeAnswer: string
  /** Aviso para ouvir a música da pergunta. */
  listen: string
  section: (n: number, total: number) => string
  questions: (n: number) => string
  winnersAre: string
  place: (n: number) => string
  champion: (count: number) => string
  finalResults: string
  statistics: string
  rankChart: string
  /** Rótulo curto do eixo: "P3". */
  questionShort: (n: number) => string
  sectionPoints: string
  hardest: string
  easiest: string
  teamsGotIt: (n: number, total: number) => string
  streak: string
  inARow: (n: number) => string
}

export const SCREEN_WORDS: Record<Language, ScreenWords> = {
  pt: {
    question: (n, total) => `Pergunta ${n} de ${total}`,
    points: (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`,
    splitPoints: (song, artist, both) => `Música: ${song} · Artista: ${artist} · Os dois: ${both}`,
    answer: 'Resposta',
    writeAnswer: 'Escrevam a resposta!',
    listen: 'Ouçam!',
    section: (n, total) => `Seção ${n} de ${total}`,
    questions: (n) => `${n} ${n === 1 ? 'pergunta' : 'perguntas'}`,
    winnersAre: 'E os vencedores são…',
    place: (n) => `${n}º lugar`,
    champion: (count) => (count > 1 ? 'Campeões!' : 'Campeão!'),
    finalResults: 'Classificação final',
    statistics: 'Estatísticas',
    rankChart: 'Posição depois de cada pergunta',
    questionShort: (n) => `P${n}`,
    sectionPoints: 'Pontos por seção',
    hardest: 'Pergunta mais difícil',
    easiest: 'Pergunta mais fácil',
    teamsGotIt: (n, total) => (n === 0 ? 'Nenhum time acertou' : `${n} de ${total} ${total === 1 ? 'time' : 'times'} ${n === 1 ? 'acertou' : 'acertaram'}`),
    streak: 'Maior sequência de acertos',
    inARow: (n) => `${n} seguidas`,
  },
  en: {
    question: (n, total) => `Question ${n} of ${total}`,
    points: (n) => `${n} ${n === 1 ? 'point' : 'points'}`,
    splitPoints: (song, artist, both) => `Song: ${song} · Artist: ${artist} · Both: ${both}`,
    answer: 'Answer',
    writeAnswer: 'Write down your answer!',
    listen: 'Listen!',
    section: (n, total) => `Round ${n} of ${total}`,
    questions: (n) => `${n} ${n === 1 ? 'question' : 'questions'}`,
    winnersAre: 'And the winners are…',
    place: (n) => `${n}${['st', 'nd', 'rd'][n - 1] ?? 'th'} place`,
    champion: (count) => (count > 1 ? 'Champions!' : 'Champion!'),
    finalResults: 'Final standings',
    statistics: 'Statistics',
    rankChart: 'Position after each question',
    questionShort: (n) => `Q${n}`,
    sectionPoints: 'Points by round',
    hardest: 'Hardest question',
    easiest: 'Easiest question',
    teamsGotIt: (n, total) => (n === 0 ? 'No team got it' : `${n} of ${total} ${total === 1 ? 'team' : 'teams'} got it`),
    streak: 'Longest streak',
    inARow: (n) => `${n} in a row`,
  },
  es: {
    question: (n, total) => `Pregunta ${n} de ${total}`,
    points: (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`,
    splitPoints: (song, artist, both) => `Canción: ${song} · Artista: ${artist} · Ambos: ${both}`,
    answer: 'Respuesta',
    writeAnswer: '¡Escriban la respuesta!',
    listen: '¡Escuchen!',
    section: (n, total) => `Ronda ${n} de ${total}`,
    questions: (n) => `${n} ${n === 1 ? 'pregunta' : 'preguntas'}`,
    winnersAre: 'Y los ganadores son…',
    place: (n) => `${n}.º puesto`,
    champion: (count) => (count > 1 ? '¡Campeones!' : '¡Campeón!'),
    finalResults: 'Clasificación final',
    statistics: 'Estadísticas',
    rankChart: 'Posición después de cada pregunta',
    questionShort: (n) => `P${n}`,
    sectionPoints: 'Puntos por ronda',
    hardest: 'Pregunta más difícil',
    easiest: 'Pregunta más fácil',
    teamsGotIt: (n, total) => (n === 0 ? 'Ningún equipo acertó' : `${n} de ${total} ${total === 1 ? 'equipo' : 'equipos'} ${n === 1 ? 'acertó' : 'acertaron'}`),
    streak: 'Racha más larga de aciertos',
    inARow: (n) => `${n} seguidas`,
  },
  fr: {
    question: (n, total) => `Question ${n} sur ${total}`,
    points: (n) => `${n} ${n === 1 ? 'point' : 'points'}`,
    splitPoints: (song, artist, both) => `Titre: ${song} · Artiste: ${artist} · Les deux: ${both}`,
    answer: 'Réponse',
    writeAnswer: 'Écrivez votre réponse !',
    listen: 'Écoutez !',
    section: (n, total) => `Manche ${n} sur ${total}`,
    questions: (n) => `${n} ${n === 1 ? 'question' : 'questions'}`,
    winnersAre: 'Et les gagnants sont…',
    place: (n) => (n === 1 ? '1re place' : `${n}e place`),
    champion: (count) => (count > 1 ? 'Champions !' : 'Champion !'),
    finalResults: 'Classement final',
    statistics: 'Statistiques',
    rankChart: 'Position après chaque question',
    questionShort: (n) => `Q${n}`,
    sectionPoints: 'Points par manche',
    hardest: 'Question la plus difficile',
    easiest: 'Question la plus facile',
    teamsGotIt: (n, total) => (n === 0 ? 'Aucune équipe n’a trouvé' : `${n} équipe${n === 1 ? '' : 's'} sur ${total} ${n === 1 ? 'a' : 'ont'} trouvé`),
    streak: 'Plus longue série',
    inARow: (n) => `${n} d’affilée`,
  },
  it: {
    question: (n, total) => `Domanda ${n} di ${total}`,
    points: (n) => `${n} ${n === 1 ? 'punto' : 'punti'}`,
    splitPoints: (song, artist, both) => `Canzone: ${song} · Artista: ${artist} · Entrambi: ${both}`,
    answer: 'Risposta',
    writeAnswer: 'Scrivete la risposta!',
    listen: 'Ascoltate!',
    section: (n, total) => `Round ${n} di ${total}`,
    questions: (n) => `${n} ${n === 1 ? 'domanda' : 'domande'}`,
    winnersAre: 'E i vincitori sono…',
    place: (n) => `${n}º posto`,
    champion: (count) => (count > 1 ? 'Campioni!' : 'Campione!'),
    finalResults: 'Classifica finale',
    statistics: 'Statistiche',
    rankChart: 'Posizione dopo ogni domanda',
    questionShort: (n) => `D${n}`,
    sectionPoints: 'Punti per round',
    hardest: 'Domanda più difficile',
    easiest: 'Domanda più facile',
    teamsGotIt: (n, total) => (n === 0 ? 'Nessuna squadra ha indovinato' : `${n} squadr${n === 1 ? 'a' : 'e'} su ${total} ${n === 1 ? 'ha' : 'hanno'} indovinato`),
    streak: 'Serie più lunga',
    inARow: (n) => `${n} di fila`,
  },
  de: {
    question: (n, total) => `Frage ${n} von ${total}`,
    points: (n) => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`,
    splitPoints: (song, artist, both) => `Titel: ${song} · Interpret: ${artist} · Beides: ${both}`,
    answer: 'Antwort',
    writeAnswer: 'Schreibt eure Antwort auf!',
    listen: 'Hört zu!',
    section: (n, total) => `Runde ${n} von ${total}`,
    questions: (n) => `${n} ${n === 1 ? 'Frage' : 'Fragen'}`,
    winnersAre: 'Und die Gewinner sind…',
    place: (n) => `${n}. Platz`,
    champion: () => 'Sieger!',
    finalResults: 'Endstand',
    statistics: 'Statistik',
    rankChart: 'Platz nach jeder Frage',
    questionShort: (n) => `F${n}`,
    sectionPoints: 'Punkte pro Runde',
    hardest: 'Schwerste Frage',
    easiest: 'Leichteste Frage',
    teamsGotIt: (n, total) => (n === 0 ? 'Kein Team richtig' : `${n} von ${total} Teams richtig`),
    streak: 'Längste Serie',
    inARow: (n) => `${n} in Folge`,
  },
}
