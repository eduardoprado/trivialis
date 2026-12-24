import { useEffect } from 'react'
import { clampStage, nextStageLabel, podiumPlan } from '../../game/podium'
import { standings } from '../../game/score'
import { enterQuestion } from '../../game/sequence'
import { clearGame, saveGame } from '../../game/storage'
import type { Game } from '../../game/types'
import { questionCount, sectionName, totalPoints } from '../../quiz/structure'
import { navigate, paths } from '../../router'
import { openPlayerScreen } from '../screen/openPlayerScreen'

type Props = {
  game: Game
  onChangeTeams: () => void
}

export default function GameResults({ game, onChangeTeams }: Props) {
  const rows = standings(game)
  const total = totalPoints(game.quiz)
  const count = questionCount(game.quiz)
  const showSections = game.quiz.sections.length > 1
  const winners = rows.filter((row) => row.position === 1)
  const headline =
    rows.length === 1
      ? `${rows[0].team.name} fez ${rows[0].score} de ${total} pontos`
      : winners.length === 1
        ? `${winners[0].team.name} venceu!`
        : `Empate entre ${winners.map((row) => row.team.name).join(' e ')}!`

  const plan = podiumPlan(rows)
  const stage = clampStage(plan, game.podiumStage)
  const next = nextStageLabel(plan, stage)

  function setStage(target: number) {
    saveGame({ ...game, podiumStage: clampStage(plan, target) })
  }

  // Atalhos para revelar o pódio: → avança, ← volta.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select')) return
      if (event.key === 'ArrowRight') setStage(stage + 1)
      else if (event.key === 'ArrowLeft') setStage(stage - 1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function playAgain() {
    saveGame({ ...game, correct: {}, partial: {}, finished: false, podiumStage: 0, startedAt: Date.now(), ...enterQuestion(game, 0) })
  }

  function review() {
    saveGame({ ...game, finished: false, current: count - 1, revealed: true, timer: null, sequence: null, audienceView: 'question' })
  }

  function backHome() {
    clearGame(game.quiz.id)
    navigate(paths.home)
  }

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="muted">{game.quiz.title} · resultado final</p>
          <h1>{headline}</h1>
        </div>
      </header>

      <section className="card podium-control" aria-label="Revelação do final">
        <div>
          <h2>Final na tela dos jogadores</h2>
          <p className="muted small">
            {stage === 0
              ? 'Mostrando "E os vencedores são…". Revele um lugar de cada vez.'
              : stage < plan.podiumEnd
                ? `Etapa ${stage} de ${plan.podiumEnd} do pódio revelada.`
                : next
                  ? 'Pódio completo. Depois dele vêm as estatísticas da partida.'
                  : 'Mostrando as estatísticas da partida.'}
          </p>
        </div>
        <div className="actions">
          <button type="button" className="button" onClick={() => setStage(stage - 1)} disabled={stage === 0}>
            Voltar
          </button>
          {next ? (
            <>
              {stage < plan.podiumEnd && (
                <button type="button" className="button" onClick={() => setStage(plan.podiumEnd)}>
                  Mostrar o pódio todo
                </button>
              )}
              <button type="button" className="button primary" onClick={() => setStage(stage + 1)}>
                {next}
              </button>
            </>
          ) : (
            <button type="button" className="button" onClick={() => setStage(0)}>
              Recomeçar a revelação
            </button>
          )}
        </div>
      </section>

      <ol className="results">
        {rows.map((row) => (
          <li key={row.team.id} className={`card result${row.position === 1 ? ' winner' : ''}`}>
            <span className="position">{row.position}º</span>
            <span className="team-name">{row.team.name}</span>
            <span className="muted hits-count">
              {row.hits} de {count} {count === 1 ? 'acerto' : 'acertos'}
            </span>
            <span className="score">
              {row.score} <small>{row.score === 1 ? 'ponto' : 'pontos'}</small>
            </span>
            {showSections && (
              <ul className="by-section" aria-label="Pontos por seção">
                {game.quiz.sections.map((section, index) => (
                  <li key={section.id}>
                    {sectionName(section, index)}: <strong>{row.bySection[index]}</strong>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>

      <footer className="actions results-actions">
        <button type="button" className="button primary" onClick={playAgain}>
          Jogar de novo
        </button>
        <button type="button" className="button" onClick={onChangeTeams}>
          Mudar times
        </button>
        <button type="button" className="button" onClick={review}>
          Corrigir pontuação
        </button>
        <button type="button" className="button" onClick={() => openPlayerScreen(game.quiz.id)}>
          Abrir tela dos jogadores
        </button>
        <button type="button" className="button" onClick={backHome}>
          Voltar aos quizzes
        </button>
      </footer>
      <p className="muted shortcut-hint">Atalhos: → revela o próximo passo, ← volta.</p>
    </main>
  )
}
