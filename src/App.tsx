import { lazy, Suspense, useState } from 'react'
import QuizEditor from './pages/QuizEditor'
import QuizList from './pages/QuizList'
import PlayQuiz from './pages/play/PlayQuiz'
import PlayerScreen from './pages/screen/PlayerScreen'
import { createQuiz } from './quiz/factory'
import { getQuiz } from './quiz/storage'
import { paths, useRoute } from './router'
import ConfirmHost from './ui/ConfirmHost'

/** Laboratório do pódio: só existe com `npm run dev`, e não entra no build. */
const PodiumLab = import.meta.env.DEV ? lazy(() => import('./pages/dev/PodiumLab')) : null

function NewQuiz() {
  const [quiz] = useState(createQuiz)
  return <QuizEditor initial={quiz} isNew />
}

function NotFound({ message }: { message: string }) {
  return (
    <main className="page empty">
      <h1>{message}</h1>
      <a className="button primary" href={paths.home}>
        Voltar para meus quizzes
      </a>
    </main>
  )
}

function App() {
  return (
    <>
      <Page />
      <ConfirmHost />
    </>
  )
}

function Page() {
  const route = useRoute()

  switch (route.name) {
    case 'home':
      return <QuizList />
    case 'new-quiz':
      return <NewQuiz key={window.location.hash} />
    case 'edit-quiz': {
      const quiz = getQuiz(route.id)
      if (!quiz) return <NotFound message="Quiz não encontrado" />
      return <QuizEditor key={quiz.id} initial={quiz} isNew={false} />
    }
    case 'play-quiz':
      return <PlayQuiz key={route.id} quizId={route.id} notFound={<NotFound message="Quiz não encontrado" />} />
    case 'player-screen':
      return <PlayerScreen key={route.id} quizId={route.id} />
    case 'dev-podium':
      return PodiumLab ? (
        <Suspense>
          <PodiumLab />
        </Suspense>
      ) : (
        <NotFound message="Página não encontrada" />
      )
    case 'not-found':
      return <NotFound message="Página não encontrada" />
  }
}

export default App
