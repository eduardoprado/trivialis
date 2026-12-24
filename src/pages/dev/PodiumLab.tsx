import { useEffect, useState, type CSSProperties } from 'react'
import { nextStageLabel, podiumPlan } from '../../game/podium'
import { standings, type Results } from '../../game/score'
import { createSampleQuiz } from '../../quiz/sample'
import { allQuestions } from '../../quiz/structure'
import type { Language } from '../../quiz/types'
import FinalScreen from '../screen/FinalScreen'

/**
 * Laboratório do final (#/dev/podio, só em desenvolvimento): pódio e estatísticas com partidas
 * de mentira sobre o quiz de exemplo, para ajustar visual e animação sem jogar uma partida inteira.
 */

/**
 * Cada time tem uma "habilidade" (chance de acertar cada pergunta) ou copia os acertos de outro
 * time (`copy`, o índice dele), para forçar empates. Os acertos são pseudoaleatórios mas fixos.
 */
type LabTeam = [name: string, skill: number, copy?: number]
type Scenario = { name: string; teams: LabTeam[] }

const SCENARIOS: Scenario[] = [
  { name: '3 times', teams: [['Lobos', 0.85], ['Corujas', 0.6], ['Raposas', 0.4]] },
  {
    name: '8 times',
    teams: [
      ['Lobos', 0.9], ['Corujas', 0.75], ['Raposas', 0.65], ['Tubarões', 0.55],
      ['Pinguins', 0.45], ['Gatos', 0.35], ['Abelhas', 0.25], ['Tartarugas', 0.05],
    ],
  },
  { name: '2 times', teams: [['Lobos', 0.7], ['Corujas', 0.5]] },
  { name: '1 time', teams: [['Lobos', 0.7]] },
  { name: 'Empate no 1º', teams: [['Lobos', 0.75], ['Corujas', 0, 0], ['Raposas', 0.5], ['Gatos', 0.3]] },
  { name: 'Empate no 2º', teams: [['Lobos', 0.9], ['Corujas', 0.5], ['Raposas', 0, 1], ['Gatos', 0.3], ['Abelhas', 0.15]] },
  { name: 'Todos empatados', teams: [['Lobos', 0.6], ['Corujas', 0, 0], ['Raposas', 0, 0]] },
  {
    name: 'Nomes longos',
    teams: [
      ['Os Sabichões da Mesa do Fundo', 0.8],
      ['Quem Não Sabe Chuta', 0.6],
      ['Liga Extraordinária dos Cavalheiros Curiosos', 0, 1],
      ['Time 4', 0.2],
    ],
  },
  { name: 'Todos com zero', teams: [['Lobos', 0], ['Corujas', 0]] },
]

const LANGUAGE_OPTIONS: [label: string, second: Language | null][] = [
  ['Só português', null],
  ['Português + inglês', 'en'],
  ['Português + alemão (perguntas em inglês)', 'de'],
]

const SPEEDS = [0.25, 0.5, 1, 2]

/** O quiz de exemplo, criado uma vez só (cada criação gera ids novos). */
const SAMPLE = createSampleQuiz()

function noise(a: number, b: number): number {
  return ((Math.sin(a * 91.7 + b * 47.3 + 3.1) * 43758.5453) % 1 + 1) % 1
}

function gameFor(scenario: Scenario, second: Language | null): Results {
  const teams = scenario.teams.map(([name], i) => ({ id: `t${i}`, name }))
  const quiz = { ...SAMPLE, languages: { bilingual: second !== null, primary: 'pt' as Language, secondary: second ?? 'en' } }
  const correct: Record<string, string[]> = {}
  allQuestions(quiz).forEach(({ question }, q) => {
    const hit = (i: number): boolean => {
      const [, skill, copy] = scenario.teams[i]
      return copy !== undefined ? hit(copy) : noise(i, q) < skill
    }
    correct[question.id] = teams.filter((_, i) => hit(i)).map((team) => team.id)
  })
  return { quiz, teams, correct, partial: {} }
}

export default function PodiumLab() {
  const [scenarioIndex, setScenarioIndex] = useState(0)
  const [languageIndex, setLanguageIndex] = useState(1)
  const [speed, setSpeed] = useState(1)
  const [stage, setStage] = useState(0)
  const [autoplay, setAutoplay] = useState(false)

  const scenario = SCENARIOS[scenarioIndex]
  const [, second] = LANGUAGE_OPTIONS[languageIndex]
  const game = gameFor(scenario, second)
  const plan = podiumPlan(standings(game))
  const next = nextStageLabel(plan, stage)

  function go(target: number) {
    setAutoplay(false)
    setStage(Math.min(Math.max(0, target), plan.lastStage))
  }

  /** Volta um passo e avança de novo, para ver a animação outra vez. */
  function replayStep() {
    if (stage === 0) return
    const current = stage
    setStage(current - 1)
    setTimeout(() => setStage(current), 120)
  }

  function replayAll() {
    setStage(0)
    setAutoplay(true)
  }

  const playing = autoplay && stage < plan.lastStage

  useEffect(() => {
    if (!playing) return
    const timeout = setTimeout(() => setStage((s) => s + 1), (stage === 0 ? 1800 : 2600) / speed)
    return () => clearTimeout(timeout)
  }, [playing, stage, speed])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (target instanceof HTMLElement && target.closest('select, input')) return
      if (event.key === 'ArrowRight') go(stage + 1)
      else if (event.key === 'ArrowLeft') go(stage - 1)
      else if (event.key === 'r') replayStep()
      else if (event.key === 'a') replayAll()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="lab">
      <div className="lab-toolbar">
        <strong>Laboratório do final</strong>
        <label>
          Cenário
          <select
            value={scenarioIndex}
            onChange={(event) => {
              setScenarioIndex(Number(event.target.value))
              setStage(0)
              setAutoplay(false)
            }}
          >
            {SCENARIOS.map((item, index) => (
              <option key={item.name} value={index}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Línguas
          <select value={languageIndex} onChange={(event) => setLanguageIndex(Number(event.target.value))}>
            {LANGUAGE_OPTIONS.map(([label], index) => (
              <option key={label} value={index}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Velocidade
          <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
            {SPEEDS.map((value) => (
              <option key={value} value={value}>
                {value}×
              </option>
            ))}
          </select>
        </label>
        <span className="lab-stage">
          Etapa {stage} de {plan.lastStage}
          {next ? ` · próxima: ${next}` : ' · tudo revelado'}
        </span>
        <span className="lab-buttons">
          <button type="button" className="button" onClick={() => go(stage - 1)} disabled={stage === 0}>
            ←
          </button>
          <button type="button" className="button primary" onClick={() => go(stage + 1)} disabled={!next}>
            →
          </button>
          <button type="button" className="button" onClick={replayStep} disabled={stage === 0} title="Atalho: R">
            Repetir passo
          </button>
          <button type="button" className="button" onClick={replayAll} title="Atalho: A">
            {playing ? 'Tocando…' : 'Tocar tudo'}
          </button>
        </span>
      </div>
      <div className="player-screen lab-screen" style={{ '--speed': speed } as CSSProperties}>
        <FinalScreen key={scenarioIndex} game={game} stage={stage} />
      </div>
    </div>
  )
}
