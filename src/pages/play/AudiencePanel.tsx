import { useState } from 'react'
import type { AudienceView, Game } from '../../game/types'
import { openPlayerScreen, playerScreenUrl } from '../screen/openPlayerScreen'

type Props = {
  game: Game
  onChange: (patch: Partial<Game>) => void
  onView: (view: AudienceView) => void
}

const VIEWS: [AudienceView, string][] = [
  ['question', 'Pergunta'],
  ['scoreboard', 'Placar'],
  ['section', 'Tema da seção'],
]

export default function AudiencePanel({ game, onChange, onView }: Props) {
  const [blocked, setBlocked] = useState(false)

  return (
    <section className="card audience-panel" aria-label="Tela dos jogadores">
      <h2>Tela dos jogadores</h2>
      <button type="button" className="button" onClick={() => setBlocked(!openPlayerScreen(game.quiz.id))}>
        Abrir tela dos jogadores
      </button>
      {blocked && (
        <p className="muted small">
          O navegador bloqueou a janela. Abra este endereço numa nova janela:{' '}
          <code className="url">{playerScreenUrl(game.quiz.id)}</code>
        </p>
      )}
      <fieldset className="view-picker">
        <legend>Mostrando agora</legend>
        {VIEWS.map(([view, label]) => (
          <button
            key={view}
            type="button"
            className={`button${game.audienceView === view ? ' selected' : ''}`}
            aria-pressed={game.audienceView === view}
            onClick={() => onView(view)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <label className="check">
        <input
          type="checkbox"
          checked={game.hostSeesAnswer}
          onChange={(event) => onChange({ hostSeesAnswer: event.target.checked })}
        />
        Ver a resposta aqui antes de revelar
      </label>
    </section>
  )
}
