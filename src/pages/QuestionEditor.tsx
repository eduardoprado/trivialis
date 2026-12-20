import { changeQuestionKind } from '../quiz/factory'
import type { Question, QuestionKind } from '../quiz/types'
import { MAX_OPTIONS, MIN_OPTIONS } from '../quiz/types'

type Props = {
  question: Question
  index: number
  total: number
  problems: string[] | undefined
  onChange: (question: Question) => void
  onMove: (direction: -1 | 1) => void
  onDuplicate: () => void
  onRemove: () => void
}

const LETTERS = 'ABCDEF'

export default function QuestionEditor({ question, index, total, problems, onChange, onMove, onDuplicate, onRemove }: Props) {
  const prefix = `q-${question.id}`

  function setOption(optionIndex: number, value: string) {
    if (question.kind !== 'multiple') return
    const options = question.options.map((option, i) => (i === optionIndex ? value : option))
    onChange({ ...question, options })
  }

  function addOption() {
    if (question.kind !== 'multiple' || question.options.length >= MAX_OPTIONS) return
    onChange({ ...question, options: [...question.options, ''] })
  }

  function removeOption(optionIndex: number) {
    if (question.kind !== 'multiple' || question.options.length <= MIN_OPTIONS) return
    const options = question.options.filter((_, i) => i !== optionIndex)
    let correctIndex = question.correctIndex
    if (optionIndex === correctIndex) correctIndex = 0
    else if (optionIndex < correctIndex) correctIndex -= 1
    onChange({ ...question, options, correctIndex })
  }

  return (
    <section className={`card question${problems ? ' has-problems' : ''}`} aria-labelledby={`${prefix}-title`}>
      <header className="question-header">
        <h3 id={`${prefix}-title`}>Pergunta {index + 1}</h3>
        <div className="actions compact">
          <button type="button" className="button ghost" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Mover para cima">
            ↑
          </button>
          <button
            type="button"
            className="button ghost"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label="Mover para baixo"
          >
            ↓
          </button>
          <button type="button" className="button ghost" onClick={onDuplicate}>
            Duplicar
          </button>
          <button type="button" className="button ghost danger" onClick={onRemove} disabled={total === 1}>
            Remover
          </button>
        </div>
      </header>

      <div className="row">
        <fieldset className="kind-picker">
          <legend>Tipo</legend>
          {(
            [
              ['multiple', 'Múltipla escolha'],
              ['open', 'Resposta aberta'],
            ] as [QuestionKind, string][]
          ).map(([kind, label]) => (
            <label key={kind} className={question.kind === kind ? 'selected' : undefined}>
              <input
                type="radio"
                name={`${prefix}-kind`}
                checked={question.kind === kind}
                onChange={() => onChange(changeQuestionKind(question, kind))}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="field points">
          <span>Pontos</span>
          <input
            type="number"
            min={1}
            step={1}
            value={Number.isNaN(question.points) ? '' : question.points}
            onChange={(event) => onChange({ ...question, points: event.target.valueAsNumber })}
          />
        </label>
      </div>

      <label className="field">
        <span>Enunciado</span>
        <textarea
          rows={2}
          value={question.text}
          placeholder="Ex.: Qual é o maior planeta do Sistema Solar?"
          onChange={(event) => onChange({ ...question, text: event.target.value })}
        />
      </label>

      {question.kind === 'multiple' ? (
        <fieldset className="options">
          <legend>Alternativas (marque a correta)</legend>
          {question.options.map((option, optionIndex) => (
            <div key={optionIndex} className={`option${optionIndex === question.correctIndex ? ' correct' : ''}`}>
              <input
                type="radio"
                name={`${prefix}-correct`}
                checked={optionIndex === question.correctIndex}
                onChange={() => onChange({ ...question, correctIndex: optionIndex })}
                aria-label={`Alternativa ${LETTERS[optionIndex]} é a correta`}
              />
              <span className="letter" aria-hidden="true">
                {LETTERS[optionIndex]}
              </span>
              <input
                type="text"
                value={option}
                placeholder={`Alternativa ${LETTERS[optionIndex]}`}
                aria-label={`Texto da alternativa ${LETTERS[optionIndex]}`}
                onChange={(event) => setOption(optionIndex, event.target.value)}
              />
              <button
                type="button"
                className="button ghost"
                onClick={() => removeOption(optionIndex)}
                disabled={question.options.length <= MIN_OPTIONS}
                aria-label={`Remover alternativa ${LETTERS[optionIndex]}`}
              >
                ×
              </button>
            </div>
          ))}
          {question.options.length < MAX_OPTIONS && (
            <button type="button" className="button ghost add-option" onClick={addOption}>
              + Alternativa
            </button>
          )}
        </fieldset>
      ) : (
        <label className="field">
          <span>Resposta esperada</span>
          <input
            type="text"
            value={question.answer}
            placeholder="Ex.: Júpiter"
            onChange={(event) => onChange({ ...question, answer: event.target.value })}
          />
        </label>
      )}

      {problems && (
        <ul className="problems" role="alert">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
    </section>
  )
}
