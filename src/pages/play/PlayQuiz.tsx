import { useState, type ReactNode } from 'react'
import { clearGame, useGames } from '../../game/storage'
import type { Team } from '../../game/types'
import { useQuizzes } from '../../quiz/storage'
import { questionCount } from '../../quiz/structure'
import GameQuestion from './GameQuestion'
import GameResults from './GameResults'
import GameSetup from './GameSetup'

type Props = {
  quizId: string
  notFound: ReactNode
}

export default function PlayQuiz({ quizId, notFound }: Props) {
  const games = useGames()
  const quizzes = useQuizzes()
  // Times da partida anterior, para "Mudar times" já vir preenchido.
  const [previousTeams, setPreviousTeams] = useState<Team[] | undefined>()

  const game = games[quizId]
  if (game) {
    if (game.finished) {
      return (
        <GameResults
          game={game}
          onChangeTeams={() => {
            setPreviousTeams(game.teams)
            clearGame(quizId)
          }}
        />
      )
    }
    return <GameQuestion game={game} />
  }

  const quiz = quizzes.find((item) => item.id === quizId)
  if (!quiz || questionCount(quiz) === 0) return notFound
  return <GameSetup quiz={quiz} initialTeams={previousTeams} />
}
