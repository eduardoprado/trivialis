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

  function playAgain() {
    saveGame({ ...game, correct: {}, finished: false, startedAt: Date.now(), ...enterQuestion(game, 0) })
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
    </main>
  )
}
