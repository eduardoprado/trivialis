import { useEffect, useState } from 'react'
import { standings } from '../../game/score'
import { useGames } from '../../game/storage'
import type { Game } from '../../game/types'
import { useQuizzes } from '../../quiz/storage'
import { allQuestions, describeLimit, questionTimeLimit, sectionName } from '../../quiz/structure'
import Countdown from '../play/Countdown'
import { sequenceDone, sequenceFor, visibleOptions } from '../../game/sequence'
import { useNow } from '../../ui/useNow'

const LETTERS = 'ABCDEF'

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
      <Splash kicker="Em instantes" title={quiz.title} detail={quiz.description || 'A partida já vai começar.'} />
    ) : (
      <Splash kicker="Trivialis" title="Quiz não encontrado" detail="Abra a tela dos jogadores pela partida." />
    )
  } else if (game.finished) {
    content = <Ranking game={game} final />
  } else if (game.audienceView === 'scoreboard') {
    content = <Ranking game={game} final={false} />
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

function Splash({ kicker, title, detail }: { kicker: string; title: string; detail: string }) {
  return (
    <main className="ps-center">
      <p className="ps-kicker">{kicker}</p>
      <h1 className="ps-huge">{title}</h1>
      <p className="ps-detail">{detail}</p>
    </main>
  )
}

function SectionIntro({ game }: { game: Game }) {
  const { section, sectionIndex } = allQuestions(game.quiz)[game.current]
  const limits = new Set(section.questions.map((question) => questionTimeLimit(game.quiz, section, question)))
  const [only] = limits
  const timing = limits.size === 1 && only !== null ? ` · ${describeLimit(only)} por pergunta` : ''
  return (
    <main className="ps-center">
      <p className="ps-kicker">
        Seção {sectionIndex + 1} de {game.quiz.sections.length}
      </p>
      <h1 className="ps-huge">{sectionName(section, sectionIndex)}</h1>
      <p className="ps-detail">
        {section.questions.length} {section.questions.length === 1 ? 'pergunta' : 'perguntas'}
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

  return (
    <main className="ps-question">
      <header className="ps-bar">
        <span>
          {game.quiz.sections.length > 1 && <strong>{sectionName(section, sectionIndex)} · </strong>}
          Pergunta {game.current + 1} de {entries.length}
        </span>
        <span>
          {question.points} {question.points === 1 ? 'ponto' : 'pontos'}
        </span>
      </header>

      <h1 className="ps-question-text">{question.text}</h1>

      {question.kind === 'multiple' ? (
        <ol className="ps-options" data-count={question.options.length}>
          {question.options.map((option, index) => {
            const state = !revealed ? '' : index === question.correctIndex ? ' correct' : ' wrong'
            const hidden = index >= shown
            return (
              <li key={index} className={`ps-option${state}${hidden ? ' not-yet' : ''}`} aria-hidden={hidden}>
                <span className="letter">{LETTERS[index]}</span>
                <span>{option}</span>
              </li>
            )
          })}
        </ol>
      ) : revealed ? (
        <p className="ps-answer">
          <span>Resposta</span>
          <strong>{question.answer}</strong>
        </p>
      ) : ready ? (
        <p className="ps-hint">Escrevam a resposta!</p>
      ) : null}

      {limit !== null && !revealed && (sequence === null || timerStarted) && (
        <Countdown key={question.id} limit={limit} timer={timer} className="ps-countdown" />
      )}
    </main>
  )
}

function Ranking({ game, final }: { game: Game; final: boolean }) {
  const rows = standings(game)
  const leaders = rows.filter((row) => row.position === 1)
  const title = !final
    ? 'Placar'
    : rows.length > 1 && leaders.length === 1
      ? `${leaders[0].team.name} venceu!`
      : rows.length > 1
        ? 'Empate no topo!'
        : 'Resultado'
  return (
    <main className="ps-ranking">
      <p className="ps-kicker">{final ? 'Resultado final' : `Depois de ${game.current + (game.revealed ? 1 : 0)} de ${allQuestions(game.quiz).length} perguntas`}</p>
      <h1 className="ps-title">{title}</h1>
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
