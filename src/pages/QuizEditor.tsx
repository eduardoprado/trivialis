import { useEffect, useState, type FormEvent } from 'react'
import { createQuestion, newId } from '../quiz/factory'
import { saveQuiz } from '../quiz/storage'
import type { Question, QuestionKind, Quiz } from '../quiz/types'
import { validateQuiz } from '../quiz/validation'
import { navigate, paths } from '../router'
import { askConfirm } from '../ui/confirm'
import QuestionEditor from './QuestionEditor'

type Props = {
  initial: Quiz
  isNew: boolean
}

export default function QuizEditor({ initial, isNew }: Props) {
  const [quiz, setQuiz] = useState(initial)
  const [showProblems, setShowProblems] = useState(false)

  const dirty = JSON.stringify(quiz) !== JSON.stringify(initial)
  const validation = validateQuiz(quiz)

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function updateQuestions(update: (questions: Question[]) => Question[]) {
    setQuiz((current) => ({ ...current, questions: update(current.questions) }))
  }

  function addQuestion(kind: QuestionKind) {
    updateQuestions((questions) => [...questions, createQuestion(kind)])
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    updateQuestions((questions) => {
      const target = index + direction
      if (target < 0 || target >= questions.length) return questions
      const next = [...questions]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!validation.ok) {
      setShowProblems(true)
      requestAnimationFrame(() => document.querySelector('.has-problems, .quiz-problems')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      return
    }
    saveQuiz({
      ...quiz,
      title: quiz.title.trim(),
      description: quiz.description.trim(),
    })
    navigate(paths.home)
  }

  async function handleCancel() {
    if (dirty && !(await askConfirm('Descartar as alterações que não foram salvas?', 'Descartar'))) return
    navigate(paths.home)
  }

  const totalPoints = quiz.questions.reduce((sum, question) => sum + (Number.isNaN(question.points) ? 0 : question.points), 0)

  return (
    <main className="page">
      <form onSubmit={handleSave} noValidate>
        <header className="page-header">
          <div>
            <a className="back" href={paths.home} onClick={(event) => { event.preventDefault(); handleCancel() }}>
              ← Meus quizzes
            </a>
            <h1>{isNew ? 'Novo quiz' : 'Editar quiz'}</h1>
          </div>
        </header>

        <section className="card">
          <label className="field">
            <span>Título</span>
            <input
              type="text"
              value={quiz.title}
              placeholder="Ex.: Quinta do Conhecimento #12"
              autoFocus={isNew}
              onChange={(event) => setQuiz({ ...quiz, title: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Descrição (opcional)</span>
            <textarea
              rows={2}
              value={quiz.description}
              placeholder="Tema, regras da rodada, observações para quem apresenta…"
              onChange={(event) => setQuiz({ ...quiz, description: event.target.value })}
            />
          </label>
          {showProblems && validation.quiz.length > 0 && (
            <ul className="problems quiz-problems" role="alert">
              {validation.quiz.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
        </section>

        <div className="questions">
          {quiz.questions.map((question, index) => (
            <QuestionEditor
              key={question.id}
              question={question}
              index={index}
              total={quiz.questions.length}
              problems={showProblems ? validation.questions[question.id] : undefined}
              onChange={(updated) => updateQuestions((questions) => questions.map((q) => (q.id === updated.id ? updated : q)))}
              onMove={(direction) => moveQuestion(index, direction)}
              onDuplicate={() =>
                updateQuestions((questions) => [
                  ...questions.slice(0, index + 1),
                  { ...structuredClone(question), id: newId() },
                  ...questions.slice(index + 1),
                ])
              }
              onRemove={() => updateQuestions((questions) => questions.filter((q) => q.id !== question.id))}
            />
          ))}
        </div>

        <div className="add-question">
          <button type="button" className="button" onClick={() => addQuestion('multiple')}>
            + Múltipla escolha
          </button>
          <button type="button" className="button" onClick={() => addQuestion('open')}>
            + Resposta aberta
          </button>
        </div>

        <footer className="save-bar">
          <span className="muted">
            {quiz.questions.length} {quiz.questions.length === 1 ? 'pergunta' : 'perguntas'} · {totalPoints}{' '}
            {totalPoints === 1 ? 'ponto' : 'pontos'}
          </span>
          <div className="actions">
            <button type="button" className="button" onClick={handleCancel}>
              Cancelar
            </button>
            <button type="submit" className="button primary">
              Salvar quiz
            </button>
          </div>
        </footer>
      </form>
    </main>
  )
}
