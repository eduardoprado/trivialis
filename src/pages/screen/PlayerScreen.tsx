import { useEffect, useState } from 'react'
import { standings } from '../../game/score'
import { useGames } from '../../game/storage'
import type { Game } from '../../game/types'
import { languageTag, SCREEN_WORDS, secondLanguage, translationOf } from '../../quiz/languages'
import { useQuizzes } from '../../quiz/storage'
import type { Language, Quiz } from '../../quiz/types'
import { allQuestions, describeLimit, musicAnswerLines, questionTimeLimit, sectionName, splitPointsOf } from '../../quiz/structure'
import Countdown from '../play/Countdown'
import FinalScreen from './FinalScreen'
import { musicWindow, sequenceDone, sequenceFor, visibleOptions } from '../../game/sequence'
import { useNow } from '../../ui/useNow'
import { useMediaUrl } from '../../quiz/media'
import type { MusicQuestion } from '../../quiz/types'
import { CoverImage } from '../../ui/cover'
import type { ScreenWords } from '../../quiz/languages'

const LETTERS = 'ABCDEF'

/** Línguas da tela: os textos fixos saem na primeira e, no quiz bilíngue, também na segunda. */
function screenLanguages(quiz: Quiz) {
  const second = secondLanguage(quiz)
  const primary: Language = second ? quiz.languages.primary : 'pt'
  return { second, words: SCREEN_WORDS[primary], words2: second ? SCREEN_WORDS[second] : null }
}

/** Texto na segunda língua, em outra cor. Não aparece se não há tradução ou se ela é igual à original. */
function Second({ lang, original, text, className = 'ps-second' }: { lang: Language | null; original: string; text: string; className?: string }) {
  const translated = lang ? translationOf(original, text) : null
  if (!lang || translated === null) return null
  return (
    <span className={className} lang={lang}>
      {translated}
    </span>
  )
}

/** Janela só de exibição para projetar ou compartilhar. Acompanha a tela de controle pelo armazenamento do navegador. */
export default function PlayerScreen({ quizId }: { quizId: string }) {
  const game = useGames()[quizId]
  const quiz = useQuizzes().find((item) => item.id === quizId)

  useEffect(() => {
    const previous = document.title
    document.title = 'Trivialis · tela dos jogadores'
    document.documentElement.classList.add('player-mode')
    return () => {
      document.title = previous
      document.documentElement.classList.remove('player-mode')
    }
  }, [])

  let content
  if (!game) {
    content = quiz ? (
      <Splash
        kicker="Em instantes"
        title={quiz.title}
        detail={quiz.description || 'A partida já vai começar.'}
        second={secondLanguage(quiz)}
        translatedTitle={quiz.translatedTitle}
        translatedDetail={quiz.description ? quiz.translatedDescription : ''}
      />
    ) : (
      <Splash kicker="Trivialis" title="Quiz não encontrado" detail="Abra a tela dos jogadores pela partida." />
    )
  } else if (game.finished) {
    content = <FinalScreen game={game} stage={game.podiumStage} />
  } else if (game.audienceView === 'scoreboard') {
    content = <Scoreboard game={game} />
  } else if (game.audienceView === 'section') {
    content = <SectionIntro game={game} />
  } else {
    content = <QuestionView game={game} />
  }

  return (
    <div className="player-screen">
      {content}
      <FullscreenButton />
    </div>
  )
}

function Splash({
  kicker,
  title,
  detail,
  second = null,
  translatedTitle = '',
  translatedDetail = '',
}: {
  kicker: string
  title: string
  detail: string
  second?: Language | null
  translatedTitle?: string
  translatedDetail?: string
}) {
  return (
    <main className="ps-center">
      <p className="ps-kicker">{kicker}</p>
      <h1 className="ps-huge">{title}</h1>
      <Second lang={second} original={title} text={translatedTitle} className="ps-huge-second" />
      <p className="ps-detail">
        {detail}
        <Second lang={second} original={detail} text={translatedDetail} className="ps-second ps-block" />
      </p>
    </main>
  )
}

