import type { CSSProperties } from 'react'
import { clampStage, podiumPlan, revealedPlaces, type Place } from '../../game/podium'
import type { Standing } from '../../game/types'
import { SCREEN_WORDS } from '../../quiz/languages'
import type { Language } from '../../quiz/types'
import Pair from './Pair'

export type PodiumLanguages = { primary: Language; second: Language | null }

type Props = {
  rows: Standing[]
  /** Etapa da revelação (ver game/podium.ts). */
  stage: number
  languages: PodiumLanguages
}

/** Ordem na tela: 2º à esquerda, 1º no meio, 3º à direita. */
const LAYOUT: Place[] = [2, 1, 3]

/**
 * Final da partida na tela dos jogadores: o pódio aparece degrau por degrau, do 3º ao 1º.
 * Só recebe a classificação e a etapa, para dar para testar no laboratório (#/dev/podio).
 */
export default function Podium({ rows, stage: rawStage, languages }: Props) {
  const plan = podiumPlan(rows)
  const stage = clampStage(plan, rawStage)
  const shown = revealedPlaces(plan, stage)
  const words = SCREEN_WORDS[languages.primary]
  const words2 = languages.second ? SCREEN_WORDS[languages.second] : null
  const lang2 = languages.second ?? undefined
  const champions = plan.steps.find((step) => step.place === 1)?.rows ?? []
  const championShown = shown.has(1)
  const allShown = stage >= plan.podiumEnd
  const withRest = allShown && plan.rest.length > 0

  return (
    <main className={`podium${championShown ? ' has-champion' : ''}${withRest ? ' with-rest' : ''}`}>
      <header className="podium-title">
        {championShown ? (
          <h1 className="podium-champion-title" key="champion">
            <Pair text={words.champion(champions.length)} second={words2?.champion(champions.length)} lang={lang2} stacked />
          </h1>
        ) : (
          <h1 className={`podium-suspense${stage > 0 ? ' small' : ''}`} key="suspense">
            <Pair text={words.winnersAre} second={words2?.winnersAre} lang={lang2} stacked={stage === 0} />
          </h1>
        )}
      </header>

      <div className="podium-steps">
        {LAYOUT.map((place) => {
          const step = plan.steps.find((item) => item.place === place)
          if (!step) return null
          const revealed = shown.has(place)
          return (
            <section
              key={place}
              className={`podium-column place-${place}${revealed ? ' revealed' : ''}`}
              aria-label={revealed ? words.place(place) : undefined}
              aria-hidden={!revealed}
            >
              <div className="podium-teams">
                {revealed &&
                  step.rows.map((row, index) => (
                    <div key={row.team.id} className="podium-team" style={{ '--i': index } as CSSProperties}>
                      <strong className="podium-team-name">{row.team.name}</strong>
                      <span className="podium-score">
                        <Pair text={words.points(row.score)} second={words2?.points(row.score)} lang={lang2} />
                      </span>
                    </div>
                  ))}
              </div>
              <div className="podium-block">
                <span className="podium-number">{revealed ? place : '?'}</span>
                <span className="podium-place">
                  <Pair text={words.place(place)} second={words2?.place(place)} lang={lang2} />
                </span>
              </div>
            </section>
          )
        })}
      </div>

      {withRest && (
        <ol className="podium-rest" aria-label={words.finalResults}>
          {plan.rest.map((row, index) => (
            <li key={row.team.id} style={{ '--i': index } as CSSProperties}>
              <span className="podium-rest-position">{row.position}º</span>
              <span className="podium-rest-name">{row.team.name}</span>
              <span className="podium-rest-score">{row.score}</span>
            </li>
          ))}
        </ol>
      )}

      {championShown && <Confetti />}
    </main>
  )
}

const CONFETTI_COLORS = ['#f5b301', '#7c3aed', '#2dd4bf', '#f87171', '#60a5fa', '#fbbf24']

/** Chuva de confete do campeão. Posições fixas (pseudoaleatórias) para a tela não mudar a cada render. */
function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 70 }, (_, i) => {
        const r = (seed: number) => ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1
        const style = {
          '--x': `${r(1) * 100}%`,
          '--drift': `${(r(2) - 0.5) * 30}vw`,
          '--delay': r(3) * 1.6,
          '--dur': 2.6 + r(4) * 2.4,
          '--spin': `${(r(5) - 0.5) * 1440}deg`,
          '--w': `${0.4 + r(6) * 0.5}rem`,
          background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        } as CSSProperties
        return <span key={i} style={style} />
      })}
    </div>
  )
}
