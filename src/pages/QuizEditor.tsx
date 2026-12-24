import { useEffect, useState, type FormEvent } from 'react'
import { createQuestion, createSection, duplicateQuestion } from '../quiz/factory'
import { saveQuiz } from '../quiz/storage'
import { allQuestions, formatDuration, questionCount, questionTimeLimit, totalPoints } from '../quiz/structure'
import { languageName, secondLanguage } from '../quiz/languages'
import type { AutoReveal, Language, Languages, QuestionKind, Quiz, Section } from '../quiz/types'
import { DEFAULT_AUTO_REVEAL, LANGUAGES, MAX_REVEAL_DELAY } from '../quiz/types'
import { validateQuiz } from '../quiz/validation'
import { navigate, paths } from '../router'
import { askConfirm } from '../ui/confirm'
import BilingualField from './BilingualField'
import SectionEditor from './SectionEditor'
import TimeLimitField from './TimeLimitField'

type Props = {
  initial: Quiz
  isNew: boolean
}

/** 1.5 → "1,5 s". */
function formatSeconds(seconds: number): string {
  return `${Number.isFinite(seconds) ? seconds.toLocaleString('pt-BR') : '?'} s`
}

function SecondsField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="seconds-input">
        <input
          type="number"
          min={0}
          max={MAX_REVEAL_DELAY}
          step={0.5}
          value={Number.isNaN(value) ? '' : value}
          onChange={(event) => onChange(event.target.valueAsNumber)}
        />
        segundos
      </span>
      <span className="muted small">{hint}</span>
    </label>
  )
}

