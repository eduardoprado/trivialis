import { useState, type FormEvent } from 'react'
import { newId } from '../../quiz/factory'
import { formatDuration, questionCount, questionTimeLimit, sectionName, totalPoints } from '../../quiz/structure'
import type { Quiz } from '../../quiz/types'
import { advanceTo } from '../../game/sequence'
import { saveGame } from '../../game/storage'
import type { Team } from '../../game/types'
import { paths } from '../../router'
import { openPlayerScreen, playerScreenUrl } from '../screen/openPlayerScreen'

const MAX_TEAMS = 20

type Props = {
  quiz: Quiz
  initialTeams?: Team[]
}

export default function GameSetup({ quiz, initialTeams }: Props) {
  const [teams, setTeams] = useState<Team[]>(
    () => initialTeams ?? [{ id: newId(), name: '' }, { id: newId(), name: '' }],
  )
  const [error, setError] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(false)

  const points = totalPoints(quiz)
  const count = questionCount(quiz)

  function rename(id: string, name: string) {
    setTeams((current) => current.map((team) => (team.id === id ? { ...team, name } : team)))
  }

  function handleStart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const named = teams.map((team) => ({ ...team, name: team.name.trim() })).filter((team) => team.name)
    if (named.length === 0) {
      setError('Cadastre pelo menos um time.')
      return
    }
    const names = named.map((team) => team.name.toLocaleLowerCase('pt-BR'))
    if (new Set(names).size !== names.length) {
      setError('Há times com o mesmo nome.')
      return
    }
    const snapshot = structuredClone(quiz)
    saveGame({
      quiz: snapshot,
      teams: named,
      correct: {},
      partial: {},
      finished: false,
      podiumStage: 0,
      startedAt: Date.now(),
      hostSeesAnswer: true,
      current: 0,
      revealed: false,
      timer: null,
      sequence: null,
      audienceView: 'question',
      ...advanceTo({ quiz: snapshot }, 0),
    })
  }

  return (
    <main className="page">
      <form onSubmit={handleStart} noValidate>
        <header className="page-header">
          <div>
            <a className="back" href={paths.home}>
              ← Meus quizzes
            </a>
            <h1>{quiz.title}</h1>
            <p className="muted">
              {count} {count === 1 ? 'pergunta' : 'perguntas'} · {points}{' '}
              {points === 1 ? 'ponto' : 'pontos'} em jogo
            </p>
          </div>
        </header>

        {quiz.sections.length > 1 && (
          <section className="card rounds">
            <h2>Seções</h2>
            <ol>
              {quiz.sections.map((section, index) => {
                const limits = new Set(section.questions.map((question) => questionTimeLimit(quiz, section, question)))
                const [only] = limits
                const timing =
                  limits.size > 1 ? 'tempos variados' : only === null ? 'sem cronômetro' : `${formatDuration(only)} por pergunta`
                return (
                  <li key={section.id}>
                    <span className="team-name">{sectionName(section, index)}</span>
                    <span className="muted">
                      {section.questions.length} {section.questions.length === 1 ? 'pergunta' : 'perguntas'} · {timing}
                    </span>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        <section className="card">
          <h2>Times</h2>
          <p className="muted">Quem apresenta controla a partida e marca quais times acertaram cada pergunta.</p>
          <ol className="team-inputs">
            {teams.map((team, index) => (
              <li key={team.id}>
                <input
                  type="text"
                  value={team.name}
                  placeholder={`Time ${index + 1}`}
                  aria-label={`Nome do time ${index + 1}`}
                  autoFocus={index === 0}
                  maxLength={40}
                  onChange={(event) => rename(team.id, event.target.value)}
                />
                <button
                  type="button"
                  className="button ghost"
                  aria-label={`Remover time ${index + 1}`}
                  disabled={teams.length === 1}
                  onClick={() => setTeams((current) => current.filter((t) => t.id !== team.id))}
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
          {teams.length < MAX_TEAMS && (
            <button
              type="button"
              className="button ghost add-option"
              onClick={() => setTeams((current) => [...current, { id: newId(), name: '' }])}
            >
              + Time
            </button>
          )}
          {error && (
            <p className="problems" role="alert">
              {error}
            </p>
          )}
        </section>

        <section className="card">
          <h2>Tela dos jogadores</h2>
          <p className="muted">
            Abra uma segunda janela só de exibição e leve-a para o projetor, a TV ou o compartilhamento de tela. Ela
            acompanha esta janela sozinha; você controla tudo por aqui.
          </p>
          <div className="actions">
            <button type="button" className="button" onClick={() => setBlocked(!openPlayerScreen(quiz.id))}>
              Abrir tela dos jogadores
            </button>
          </div>
          {blocked && (
            <p className="muted small">
              O navegador bloqueou a janela. Abra este endereço numa nova janela:{' '}
              <code className="url">{playerScreenUrl(quiz.id)}</code>
            </p>
          )}
        </section>

        <footer className="save-bar">
          <span className="muted">Times sem nome ficam de fora.</span>
          <button type="submit" className="button primary">
            Começar partida
          </button>
        </footer>
      </form>
    </main>
  )
}
