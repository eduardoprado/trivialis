import { useEffect } from 'react'
import { clearGame, saveGame } from '../../game/storage'
import type { Game } from '../../game/types'
import { navigate, paths } from '../../router'
import { askConfirm } from '../../ui/confirm'
import { allQuestions, describeLimit, questionTimeLimit, sectionName } from '../../quiz/structure'
import { unlockAudio } from '../../ui/beep'
import { isRunning, pauseTimer as pause, startTimer as start } from '../../game/timer'
import Countdown from './Countdown'
import AudiencePanel from './AudiencePanel'
import Scoreboard from './Scoreboard'

const LETTERS = 'ABCDEF'

export default function GameQuestion({ game }: { game: Game }) {
  const { quiz, current, revealed } = game
  const entries = allQuestions(quiz)
  const { question, section, sectionIndex } = entries[current]
  const isLast = current === entries.length - 1
  const hitIds = game.correct[question.id] ?? []
  const limit = questionTimeLimit(quiz, section, question)
  const timer = game.timer?.questionId === question.id ? game.timer : null
  const firstOfSection = current === 0 || entries[current - 1].sectionIndex !== sectionIndex
  const next = entries[current + 1]

  function update(patch: Partial<Game>) {
    saveGame({ ...game, ...patch })
  }

  // Avançar ou voltar sempre leva a tela dos jogadores de volta para a pergunta.
  function forward() {
    if (!revealed) update({ revealed: true, timer: pausedTimer(), audienceView: 'question' })
    else if (isLast) update({ finished: true, timer: null, audienceView: 'question' })
    else update({ current: current + 1, revealed: false, timer: null, audienceView: 'question' })
  }

  function back() {
    if (revealed) update({ revealed: false, audienceView: 'question' })
    // Voltar para uma pergunta já jogada mostra a resposta, para dar para corrigir quem acertou.
    else if (current > 0) update({ current: current - 1, revealed: true, timer: null, audienceView: 'question' })
  }

  /** Ao revelar a resposta, o cronômetro para onde está. */
  function pausedTimer() {
    return limit === null ? timer : pause(timer, limit)
  }

  function startTimer() {
    if (limit === null) return
    unlockAudio()
    update({ timer: start(question.id, timer, limit), audienceView: 'question' })
  }

  function pauseTimer() {
    update({ timer: pausedTimer() })
  }

  function toggleTimer() {
    if (isRunning(timer)) pauseTimer()
    else startTimer()
  }

  function toggleHit(teamId: string) {
    const next = hitIds.includes(teamId) ? hitIds.filter((id) => id !== teamId) : [...hitIds, teamId]
    update({ correct: { ...game.correct, [question.id]: next } })
  }

  async function handleEnd() {
    if (await askConfirm('Encerrar a partida? O placar será perdido.', 'Encerrar')) {
      clearGame(quiz.id)
      navigate(paths.home)
    }
  }

  // Atalhos para quem apresenta: → avança, ← volta.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select')) return
      if (event.key === ' ') {
        // Espaço num botão aperta o botão; fora deles, liga e pausa o cronômetro.
        if (target?.closest('button, a') || revealed || limit === null) return
        toggleTimer()
      } else if (event.key === 'ArrowRight') forward()
      else if (event.key === 'ArrowLeft') back()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const forwardLabel = !revealed ? 'Revelar resposta' : isLast ? 'Ver resultado' : 'Próxima pergunta'
  const progress = ((current + (revealed ? 1 : 0)) / entries.length) * 100

  return (
    <main className="page play">
      <header className="play-header">
        <a className="back" href={paths.home}>
          ← Meus quizzes
        </a>
        <span className="muted play-title">{quiz.title}</span>
        <button type="button" className="button ghost danger" onClick={handleEnd}>
          Encerrar partida
        </button>
      </header>
      <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${progress}%` }} />
      </div>

      <div className="play-layout">
        <section className="card stage" aria-live="polite">
          {quiz.sections.length > 1 && (
            <p className={`section-label${firstOfSection && !revealed ? ' new' : ''}`}>
              {firstOfSection && !revealed ? 'Nova seção: ' : ''}
              {sectionName(section, sectionIndex)}
            </p>
          )}
          <p className="question-count">
            Pergunta {current + 1} de {entries.length} · {question.points} {question.points === 1 ? 'ponto' : 'pontos'}
            {limit !== null && ` · ${describeLimit(limit)}`}
          </p>
          <h1 className="question-text">{question.text}</h1>

          {question.kind === 'multiple' ? (
            <ol className="answer-options">
              {question.options.map((option, index) => {
                const isCorrect = index === question.correctIndex
                const state = revealed ? (isCorrect ? ' correct' : ' wrong') : isCorrect && game.hostSeesAnswer ? ' peek' : ''
                return (
                  <li key={index} className={`answer-option${state}`}>
                    <span className="letter">{LETTERS[index]}</span>
                    <span>{option}</span>
                    {!revealed && isCorrect && game.hostSeesAnswer && <span className="peek-tag">correta</span>}
                    {revealed && isCorrect && <span className="sr-only"> (correta)</span>}
                  </li>
                )
              })}
            </ol>
          ) : revealed ? (
            <p className="open-answer">
              <span className="muted">Resposta:</span> <strong>{question.answer}</strong>
            </p>
          ) : game.hostSeesAnswer ? (
            <p className="open-answer peek">
              <span className="muted">Resposta (ainda não revelada):</span> <strong>{question.answer}</strong>
            </p>
          ) : (
            <p className="open-answer muted">Resposta aberta: os times escrevem a resposta.</p>
          )}

          {!revealed && limit !== null && (
            <Countdown
              key={question.id}
              limit={limit}
              timer={timer}
              sound
              controls={{ onStart: startTimer, onPause: pauseTimer, onReset: () => update({ timer: null }) }}
            />
          )}

          {revealed && (
            <fieldset className="hits">
              <legend>Quem acertou?</legend>
              <div className="hit-buttons">
                {game.teams.map((team) => {
                  const hit = hitIds.includes(team.id)
                  return (
                    <button
                      key={team.id}
                      type="button"
                      className={`button hit${hit ? ' on' : ''}`}
                      aria-pressed={hit}
                      onClick={() => toggleHit(team.id)}
                    >
                      {hit ? '✓ ' : ''}
                      {team.name}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          <div className="stage-controls">
            <button type="button" className="button" onClick={back} disabled={current === 0 && !revealed}>
              Voltar
            </button>
            <button type="button" className="button primary" onClick={forward}>
              {forwardLabel}
            </button>
          </div>
          {next && (
            <p className="next-up muted">
              <span>A seguir{next.sectionIndex !== sectionIndex ? ` (nova seção: ${sectionName(next.section, next.sectionIndex)})` : ''}:</span>{' '}
              {next.question.text}
            </p>
          )}
        </section>

        <div className="side">
          <AudiencePanel game={game} onChange={update} />
          <Scoreboard game={game} />
        </div>
      </div>
      <p className="muted shortcut-hint">Atalhos: → avança, ← volta{limit !== null ? ', espaço inicia e pausa o cronômetro' : ''}.</p>
    </main>
  )
}
