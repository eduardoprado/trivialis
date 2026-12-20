import type { Standing } from './types'

export type Place = 1 | 2 | 3

/** Um degrau do pódio, com todos os times daquela posição (empate divide o degrau). */
export type PodiumStep = { place: Place; rows: Standing[] }

/**
 * Como a revelação do final acontece. A etapa 0 é o suspense; cada etapa seguinte mostra mais um
 * degrau, do 3º para o 1º. Degraus vazios (empates, menos de 3 times) são pulados. Se sobra time
 * fora do pódio, uma etapa mostra a classificação completa. A última etapa são as estatísticas.
 */
export type PodiumPlan = {
  /** Degraus na ordem em que aparecem: 3º, 2º, 1º. */
  steps: PodiumStep[]
  /** Times do 4º lugar para baixo. */
  rest: Standing[]
  /** A etapa em que o pódio está todo à mostra. */
  podiumEnd: number
  /** A etapa das estatísticas, a última. */
  lastStage: number
}

export function podiumPlan(rows: Standing[]): PodiumPlan {
  const steps = ([3, 2, 1] as Place[])
    .map((place) => ({ place, rows: rows.filter((row) => row.position === place) }))
    .filter((step) => step.rows.length > 0)
  const rest = rows.filter((row) => row.position > 3)
  const podiumEnd = steps.length + (rest.length > 0 ? 1 : 0)
  return { steps, rest, podiumEnd, lastStage: podiumEnd + 1 }
}

export function clampStage(plan: PodiumPlan, stage: number): number {
  return Math.min(Math.max(0, stage), plan.lastStage)
}

/** Degraus já revelados na etapa. */
export function revealedPlaces(plan: PodiumPlan, stage: number): Set<Place> {
  return new Set(plan.steps.slice(0, stage).map((step) => step.place))
}

/** O que o próximo passo revela, para o botão de quem apresenta; null quando já acabou. */
export function nextStageLabel(plan: PodiumPlan, stage: number): string | null {
  if (stage >= plan.lastStage) return null
  if (stage === plan.podiumEnd) return 'Mostrar as estatísticas'
  const step = plan.steps[stage]
  if (!step) return 'Mostrar a classificação completa'
  if (step.place !== 1) return `Revelar o ${step.place}º lugar`
  return step.rows.length > 1 ? 'Revelar os campeões' : 'Revelar o campeão'
}
