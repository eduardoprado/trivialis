import { clearGame, useGames } from '../game/storage'
import { deleteQuiz, useQuizzes } from '../quiz/storage'
import { paths } from '../router'

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export default function QuizList() {
  const quizzes = useQuizzes()
  const games = useGames()
  const sorted = [...quizzes].sort((a, b) => b.updatedAt - a.updatedAt)

  function handleDelete(id: string, title: string) {
    if (window.confirm(`Excluir o quiz "${title}"? Não dá para desfazer.`)) {
      clearGame(id)
      deleteQuiz(id)
    }
  }

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1>Meus quizzes</h1>
          <p className="muted">Monte as rodadas antes da noite de trivia. Tudo fica salvo neste navegador.</p>
        </div>
        <a className="button primary" href={paths.newQuiz}>
          Novo quiz
        </a>
      </header>

      {sorted.length === 0 ? (
        <section className="empty">
          <h2>Nenhum quiz ainda</h2>
          <p className="muted">Crie o primeiro com perguntas de múltipla escolha ou de resposta aberta.</p>
          <a className="button primary" href={paths.newQuiz}>
            Criar quiz
          </a>
        </section>
      ) : (
        <ul className="quiz-list">
          {sorted.map((quiz) => {
            const points = quiz.questions.reduce((sum, question) => sum + question.points, 0)
            return (
              <li key={quiz.id} className="card quiz-card">
                <div className="quiz-card-body">
                  <h2>{quiz.title}</h2>
                  {quiz.description && <p className="muted">{quiz.description}</p>}
                  <p className="meta">
                    {plural(quiz.questions.length, 'pergunta', 'perguntas')} · {plural(points, 'ponto', 'pontos')} ·
                    editado em {dateFormat.format(quiz.updatedAt)}
                  </p>
                </div>
                <div className="actions">
                  <a className="button primary" href={paths.playQuiz(quiz.id)}>
                    {games[quiz.id] ? 'Continuar partida' : 'Jogar'}
                  </a>
                  <a className="button" href={paths.editQuiz(quiz.id)}>
                    Editar
                  </a>
                  <button type="button" className="button danger" onClick={() => handleDelete(quiz.id, quiz.title)}>
                    Excluir
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
