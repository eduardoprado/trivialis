import { standings } from '../../game/score'
import type { Game } from '../../game/types'

export default function Scoreboard({ game }: { game: Game }) {
  const rows = standings(game)
  return (
    <aside className="card scoreboard" aria-label="Placar">
      <h2>Placar</h2>
      <ol>
        {rows.map((row) => (
          <li key={row.team.id}>
            <span className="position">{row.position}º</span>
            <span className="team-name">{row.team.name}</span>
            <span className="score">{row.score}</span>
          </li>
        ))}
      </ol>
    </aside>
  )
}
