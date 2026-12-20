import { standings } from '../../game/score'
import { clearGame, saveGame } from '../../game/storage'
import type { Game } from '../../game/types'
import { navigate, paths } from '../../router'

type Props = {
  game: Game
  onChangeTeams: () => void
}

export default function GameResults({ game, onChangeTeams }: Props) {
  const rows = standings(game)
  const total = game.quiz.questions.reduce((sum, question) => sum + question.points, 0)
  const winners = rows.filter((row) => row.position === 1)
  const headline =
    rows.length === 1
      ? `${rows[0].team.name} fez ${rows[0].score} de ${total} pontos`
      : winners.length === 1
        ? `${winners[0].team.name} venceu!`
        : `Empate entre ${winners.map((row) => row.team.name).join(' e ')}!`

  function playAgain() {
    saveGame({ ...game, current: 0, revealed: false, correct: {}, finished: false, startedAt: Date.now() })
  }

  function review() {
    saveGame({ ...game, finished: false, current: game.quiz.questions.length - 1, revealed: true })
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
              {row.hits} de {game.quiz.questions.length} {game.quiz.questions.length === 1 ? 'acerto' : 'acertos'}
            </span>
            <span className="score">
              {row.score} <small>{row.score === 1 ? 'ponto' : 'pontos'}</small>
            </span>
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
        <button type="button" className="button" onClick={backHome}>
          Voltar aos quizzes
        </button>
      </footer>
    </main>
  )
}