function SectionIntro({ game }: { game: Game }) {
  const { section, sectionIndex } = allQuestions(game.quiz)[game.current]
  const limits = new Set(section.questions.map((question) => questionTimeLimit(game.quiz, section, question)))
  const [only] = limits
  const timing = limits.size === 1 && only !== null ? ` · ${describeLimit(only)} por pergunta` : ''
  const { second, words, words2 } = screenLanguages(game.quiz)
  const total = game.quiz.sections.length
  const count = section.questions.length
  const name = sectionName(section, sectionIndex)
  const description = section.description.trim()
  const translatedTitle = second && section.title.trim() ? translationOf(section.title, section.translatedTitle) : null
  const translatedDescription = second && description ? translationOf(description, section.translatedDescription) : null
  // Com descrição, cada língua ganha a sua coluna; só com o tema, a tradução fica embaixo.
  const sideBySide = description !== '' && (translatedTitle !== null || translatedDescription !== null)
  return (
    <main className={`ps-center ps-section${description.length > 220 ? ' long' : ''}`}>
      <p className="ps-kicker">
        {words.section(sectionIndex + 1, total)}
        {words2 && <span className="ps-second"> · {words2.section(sectionIndex + 1, total)}</span>}
      </p>
      {sideBySide ? (
        <div className="ps-section-columns">
          <div>
            <h1 className="ps-section-title">{name}</h1>
            <p className="ps-section-description">{description}</p>
          </div>
          <div className="ps-second" lang={second ?? undefined}>
            {/* Tema igual nas duas línguas se repete, para as colunas ficarem alinhadas. */}
            <p className="ps-section-title">{translatedTitle ?? name}</p>
            {translatedDescription && <p className="ps-section-description">{translatedDescription}</p>}
          </div>
        </div>
      ) : (
        <>
          <h1 className="ps-huge">{name}</h1>
          {translatedTitle && (
            <span className="ps-huge-second" lang={second ?? undefined}>
              {translatedTitle}
            </span>
          )}
          {description && <p className="ps-section-description">{description}</p>}
        </>
      )}
      <p className="ps-detail">
        {words.questions(count)}
        {words2 && <span className="ps-second"> · {words2.questions(count)}</span>}
        {timing}
      </p>
    </main>
  )
}

function QuestionView({ game }: { game: Game }) {
  const entries = allQuestions(game.quiz)
  const { question, section, sectionIndex } = entries[game.current]
  const limit = questionTimeLimit(game.quiz, section, question)
  const timer = game.timer?.questionId === question.id ? game.timer : null
  const { revealed } = game
  const sequence = revealed ? null : sequenceFor(game, question)
  const now = useNow(sequence !== null)
  const shown = revealed ? Infinity : visibleOptions(game.quiz, question, sequence, now)
  const ready = sequenceDone(game.quiz, question, sequence, now)
  // O cronômetro só aparece quando começa a contar (na revelação automática, depois das alternativas).
  const timerStarted = timer !== null && (timer.endsAt === null || timer.endsAt - now <= timer.remainingMs)
  const { second, words, words2 } = screenLanguages(game.quiz)
  const number = game.current + 1
  const split = splitPointsOf(question)
  const pointsText = (w: ScreenWords) => (split ? w.splitPoints(split.song, split.artist, question.points) : w.points(question.points))
  const translatedQuestion = second ? translationOf(question.text, question.translatedText) : null

  return (
    <main className={`ps-question${second ? ' bilingual' : ''}`}>
      <header className="ps-bar">
        <span>
          {game.quiz.sections.length > 1 && (
            <>
              <strong>{sectionName(section, sectionIndex)}</strong>
              {section.title.trim() && <Second lang={second} original={section.title} text={section.translatedTitle} className="ps-second ps-bar-second" />}
              {' · '}
            </>
          )}
          {words.question(number, entries.length)}
          {words2 && <span className="ps-second"> · {words2.question(number, entries.length)}</span>}
        </span>
        <span>
          {pointsText(words)}
          {words2 && <span className="ps-second"> · {pointsText(words2)}</span>}
        </span>
      </header>

      <div className="ps-question-texts">
        <h1 className="ps-question-text">{question.text}</h1>
        {second && translatedQuestion && (
          <p className="ps-question-translation" lang={second}>
            <span className="ps-lang" aria-hidden="true">
              {languageTag(second)}
            </span>
            {translatedQuestion}
          </p>
        )}
      </div>

      {question.media?.kind === 'image' && <QuestionImage key={question.media.id} id={question.media.id} name={question.media.name} />}
      {question.media?.kind === 'audio' && (
        <p className="ps-listen">
          <span className="ps-listen-icon" aria-hidden="true">
            ♪
          </span>
          {words.listen}
          {words2 && <span className="ps-second"> · {words2.listen}</span>}
        </p>
      )}

      {question.kind === 'music' && !revealed && (
        <MusicListen key={`listen-${question.id}`} window={musicWindow(game.quiz, question, sequence)} now={now} words={words} words2={words2} />
      )}

      {question.kind === 'music' ? (
        revealed ? (
          <MusicAnswer question={question} />
        ) : ready ? (
          <p className="ps-hint">
            {words.writeAnswer}
            {words2 && <span className="ps-second ps-block">{words2.writeAnswer}</span>}
          </p>
        ) : null
      ) : question.kind === 'multiple' ? (
        // A chave pela pergunta monta alternativas novas a cada pergunta: reaproveitar as da anterior
        // faria os textos novos aparecerem durante a transição de sumir.
        <ol key={`options-${question.id}`} className="ps-options" data-count={question.options.length}>
          {question.options.map((option, index) => {
            const state = !revealed ? '' : index === question.correctIndex ? ' correct' : ' wrong'
            const hidden = index >= shown
            return (
              <li key={index} className={`ps-option${state}${hidden ? ' not-yet' : ''}`} aria-hidden={hidden}>
                <span className="letter">{LETTERS[index]}</span>
                <span className="ps-option-texts">
                  <span>{option}</span>
                  <Second lang={second} original={option} text={question.translatedOptions[index] ?? ''} />
                </span>
              </li>
            )
          })}
        </ol>
      ) : revealed ? (
        <p className="ps-answer">
          <span>
            {words.answer}
            {words2 && ` · ${words2.answer}`}
          </span>
          <span className="ps-answer-texts">
            <strong>{question.answer}</strong>
            <Second lang={second} original={question.answer} text={question.translatedAnswer} className="ps-second ps-answer-second" />
          </span>
        </p>
      ) : ready ? (
        <p className="ps-hint">
          {words.writeAnswer}
          {words2 && <span className="ps-second ps-block">{words2.writeAnswer}</span>}
        </p>
      ) : null}

      {limit !== null && !revealed && (sequence === null || timerStarted) && (
        <Countdown key={question.id} limit={limit} timer={timer} className="ps-countdown" />
      )}
    </main>
  )
}

