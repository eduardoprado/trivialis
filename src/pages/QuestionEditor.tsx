import { changeQuestionKind } from '../quiz/factory'
import { splitPointsOf } from '../quiz/structure'
import { languageName, languageTag } from '../quiz/languages'
import BilingualField, { type EditorLanguages } from './BilingualField'
import type { Question, QuestionKind } from '../quiz/types'
import MediaField from './MediaField'
import MusicQuestionFields from './MusicQuestionFields'
import { PointsField, SplitPointsFields } from './PointsFields'
import TimeLimitField from './TimeLimitField'
import { MAX_OPTIONS, MIN_OPTIONS } from '../quiz/types'

type Props = {
  question: Question
  /** Número da pergunta no quiz inteiro, começando em 1. */
  number: number
  canMoveUp: boolean
  canMoveDown: boolean
  canRemove: boolean
  /** Tempo da seção, que a pergunta usa se não tiver o seu. */
  sectionLimit: number | null
  languages: EditorLanguages
  problems: string[] | undefined
  onChange: (question: Question) => void
  onMove: (direction: -1 | 1) => void
  onDuplicate: () => void
  onRemove: () => void
}

const LETTERS = 'ABCDEF'

export default function QuestionEditor({
  question,
  number,
  canMoveUp,
  canMoveDown,
  canRemove,
  sectionLimit,
  languages,
  problems,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
}: Props) {
  const prefix = `q-${question.id}`

  const { second } = languages

  function setOption(optionIndex: number, value: string, field: 'options' | 'translatedOptions' = 'options') {
    if (question.kind !== 'multiple') return
    const list = question[field].map((option, i) => (i === optionIndex ? value : option))
    onChange({ ...question, [field]: list })
  }

  function addOption() {
    if (question.kind !== 'multiple' || question.options.length >= MAX_OPTIONS) return
    onChange({ ...question, options: [...question.options, ''], translatedOptions: [...question.translatedOptions, ''] })
  }

  function removeOption(optionIndex: number) {
    if (question.kind !== 'multiple' || question.options.length <= MIN_OPTIONS) return
    const options = question.options.filter((_, i) => i !== optionIndex)
    const translatedOptions = question.translatedOptions.filter((_, i) => i !== optionIndex)
    let correctIndex = question.correctIndex
    if (optionIndex === correctIndex) correctIndex = 0
    else if (optionIndex < correctIndex) correctIndex -= 1
    onChange({ ...question, options, translatedOptions, correctIndex })
  }

  return (
    <section className={`card question${problems ? ' has-problems' : ''}`} aria-labelledby={`${prefix}-title`}>
      <header className="question-header">
        <h3 id={`${prefix}-title`}>Pergunta {number}</h3>
        <div className="actions compact">
          <button type="button" className="button ghost" onClick={() => onMove(-1)} disabled={!canMoveUp} aria-label="Mover para cima">
            ↑
          </button>
          <button
            type="button"
            className="button ghost"
            onClick={() => onMove(1)}
            disabled={!canMoveDown}
            aria-label="Mover para baixo"
          >
            ↓
          </button>
          <button type="button" className="button ghost" onClick={onDuplicate}>
            Duplicar
          </button>
          <button type="button" className="button ghost danger" onClick={onRemove} disabled={!canRemove}>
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
              ['music', 'Qual é a música?'],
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
        {/* Na pontuação por partes, os três valores ficam juntos, no quadro dela. */}
        {!splitPointsOf(question) && (
          <PointsField label="Pontos" value={question.points} onChange={(points) => onChange({ ...question, points })} />
        )}
      </div>

      {question.kind === 'music' && <SplitPointsFields question={question} onChange={onChange} />}

      <TimeLimitField
        label="Cronômetro"
        value={question.timeLimit}
        inherited={{ from: 'à seção', limit: sectionLimit }}
        onChange={(timeLimit) => onChange({ ...question, timeLimit })}
      />

      <BilingualField
        label="Enunciado"
        languages={languages}
        rows={2}
        value={question.text}
        translated={question.translatedText}
        placeholder={question.kind === 'music' ? 'Ex.: Preste atenção: qual é a banda?' : 'Ex.: Qual é o maior planeta do Sistema Solar?'}
        translatedPlaceholder={second ? `O mesmo enunciado em ${languageName(second)}` : undefined}
        onChange={(text) => onChange({ ...question, text })}
        onTranslatedChange={(translatedText) => onChange({ ...question, translatedText })}
      />

      {question.kind !== 'music' && <MediaField media={question.media} onChange={(media) => onChange({ ...question, media })} />}

      {question.kind === 'music' ? (
        <MusicQuestionFields question={question} prefix={prefix} onChange={onChange} />
      ) : question.kind === 'multiple' ? (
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
              {second ? (
                <div className="lang-pair option-texts">
                  <div className="lang-input">
                    <span className="lang-tag" aria-hidden="true">
                      {languageTag(languages.primary)}
                    </span>
                    <input
                      type="text"
                      lang={languages.primary}
                      value={option}
                      placeholder={`Alternativa ${LETTERS[optionIndex]}`}
                      aria-label={`Alternativa ${LETTERS[optionIndex]} em ${languageName(languages.primary)}`}
                      onChange={(event) => setOption(optionIndex, event.target.value)}
                    />
                  </div>
                  <div className="lang-input second">
                    <span className="lang-tag" aria-hidden="true">
                      {languageTag(second)}
                    </span>
                    <input
                      type="text"
                      lang={second}
                      value={question.translatedOptions[optionIndex] ?? ''}
                      placeholder={option.trim() || `Alternativa ${LETTERS[optionIndex]}`}
                      aria-label={`Alternativa ${LETTERS[optionIndex]} em ${languageName(second)} (vazio: igual à original)`}
                      onChange={(event) => setOption(optionIndex, event.target.value, 'translatedOptions')}
                    />
                  </div>
                </div>
              ) : (
                <input
                  type="text"
                  value={option}
                  placeholder={`Alternativa ${LETTERS[optionIndex]}`}
                  aria-label={`Texto da alternativa ${LETTERS[optionIndex]}`}
                  onChange={(event) => setOption(optionIndex, event.target.value)}
                />
              )}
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
          {second && (
            <p className="muted small">
              Em {languageName(second)}, deixe vazia a alternativa que não muda (números, nomes): ela aparece uma vez só.
            </p>
          )}
        </fieldset>
      ) : (
        <BilingualField
          label="Resposta esperada"
          languages={languages}
          value={question.answer}
          translated={question.translatedAnswer}
          placeholder="Ex.: Júpiter"
          translatedPlaceholder={question.answer.trim() ? `${question.answer.trim()} (vazio: igual)` : 'Vazio: igual à original'}
          onChange={(answer) => onChange({ ...question, answer })}
          onTranslatedChange={(translatedAnswer) => onChange({ ...question, translatedAnswer })}
        />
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