function LanguageSelect({ label, value, onChange }: { label: string; value: Language; onChange: (value: Language) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as Language)}>
        {(Object.keys(LANGUAGES) as Language[]).map((language) => (
          <option key={language} value={language}>
            {LANGUAGES[language]}
          </option>
        ))}
      </select>
    </label>
  )
}

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export default function QuizEditor({ initial, isNew }: Props) {
  const [quiz, setQuiz] = useState(initial)
  const [showProblems, setShowProblems] = useState(false)
  // As configurações avançadas já abrem se o quiz usa tempos diferentes do padrão.
  const [showAdvanced, setShowAdvanced] = useState(
    () =>
      initial.autoReveal.questionDelay !== DEFAULT_AUTO_REVEAL.questionDelay ||
      initial.autoReveal.optionInterval !== DEFAULT_AUTO_REVEAL.optionInterval,
  )

  const dirty = JSON.stringify(quiz) !== JSON.stringify(initial)
  const validation = validateQuiz(quiz)

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function setAutoReveal(patch: Partial<AutoReveal>) {
    setQuiz((current) => ({ ...current, autoReveal: { ...current.autoReveal, ...patch } }))
  }

  function setLanguages(patch: Partial<Languages>) {
    setQuiz((current) => ({ ...current, languages: { ...current.languages, ...patch } }))
  }

  function updateSections(update: (sections: Section[]) => Section[]) {
    setQuiz((current) => ({ ...current, sections: update(current.sections) }))
  }

  function updateSection(sectionId: string, update: (section: Section) => Section) {
    updateSections((sections) => sections.map((section) => (section.id === sectionId ? update(section) : section)))
  }

  function moveSection(index: number, direction: -1 | 1) {
    updateSections((sections) => {
      const target = index + direction
      if (target < 0 || target >= sections.length) return sections
      const next = [...sections]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  async function removeSection(section: Section, index: number) {
    const hasContent = section.questions.some((question) => question.text.trim())
    if (hasContent) {
      const name = section.title.trim() || `Seção ${index + 1}`
      const ok = await askConfirm(
        `Remover a seção "${name}" e ${plural(section.questions.length, 'pergunta', 'perguntas')}?`,
        'Remover',
      )
      if (!ok) return
    }
    updateSections((sections) => sections.filter((s) => s.id !== section.id))
  }

  /** Move a pergunta dentro da seção; na ponta, passa para a seção vizinha. */
  function moveQuestion(sectionIndex: number, questionIndex: number, direction: -1 | 1) {
    updateSections((current) => {
      const sections = current.map((section) => ({ ...section, questions: [...section.questions] }))
      const questions = sections[sectionIndex].questions
      const target = questionIndex + direction
      if (target >= 0 && target < questions.length) {
        ;[questions[questionIndex], questions[target]] = [questions[target], questions[questionIndex]]
        return sections
      }
      const neighbour = sections[sectionIndex + direction]
      if (!neighbour) return current
      const [moved] = questions.splice(questionIndex, 1)
      if (direction < 0) neighbour.questions.push(moved)
      else neighbour.questions.unshift(moved)
      return sections
    })
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!validation.ok) {
      setShowProblems(true)
      requestAnimationFrame(() =>
        document.querySelector('.has-problems, .quiz-problems')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      )
      return
    }
    saveQuiz({
      ...quiz,
      title: quiz.title.trim(),
      translatedTitle: quiz.translatedTitle.trim(),
      description: quiz.description.trim(),
      translatedDescription: quiz.translatedDescription.trim(),
      sections: quiz.sections.map((section) => ({
        ...section,
        title: section.title.trim(),
        translatedTitle: section.translatedTitle.trim(),
        description: section.description.trim(),
        translatedDescription: section.translatedDescription.trim(),
      })),
    })
    navigate(paths.home)
  }

  async function handleCancel() {
    if (dirty && !(await askConfirm('Descartar as alterações que não foram salvas?', 'Descartar'))) return
    navigate(paths.home)
  }

  const second = secondLanguage(quiz)
  const editorLanguages = { primary: quiz.languages.primary, second }
  const count = questionCount(quiz)
  const points = totalPoints(quiz)
  const timedSeconds = allQuestions(quiz).reduce((sum, { question, section }) => {
    const limit = questionTimeLimit(quiz, section, question)
    return sum + (limit !== null && Number.isFinite(limit) ? limit : 0)
  }, 0)

  const offsets = quiz.sections.map((_, index) =>
    quiz.sections.slice(0, index).reduce((sum, section) => sum + section.questions.length, 0),
  )

  return (
    <main className="page">
      <form onSubmit={handleSave} noValidate>
        <header className="page-header">
          <div>
            <a
              className="back"
              href={paths.home}
              onClick={(event) => {
                event.preventDefault()
                handleCancel()
              }}
            >
              ← Meus quizzes
            </a>
            <h1>{isNew ? 'Novo quiz' : 'Editar quiz'}</h1>
          </div>
        </header>

        <section className="card">
          <div className={`languages-box${quiz.languages.bilingual ? ' on' : ''}`}>
            <label className="check">
              <input
                type="checkbox"
                checked={quiz.languages.bilingual}
                onChange={(event) => setLanguages({ bilingual: event.target.checked })}
              />
              Quiz bilíngue
            </label>
            {quiz.languages.bilingual ? (
              <>
                <div className="language-pickers">
                  <LanguageSelect label="Língua 1" value={quiz.languages.primary} onChange={(primary) => setLanguages({ primary })} />
                  <span className="language-arrow" aria-hidden="true">
                    +
                  </span>
                  <LanguageSelect
                    label="Língua 2"
                    value={quiz.languages.secondary}
                    onChange={(secondary) => setLanguages({ secondary })}
                  />
                </div>
                <p className="muted small">
                  {second
                    ? `Cada texto ganha um campo em ${languageName(second)}. Você escreve as duas versões, e a tela dos jogadores mostra as duas juntas, com a segunda em outra cor.`
                    : 'Escolha duas línguas diferentes.'}
                </p>
              </>
            ) : (
              <p className="muted small">Para grupos de várias nacionalidades: escreva cada pergunta em duas línguas.</p>
            )}
          </div>
          <BilingualField
            label="Título"
            languages={editorLanguages}
            value={quiz.title}
            translated={quiz.translatedTitle}
            placeholder="Ex.: Quinta do Conhecimento #12"
            translatedPlaceholder={second ? `O título em ${languageName(second)}` : undefined}
            autoFocus={isNew}
            onChange={(title) => setQuiz({ ...quiz, title })}
            onTranslatedChange={(translatedTitle) => setQuiz({ ...quiz, translatedTitle })}
          />
          <BilingualField
            label="Descrição (opcional)"
            languages={editorLanguages}
            rows={2}
            value={quiz.description}
            translated={quiz.translatedDescription}
            placeholder="Tema, regras da rodada, observações para quem apresenta…"
            translatedPlaceholder={second ? `A descrição em ${languageName(second)} (opcional)` : undefined}
            onChange={(description) => setQuiz({ ...quiz, description })}
            onTranslatedChange={(translatedDescription) => setQuiz({ ...quiz, translatedDescription })}
          />
          <TimeLimitField
            label="Cronômetro padrão das perguntas"
            value={quiz.timeLimit}
            onChange={(timeLimit) => setQuiz({ ...quiz, timeLimit: timeLimit === 'inherit' ? 'none' : timeLimit })}
          />
          <p className="muted hint">
            Vale para todas as perguntas. Cada seção, e cada pergunta, pode usar um tempo diferente.
          </p>
          <label className="check">
            <input
              type="checkbox"
              checked={quiz.autoReveal.enabled}
              onChange={(event) => setAutoReveal({ enabled: event.target.checked })}
            />
            Revelar as alternativas automaticamente
          </label>
          <p className="muted hint">
            {quiz.autoReveal.enabled
              ? `Ao entrar na pergunta, aparece só o enunciado; ${formatSeconds(quiz.autoReveal.questionDelay)} depois surgem as alternativas, uma a cada ${formatSeconds(quiz.autoReveal.optionInterval)}, e o cronômetro começa sozinho.`
              : 'Desligado: tudo aparece de uma vez e quem apresenta inicia o cronômetro.'}
          </p>
          <button
            type="button"
            className="button ghost advanced-toggle"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            {showAdvanced ? '▾' : '▸'} Configurações avançadas
          </button>
          {showAdvanced && (
            <div className="advanced">
              <h3>Ritmo da revelação automática</h3>
              {!quiz.autoReveal.enabled && (
                <p className="muted small">Só vale com "Revelar as alternativas automaticamente" ligado.</p>
              )}
              <div className="advanced-row">
                <SecondsField
                  label="Antes das alternativas"
                  hint="Tempo só com o enunciado na tela."
                  value={quiz.autoReveal.questionDelay}
                  onChange={(questionDelay) => setAutoReveal({ questionDelay })}
                />
                <SecondsField
                  label="Entre uma alternativa e outra"
                  hint="Tempo até a próxima alternativa aparecer."
                  value={quiz.autoReveal.optionInterval}
                  onChange={(optionInterval) => setAutoReveal({ optionInterval })}
                />
              </div>
              <button
                type="button"
                className="link-button advanced-toggle"
                onClick={() =>
                  setAutoReveal({
                    questionDelay: DEFAULT_AUTO_REVEAL.questionDelay,
                    optionInterval: DEFAULT_AUTO_REVEAL.optionInterval,
                  })
                }
              >
                Voltar aos tempos padrão ({formatSeconds(DEFAULT_AUTO_REVEAL.questionDelay)} e{' '}
                {formatSeconds(DEFAULT_AUTO_REVEAL.optionInterval)})
              </button>
            </div>
          )}
          {showProblems && validation.quiz.length > 0 && (
            <ul className="problems quiz-problems" role="alert">
              {validation.quiz.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
        </section>

        <div className="sections">
          {quiz.sections.map((section, sectionIndex) => {
            return (
              <SectionEditor
                key={section.id}
                quiz={quiz}
                section={section}
                index={sectionIndex}
                offset={offsets[sectionIndex]}
                problems={showProblems ? validation : null}
                onChange={(updated) => updateSection(section.id, () => updated)}
                onMove={(direction) => moveSection(sectionIndex, direction)}
                onRemove={() => removeSection(section, sectionIndex)}
                onAddQuestion={(kind: QuestionKind) =>
                  updateSection(section.id, (s) => ({ ...s, questions: [...s.questions, createQuestion(kind)] }))
                }
                onMoveQuestion={(questionIndex, direction) => moveQuestion(sectionIndex, questionIndex, direction)}
                onDuplicateQuestion={(questionIndex) =>
                  updateSection(section.id, (s) => ({
                    ...s,
                    questions: [
                      ...s.questions.slice(0, questionIndex + 1),
                      duplicateQuestion(s.questions[questionIndex]),
                      ...s.questions.slice(questionIndex + 1),
                    ],
                  }))
                }
                onRemoveQuestion={(questionIndex) =>
                  updateSection(section.id, (s) => ({ ...s, questions: s.questions.filter((_, i) => i !== questionIndex) }))
                }
              />
            )
          })}
        </div>

        <button type="button" className="button add-section" onClick={() => updateSections((sections) => [...sections, createSection()])}>
          + Nova seção
        </button>

        <footer className="save-bar">
          <span className="muted">
            {plural(quiz.sections.length, 'seção', 'seções')} · {plural(count, 'pergunta', 'perguntas')} ·{' '}
            {plural(points, 'ponto', 'pontos')}
            {timedSeconds > 0 && ` · ${formatDuration(timedSeconds)} de cronômetro`}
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