/** Placar no meio da partida. O final usa o pódio. */
function Scoreboard({ game }: { game: Game }) {
  const rows = standings(game)
  return (
    <main className="ps-ranking">
      <p className="ps-kicker">{`Depois de ${game.current + (game.revealed ? 1 : 0)} de ${allQuestions(game.quiz).length} perguntas`}</p>
      <h1 className="ps-title">Placar</h1>
      <ol>
        {rows.map((row) => (
          <li key={row.team.id} className={row.position === 1 ? 'leader' : undefined}>
            <span className="position">{row.position}º</span>
            <span className="team-name">{row.team.name}</span>
            <span className="score">{row.score}</span>
          </li>
        ))}
      </ol>
    </main>
  )
}

function FullscreenButton() {
  const [full, setFull] = useState(() => document.fullscreenElement !== null)

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  if (!document.fullscreenEnabled) return null

  function toggle() {
    const action = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    action.catch(() => {})
  }

  return (
    <button type="button" className="button ghost ps-fullscreen" onClick={toggle}>
      {full ? 'Sair da tela cheia' : 'Tela cheia'}
    </button>
  )
}

/** Imagem da pergunta, do maior tamanho que couber sem empurrar as alternativas para fora da tela. */
function QuestionImage({ id, name }: { id: string; name: string }) {
  const source = useMediaUrl(id)
  if (source.status !== 'ready') return null
  return (
    <div className="ps-media">
      <img src={source.url} alt={name} />
    </div>
  )
}

/** Durante o trecho da pergunta de música: o aviso para ouvir e quanto falta. */
function MusicListen({
  window,
  now,
  words,
  words2,
}: {
  window: { from: number; to: number } | null
  now: number
  words: ScreenWords
  words2: ScreenWords | null
}) {
  if (!window || now >= window.to) return null
  const playing = now >= window.from
  const progress = playing ? ((now - window.from) / (window.to - window.from)) * 100 : 0
  return (
    <div className={`ps-music${playing ? ' playing' : ''}`}>
      <p className="ps-listen">
        <span className="ps-listen-icon" aria-hidden="true">
          ♪
        </span>
        {words.listen}
        {words2 && <span className="ps-second"> · {words2.listen}</span>}
      </p>
      <div className="ps-music-progress" aria-hidden="true">
        <div style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

/** Resposta da pergunta de música: a capa e as informações. */
function MusicAnswer({ question }: { question: MusicQuestion }) {
  const { title, artist, details } = musicAnswerLines(question)
  return (
    <div className="ps-music-answer">
      <CoverImage question={question} />
      <div className="ps-music-info">
        {title && <strong>{title}</strong>}
        {artist && <span className="ps-music-artist">{artist}</span>}
        {details && <span className="ps-music-details">{details}</span>}
      </div>
    </div>
  )
}
