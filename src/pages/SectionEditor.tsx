import { questionTimeLimit, sectionName, sectionTimeLimit } from '../quiz/structure'
import type { Question, QuestionKind, Quiz, Section, TimeLimit } from '../quiz/types'
import type { QuizValidation } from '../quiz/validation'
import { languageName, secondLanguage } from '../quiz/languages'
import BilingualField from './BilingualField'
import QuestionEditor from './QuestionEditor'
import TimeLimitField from './TimeLimitField'

type Props = {
  quiz: Quiz
  section: Section
  index: number
  /** Quantas perguntas vêm antes desta seção, para numerar no quiz inteiro. */
  offset: number
  problems: QuizValidation | null
  onChange: (section: Section) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
  onAddQuestion: (kind: QuestionKind) => void
  onMoveQuestion: (questionIndex: number, direction: -1 | 1) => void
  onDuplicateQuestion: (questionIndex: number) => void
  onRemoveQuestion: (questionIndex: number) => void
}

export default function SectionEditor({
  quiz,
  section,
  index,
  offset,
  problems,
  onChange,
  onMove,
  onRemove,
  onAddQuestion,
  onMoveQuestion,
  onDuplicateQuestion,
  onRemoveQuestion,
}: Props) {
  const isFirst = index === 0
  const isLast = index === quiz.sections.length - 1
  const limit = sectionTimeLimit(quiz, section)
  const overrides = section.questions.filter((question) => question.timeLimit !== 'inherit').length
  const sectionProblems = problems?.sections[section.id]
  const titleId = `section-${section.id}-title`
  const languages = { primary: quiz.languages.primary, second: secondLanguage(quiz) }

  function setQuestion(questionIndex: number, question: Question) {
    onChange({ ...section, questions: section.questions.map((q, i) => (i === questionIndex ? question : q)) })
  }

  function setTimeLimit(timeLimit: TimeLimit) {
    onChange({ ...section, timeLimit })
  }

  const totalQuestions = quiz.sections.reduce((sum, s) => sum + s.questions.length, 0)

  return (
    <section className={`section${sectionProblems ? ' has-problems' : ''}`} aria-labelledby={titleId}>
      <header className="section-header">
        <h2 id={titleId}>{sectionName(section, index)}</h2>
        <div className="actions compact">
          <button type="button" className="button ghost" onClick={() => onMove(-1)} disabled={isFirst} aria-label="Mover seção para cima">
            ↑
          </button>
          <button type="button" className="button ghost" onClick={() => onMove(1)} disabled={isLast} aria-label="Mover seção para baixo">
            ↓
          </button>
          <button type="button" className="button ghost danger" onClick={onRemove} disabled={quiz.sections.length === 1}>
            Remover seção
          </button>
        </div>
      </header>

      <div className="section-settings">
        <BilingualField
          label="Tema da seção"
          languages={languages}
          value={section.title}
          translated={section.translatedTitle}
          placeholder={`Ex.: Cinema, Geografia, Rodada relâmpago (sem nome: "Seção ${index + 1}")`}
          translatedPlaceholder={languages.second ? `O tema em ${languageName(languages.second)}` : undefined}
          onChange={(title) => onChange({ ...section, title })}
          onTranslatedChange={(translatedTitle) => onChange({ ...section, translatedTitle })}
        />
        <TimeLimitField
          label="Cronômetro da seção"
          value={section.timeLimit}
          inherited={{ from: 'ao quiz', limit: quiz.timeLimit === 'none' ? null : quiz.timeLimit }}
          onChange={setTimeLimit}
        />
      </div>
      <BilingualField
        label="Descrição do tema (opcional)"
        languages={languages}
        rows={2}
        value={section.description}
        translated={section.translatedDescription}
        placeholder="Aparece na tela do tema, antes da primeira pergunta da seção"
        translatedPlaceholder={languages.second ? `A descrição em ${languageName(languages.second)} (opcional)` : undefined}
        onChange={(description) => onChange({ ...section, description })}
        onTranslatedChange={(translatedDescription) => onChange({ ...section, translatedDescription })}
      />
      {overrides > 0 && (
        <p className="section-note muted">
          {overrides === 1 ? '1 pergunta tem' : `${overrides} perguntas têm`} cronômetro próprio.{' '}
          <button
            type="button"
            className="link-button"
            onClick={() =>
              onChange({ ...section, questions: section.questions.map((q) => ({ ...q, timeLimit: 'inherit' as const })) })
            }
          >
            Usar o da seção em todas
          </button>
        </p>
      )}

      {sectionProblems && (
        <ul className="problems" role="alert">
          {sectionProblems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}

      <div className="questions">
        {section.questions.map((question, questionIndex) => (
          <QuestionEditor
            key={question.id}
            question={question}
            number={offset + questionIndex + 1}
            canMoveUp={!(isFirst && questionIndex === 0)}
            canMoveDown={!(isLast && questionIndex === section.questions.length - 1)}
            canRemove={totalQuestions > 1}
            sectionLimit={limit}
            languages={languages}
            problems={problems?.questions[question.id]}
            onChange={(updated) => setQuestion(questionIndex, updated)}
            onMove={(direction) => onMoveQuestion(questionIndex, direction)}
            onDuplicate={() => onDuplicateQuestion(questionIndex)}
            onRemove={() => onRemoveQuestion(questionIndex)}
          />
        ))}
      </div>

      <div className="add-question">
        <button type="button" className="button" onClick={() => onAddQuestion('multiple')}>
          + Múltipla escolha
        </button>
        <button type="button" className="button" onClick={() => onAddQuestion('open')}>
          + Resposta aberta
        </button>
        <button type="button" className="button" onClick={() => onAddQuestion('music')}>
          + Qual é a música?
        </button>
      </div>
      <p className="muted section-summary">
        {section.questions.length} {section.questions.length === 1 ? 'pergunta' : 'perguntas'} nesta seção
        {section.questions.length > 0 &&
          ` · ${
            section.questions.every((q) => questionTimeLimit(quiz, section, q) === null)
              ? 'sem cronômetro'
              : 'com cronômetro'
          }`}
      </p>
    </section>
  )
}
