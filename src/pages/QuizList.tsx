import { useEffect } from 'react'
import { clearGame, useGames } from '../game/storage'
import { mediaIdsOf, pruneMedia } from '../quiz/media'
import { createSampleQuiz } from '../quiz/sample'
import { deleteQuiz, saveQuiz, useQuizzes } from '../quiz/storage'
import { questionCount, totalPoints } from '../quiz/structure'
import { paths } from '../router'
import { askConfirm } from '../ui/confirm'

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export default function QuizList() {
  const quizzes = useQuizzes()
  const games = useGames()
  const sorted = [...quizzes].sort((a, b) => b.updatedAt - a.updatedAt)

  // Apaga imagens e músicas que nenhum quiz nem partida usa mais (as partidas guardam uma cópia do quiz).
  useEffect(() => {
    const inUse = mediaIdsOf([...quizzes, ...Object.values(games).map((game) => game.quiz)])
    pruneMedia(inUse).catch(() => {
      // Sem IndexedDB não há o que limpar.
    })
  }, [quizzes, games])

  async function handleDelete(id: string, title: string) {
    if (await askConfirm(`Excluir o quiz "${title}"? Não dá para desfazer.`, 'Excluir')) {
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
          <div className="actions">
            <a className="button primary" href={paths.newQuiz}>
              Criar quiz
            </a>
            <button type="button" className="button" onClick={() => saveQuiz(createSampleQuiz())}>
              Usar quiz de exemplo
            </button>
          </div>
        </section>
      ) : (
        <ul className="quiz-list">
          {sorted.map((quiz) => {
            const points = totalPoints(quiz)
            return (
              <li key={quiz.id} className="card quiz-card">
                <div className="quiz-card-body">
                  <h2>{quiz.title}</h2>
                  {quiz.description && <p className="muted">{quiz.description}</p>}
                  <p className="meta">
                    {quiz.sections.length > 1 && `${plural(quiz.sections.length, 'seção', 'seções')} · `}
                    {plural(questionCount(quiz), 'pergunta', 'perguntas')} · {plural(points, 'ponto', 'pontos')} ·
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
