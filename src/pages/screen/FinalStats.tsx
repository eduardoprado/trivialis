import { useState, type CSSProperties } from 'react'
import type { Results } from '../../game/score'
import { hardestAndEasiest, longestStreak, rankTimeline, sectionScores, type QuestionHits } from '../../game/stats'
import { SCREEN_WORDS, secondLanguage, translationOf, type ScreenWords } from '../../quiz/languages'
import { allQuestions, sectionName } from '../../quiz/structure'
import type { Language } from '../../quiz/types'
import Pair from './Pair'

/** Cor do time: as 8 cores categóricas na ordem dos times; do 9º em diante, cinza. */
function teamColor(teamIndex: number): string {
  return teamIndex < 8 ? `var(--series-${teamIndex + 1})` : 'var(--series-other)'
}

type Props = { game: Results }

/** Com muitos times, cada seção mostra só os primeiros, para caber na tela. */
const BARS_PER_SECTION = 4

/** Estatísticas da partida, o último passo do final na tela dos jogadores. */
export default function FinalStats({ game }: Props) {
  const second = secondLanguage(game.quiz)
  const primary: Language = second ? game.quiz.languages.primary : 'pt'
  const words = SCREEN_WORDS[primary]
  const words2 = second ? SCREEN_WORDS[second] : null
  const lang2 = second ?? undefined
  const sections = sectionScores(game)
  const extremes = hardestAndEasiest(game)
  const streak = longestStreak(game)
  const total = game.teams.length
  const languages: ScreenLanguages = { words, words2, second, lang2 }

  return (
    <main className="final-stats">
      <h1 className="stats-title">
        <Pair text={words.statistics} second={words2?.statistics} lang={lang2} />
      </h1>

      <section className="stats-card stats-chart-card">
        <h2>
          <Pair text={words.rankChart} second={words2?.rankChart} lang={lang2} stacked />
        </h2>
        <RankChart game={game} questionShort={words.questionShort} />
      </section>

      <div className="stats-bottom">
        <section className="stats-card">
          <h2>
            <Pair text={words.sectionPoints} second={words2?.sectionPoints} lang={lang2} stacked />
          </h2>
          <div className="stats-sections">
            {sections.map((section) => {
              const quizSection = game.quiz.sections[section.sectionIndex]
              const translated = second && quizSection.title.trim() ? translationOf(quizSection.title, quizSection.translatedTitle) : null
              return (
                <div key={quizSection.id} className="stats-section">
                  <h3>
                    <Pair text={sectionName(quizSection, section.sectionIndex)} second={translated} lang={lang2} />
                  </h3>
                  <ul className="stats-bars">
                    {section.rows.slice(0, BARS_PER_SECTION).map((row) => (
                      <li key={row.team.id} title={`${row.team.name}: ${row.score} de ${section.max}`}>
                        <span className="stats-bar-name">{row.team.name}</span>
                        <span className="stats-bar-track">
                          <span
                            className="stats-bar-fill"
                            style={{ width: `${section.max ? (row.score / section.max) * 100 : 0}%`, background: teamColor(row.teamIndex) } as CSSProperties}
                          />
                        </span>
                        <span className="stats-bar-value">{row.score}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>

        {extremes && (
          <>
            <QuestionCard kind="hardest" item={extremes.hardest} total={total} languages={languages} />
            <QuestionCard kind="easiest" item={extremes.easiest} total={total} languages={languages} />
          </>
        )}

        {streak && (
          <section className="stats-card stats-highlight">
            <h2>
              <Pair text={words.streak} second={words2?.streak} lang={lang2} stacked />
            </h2>
            <p className="stats-big">
              {streak.teams.map((team) => (
                <span key={team.id} className="stats-team">
                  <span className="stats-dot" style={{ background: teamColor(game.teams.indexOf(team)) }} aria-hidden="true" />
                  {team.name}
                </span>
              ))}
            </p>
            <p className="stats-note">
              <Pair text={words.inARow(streak.length)} second={words2?.inARow(streak.length)} lang={lang2} stacked />
            </p>
          </section>
        )}
      </div>
    </main>
  )
}

type ScreenLanguages = {
  words: ScreenWords
  words2: ScreenWords | null
  second: Language | null
  lang2: string | undefined
}

function QuestionCard({
  kind,
  item,
  total,
  languages: { words, words2, second, lang2 },
}: {
  kind: 'hardest' | 'easiest'
  item: QuestionHits
  total: number
  languages: ScreenLanguages
}) {
  const { question } = item.entry
  const translated = second ? translationOf(question.text, question.translatedText) : null
  return (
    <section className="stats-card stats-highlight">
      <h2>
        <Pair text={words[kind]} second={words2?.[kind]} lang={lang2} stacked />
      </h2>
      <p className="stats-question">
        <span className="stats-question-number">{words.questionShort(item.number)}</span> {question.text}
        {translated && (
          <span className="ps-second stats-question-second" lang={lang2}>
            {translated}
          </span>
        )}
      </p>
      <p className="stats-note">
        <Pair text={words.teamsGotIt(item.hits, total)} second={words2?.teamsGotIt(item.hits, total)} lang={lang2} stacked />
      </p>
    </section>
  )
}

// Gráfico de posição (estilo corrida): um time por linha, 1º lugar em cima.
const W = 1000
const LEFT = 44
const RIGHT = 190
const TOP = 34
const BOTTOM = 36

function RankChart({ game, questionShort }: { game: Results; questionShort: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null)
  const timeline = rankTimeline(game)
  const entries = allQuestions(game.quiz)
  const n = entries.length
  const teams = game.teams.length
  const ROW = teams > 5 ? 30 : 40
  const height = TOP + Math.max(teams - 1, 1) * ROW + BOTTOM
  const plotW = W - LEFT - RIGHT
  const x = (i: number) => LEFT + (n > 1 ? (i * plotW) / (n - 1) : plotW / 2)
  const y = (position: number) => TOP + (position - 1) * ROW
  const every = Math.ceil(n / 12)
  const markers = n <= 24

  // Nomes no fim de cada linha; times empatados na mesma posição descem um pouco para não se cobrirem.
  const labelOffsets = new Map<number, number>()
  const endLabels = game.teams.map((team, i) => {
    const last = timeline[i][n - 1]
    const seen = labelOffsets.get(last.position) ?? 0
    labelOffsets.set(last.position, seen + 1)
    return { team, i, y: y(last.position) + seen * 22, position: last.position }
  })

  // Começo de cada seção, para uma linha divisória discreta com o nome.
  const sectionStarts = entries
    .map((entry, i) => ({ entry, i }))
    .filter(({ entry, i }) => i > 0 && entry.sectionIndex !== entries[i - 1].sectionIndex)

  const hovered = hover === null ? null : game.teams.map((team, i) => ({ team, i, ...timeline[i][hover] })).sort((a, b) => a.position - b.position)

  return (
    <div className="rank-chart">
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Posição de cada time depois de cada pergunta">
        {/* Linhas de grade das posições e rótulos à esquerda */}
        {Array.from({ length: teams }, (_, p) => (
          <g key={p} className="rank-grid">
            <line x1={LEFT} x2={W - RIGHT} y1={y(p + 1)} y2={y(p + 1)} />
            <text x={LEFT - 12} y={y(p + 1)} textAnchor="end" dominantBaseline="middle">
              {p + 1}º
            </text>
          </g>
        ))}
        {sectionStarts.map(({ entry, i }) => {
          const sx = (x(i - 1) + x(i)) / 2
          return (
            <g key={entry.section.id} className="rank-section">
              <line x1={sx} x2={sx} y1={TOP - 22} y2={height - BOTTOM + 8} />
              <text x={sx + 6} y={TOP - 16}>
                {sectionName(entry.section, entry.sectionIndex)}
              </text>
            </g>
          )
        })}
        {entries.map((_, i) =>
          i % every === 0 || i === n - 1 ? (
            <text key={i} className="rank-axis" x={x(i)} y={height - 8} textAnchor="middle">
              {questionShort(i + 1)}
            </text>
          ) : null,
        )}
        {hover !== null && <line className="rank-crosshair" x1={x(hover)} x2={x(hover)} y1={TOP - 12} y2={height - BOTTOM + 8} />}

        {/* Uma linha por time; o 1º desenhado por último fica por cima */}
        {[...game.teams.keys()]
          .sort((a, b) => timeline[b][n - 1].position - timeline[a][n - 1].position)
          .map((i) => {
            const points = timeline[i].map((point, q) => `${x(q)},${y(point.position)}`).join(' ')
            return (
              <g key={game.teams[i].id} style={{ '--team': teamColor(i) } as CSSProperties} className="rank-series">
                <polyline points={points} />
                {markers &&
                  timeline[i].map((point, q) => <circle key={q} cx={x(q)} cy={y(point.position)} r={hover === q ? 8 : 5.5} />)}
              </g>
            )
          })}

        {endLabels.map(({ team, i, y: ly }) => (
          <g key={team.id} className="rank-label">
            <circle cx={W - RIGHT + 20} cy={ly} r={6} style={{ fill: teamColor(i) }} />
            <text x={W - RIGHT + 34} y={ly} dominantBaseline="middle">
              {team.name.length > 16 ? `${team.name.slice(0, 15)}…` : team.name}
            </text>
          </g>
        ))}

        {/* Áreas de hover, mais largas que a marca */}
        {entries.map((_, i) => (
          <rect
            key={i}
            className="rank-hit"
            x={x(i) - plotW / Math.max(n - 1, 1) / 2}
            y={0}
            width={plotW / Math.max(n - 1, 1)}
            height={height}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>
      {hovered && hover !== null && (
        <div className="rank-tooltip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{questionShort(hover + 1)}</strong>
          {hovered.map((row) => (
            <span key={row.team.id}>
              <span className="stats-dot" style={{ background: teamColor(row.i) }} aria-hidden="true" />
              {row.position}º {row.team.name} · {row.score}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
