import { clampStage, podiumPlan } from '../../game/podium'
import { standings, type Results } from '../../game/score'
import { secondLanguage } from '../../quiz/languages'
import FinalStats from './FinalStats'
import Podium from './Podium'

/** Final da partida na tela dos jogadores: o pódio, etapa por etapa, e por último as estatísticas. */
export default function FinalScreen({ game, stage }: { game: Results; stage: number }) {
  const rows = standings(game)
  const plan = podiumPlan(rows)
  if (clampStage(plan, stage) >= plan.lastStage) return <FinalStats game={game} />
  const second = secondLanguage(game.quiz)
  return <Podium rows={rows} stage={stage} languages={{ primary: second ? game.quiz.languages.primary : 'pt', second }} />
}
