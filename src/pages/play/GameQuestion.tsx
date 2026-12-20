import { useEffect } from 'react'
import { clearGame, saveGame } from '../../game/storage'
import type { Game } from '../../game/types'
import { navigate, paths } from '../../router'
import { askConfirm } from '../../ui/confirm'
import Scoreboard from './Scoreboard'

const LETTERS = 'ABCDEF'

export default function GameQuestion({ game }: { game: Game }) {
  const { quiz, current, revealed } = game
  const question = quiz.questions[current]
  const isLast = current === quiz.questions.length - 1
  const hitIds = game.correct[question.id] ?? []

  function update(patch: Partial<Game>) {
    saveGame({ ...game, ...patch })
  }

  function forward() {
    if (!revealed) update({ revealed: true })
    else if (isLast) update({ finished: true })
    else update({ current: current + 1, revealed: false })
  }

  function back() {
    if (revealed) update({ revealed: false })
    // Voltar para uma pergunta já jogada mostra a resposta, para dar para corrigir quem acertou.
    else if (current > 0) update({ current: current - 1, revealed: true })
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
      if (event.key === 'ArrowRight') forward()
      else if (event.key === 'ArrowLeft') back()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const forwardLabel = !revealed ? 'Revelar resposta' : isLast ? 'Ver resultado' : 'Próxima pergunta'
  const progress = ((current + (revealed ? 1 : 0)) / quiz.questions.length) * 100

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
          <p className="question-count">
            Pergunta {current + 1} de {quiz.questions.length} · {question.points} {question.points === 1 ? 'ponto' : 'pontos'}
          </p>
          <h1 className="question-text">{question.text}</h1>

          {question.kind === 'multiple' ? (
            <ol className="answer-options">
              {question.options.map((option, index) => {
                const state = !revealed ? '' : index === question.correctIndex ? ' correct' : ' wrong'
                return (
                  <li key={index} className={`answer-option${state}`}>
                    <span className="letter">{LETTERS[index]}</span>
                    <span>{option}</span>
                    {revealed && index === question.correctIndex && <span className="sr-only"> (correta)</span>}
                  </li>
                )
              })}
            </ol>
          ) : revealed ? (
            <p className="open-answer">
              <span className="muted">Resposta:</span> <strong>{question.answer}</strong>
            </p>
          ) : (
            <p className="open-answer muted">Resposta aberta: os times escrevem a resposta.</p>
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
        </section>

        <Scoreboard game={game} />
      </div>
      <p className="muted shortcut-hint">Atalhos: → avança, ← volta.</p>
    </main>
  )
}
