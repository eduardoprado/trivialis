import { useEffect } from 'react'
import { clearGame, saveGame } from '../../game/storage'
import { questionScore } from '../../game/score'
import type { Game, PartialHit } from '../../game/types'
import { navigate, paths } from '../../router'
import { askConfirm } from '../../ui/confirm'
import { languageTag, secondLanguage, translationOf } from '../../quiz/languages'
import { allQuestions, describeLimit, musicAnswerLines, questionTimeLimit, sectionName, splitPointsOf } from '../../quiz/structure'
import { unlockAudio } from '../../ui/beep'
import { advanceTo, enterQuestion, enterSection, musicWindow, opensSection, sequenceDone, sequenceFor, skipSequence, visibleOptions } from '../../game/sequence'
import { isRunning, pauseTimer as pause, startTimer as start } from '../../game/timer'
import type { AudienceView } from '../../game/types'
import { useNow } from '../../ui/useNow'
import Countdown from './Countdown'
import { useMediaUrl } from '../../quiz/media'
import type { MusicQuestion, QuestionMedia } from '../../quiz/types'
import MusicPlayer from '../../ui/MusicPlayer'
import { CoverImage } from '../../ui/cover'
import AudiencePanel from './AudiencePanel'
import Scoreboard from './Scoreboard'

const LETTERS = 'ABCDEF'

export default function GameQuestion({ game }: { game: Game }) {
  const { quiz, current, revealed } = game
  const entries = allQuestions(quiz)
  const { question, section, sectionIndex } = entries[current]
  const isLast = current === entries.length - 1
  const hitIds = game.correct[question.id] ?? []
  const split = splitPointsOf(question)
  const limit = questionTimeLimit(quiz, section, question)
  const timer = game.timer?.questionId === question.id ? game.timer : null
  const firstOfSection = current === 0 || entries[current - 1].sectionIndex !== sectionIndex
  const next = entries[current + 1]
  const sequence = revealed ? null : sequenceFor(game, question)
  const now = useNow(sequence !== null)
  const shown = visibleOptions(quiz, question, sequence, now)
  const inSequence = sequence !== null && !sequenceDone(quiz, question, sequence, now)
  const opening = opensSection(quiz, current)
  /** A pergunta ainda não começou para os jogadores: eles veem o tema ou o placar, e nada está correndo. */
  const waiting = !revealed && game.audienceView !== 'question' && timer === null && (sequence === null || sequence.startedAt === null)
  /** Na tela do tema que abre a seção. */
  const intro = waiting && opening && game.audienceView === 'section'
  const second = secondLanguage(quiz)
  /** Tradução para mostrar a quem apresenta, ou null. */
  const tr = (original: string, translated: string) => (second ? translationOf(original, translated) : null)
  const translatedQuestion = tr(question.text, question.translatedText)
  const translatedSection = section.title.trim() ? tr(section.title, section.translatedTitle) : null
  const translatedDescription = tr(section.description, section.translatedDescription)

  function update(patch: Partial<Game>) {
    saveGame({ ...game, ...patch })
  }

  // Avançar ou voltar tira a tela dos jogadores do placar; a primeira pergunta de cada seção vem depois do tema.
  function forward() {
    // Sem isto, avançar a partir do tema entregaria a resposta de uma pergunta que ninguém viu.
    if (waiting) setView('question')
    else if (!revealed) update({ revealed: true, timer: pausedTimer(), sequence: null, audienceView: 'question' })
    else if (isLast) update({ finished: true, podiumStage: 0, timer: null, sequence: null, audienceView: 'question' })
    else update(advanceTo(game, current + 1))
  }

  function back() {
    if (revealed) update({ revealed: false, audienceView: 'question' })
    else if (opening && !intro) update(enterSection(game, current))
    // Voltar para uma pergunta já jogada mostra a resposta, para dar para corrigir quem acertou.
    else if (current > 0) update({ current: current - 1, revealed: true, timer: null, sequence: null, audienceView: 'question' })
  }

  /**
   * Trocar o que os jogadores veem. Se a revelação automática estava no meio, ela fica em espera
   * e recomeça do enunciado quando a pergunta volta para a tela.
   */
  function setView(view: AudienceView) {
    if (view === game.audienceView) return
    if (view !== 'question' && inSequence) {
      update({ audienceView: view, sequence: { questionId: question.id, startedAt: null }, timer: null })
    } else if (view === 'question' && sequence?.startedAt === null) {
      update(enterQuestion(game, current))
    } else {
      update({ audienceView: view })
    }
  }

  /** Ao revelar a resposta, o cronômetro para onde está. */
  function pausedTimer() {
    return limit === null ? timer : pause(timer, limit)
  }

  function startTimer() {
    if (limit === null) return
    unlockAudio()
    // Durante a revelação automática, iniciar o cronômetro mostra logo todas as alternativas.
    if (inSequence) {
      const patch = skipSequence(game, question)
      update({ ...patch, timer: patch.timer ?? start(question.id, null, limit), audienceView: 'question' })
      return
    }
    update({ timer: start(question.id, timer, limit), audienceView: 'question' })
  }

  function pauseTimer() {
    update({ timer: pausedTimer() })
  }

  function toggleTimer() {
    if (isRunning(timer) && !inSequence) pauseTimer()
    else startTimer()
  }

  function toggleHit(teamId: string) {
    const next = hitIds.includes(teamId) ? hitIds.filter((id) => id !== teamId) : [...hitIds, teamId]
    update({ correct: { ...game.correct, [question.id]: next } })
  }

  /** As partes que o time acertou; as duas juntas contam como acerto completo. */
  function hasPart(teamId: string, part: PartialHit) {
    return hitIds.includes(teamId) || game.partial[question.id]?.[teamId] === part
  }

  function togglePart(teamId: string, part: PartialHit) {
    const other: PartialHit = part === 'song' ? 'artist' : 'song'
    const now = !hasPart(teamId, part)
    const hasOther = hasPart(teamId, other)
    const { [teamId]: _removed, ...partial } = game.partial[question.id] ?? {}
    if (now !== hasOther) partial[teamId] = now ? part : other
    const others = hitIds.filter((id) => id !== teamId)
    update({
      correct: { ...game.correct, [question.id]: now && hasOther ? [...others, teamId] : others },
      partial: { ...game.partial, [question.id]: partial },
    })
  }

  async function handleEnd() {
    if (await askConfirm('Encerrar a partida? O placar será perdido.', 'Encerrar')) {
      clearGame(quiz.id)
      navigate(paths.home)
    }
  }

  // Atalhos para quem apresenta: → avança, ← volta.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select')) return
      if (event.key === ' ') {
        // Com cronômetro, espaço sempre o controla, mesmo com o foco num botão: o botão de avançar
        // muda de função ("Revelar resposta") e apertá-lo sem querer entregaria a resposta.
        if (revealed || intro || limit === null) return
        toggleTimer()
      } else if (event.key === 'ArrowRight') forward()
      else if (event.key === 'ArrowLeft') back()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const forwardLabel = intro
    ? 'Começar perguntas'
    : waiting
      ? 'Mostrar pergunta'
      : !revealed
        ? 'Revelar resposta'
        : isLast
          ? 'Ver resultado'
          : opensSection(quiz, current + 1)
            ? 'Próxima seção'
            : 'Próxima pergunta'
  const progress = ((current + (revealed ? 1 : 0)) / entries.length) * 100

  return (
    <main className="page play">
      <header className="play-header">
        <a className="back" href={paths.home}>
          ← Meus quizzes
        </a>
        <span className="muted play-title">{quiz.title}</span>
        <button type="button" className="button ghost danger" onClick={handleEnd}>
          Encerrar partida
        </button>
      </header>
      <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: `${progress}%` }} />
      </div>

      <div className="play-layout">
        <section className="card stage" aria-live="polite">
          {intro ? (
            <>
              <p className="section-label new">
                Tema da seção {sectionIndex + 1} de {quiz.sections.length}
              </p>
              <h1 className="question-text">{sectionName(section, sectionIndex)}</h1>
              {translatedSection && (
                <p className="question-translation" lang={second ?? undefined}>
                  <span className="lang-tag" aria-hidden="true">
                    {languageTag(second!)}
                  </span>
                  {translatedSection}
                </p>
              )}
              {section.description.trim() && <p className="section-description">{section.description}</p>}
              {translatedDescription && (
                <p className="section-description second-text" lang={second ?? undefined}>
                  {translatedDescription}
                </p>
              )}
            </>
          ) : (
            <>
              {quiz.sections.length > 1 && (
                <p className={`section-label${firstOfSection && !revealed ? ' new' : ''}`}>
                  {firstOfSection && !revealed ? 'Nova seção: ' : ''}
                  {sectionName(section, sectionIndex)}
                  {translatedSection && (
                    <span className="second-text" lang={second ?? undefined}>
                      {' '}
                      · {translatedSection}
                    </span>
                  )}
                </p>
              )}
              <p className="question-count">
                Pergunta {current + 1} de {entries.length} · {split ? `música ${split.song}, artista ${split.artist}, os dois ${question.points} pontos` : `${question.points} ${question.points === 1 ? 'ponto' : 'pontos'}`}
                {limit !== null && ` · ${describeLimit(limit)}`}
              </p>
              <h1 className="question-text">{question.text}</h1>
              {translatedQuestion && (
                <p className="question-translation" lang={second ?? undefined}>
                  <span className="lang-tag" aria-hidden="true">
                    {languageTag(second!)}
                  </span>
                  {translatedQuestion}
                </p>
              )}

              {question.media && <HostMedia key={question.media.id} media={question.media} />}

              {question.kind === 'music' ? (
                <>
                  {/* Montado também depois de revelar, para dar para tocar de novo; revelar para o trecho. */}
                  <MusicPlayer key={question.id} question={question} schedule={revealed ? null : musicWindow(quiz, question, sequence)} />
                  {revealed || game.hostSeesAnswer ? (
                    <HostMusicAnswer question={question} peek={!revealed} />
                  ) : (
                    <p className="open-answer muted">Qual é a música: os times escrevem a resposta.</p>
                  )}
            </>
          ) : question.kind === 'multiple' ? (
            <ol className="answer-options">
              {question.options.map((option, index) => {
                const isCorrect = index === question.correctIndex
                const state = revealed ? (isCorrect ? ' correct' : ' wrong') : isCorrect && game.hostSeesAnswer ? ' peek' : ''
                const notYet = !revealed && index >= shown ? ' not-yet' : ''
                return (
                  <li key={index} className={`answer-option${state}${notYet}`}>
                    <span className="letter">{LETTERS[index]}</span>
                    <span className="option-texts-play">
                      <span>{option}</span>
                      {tr(option, question.translatedOptions[index] ?? '') && (
                        <span className="second-text" lang={second ?? undefined}>
                          {tr(option, question.translatedOptions[index] ?? '')}
                        </span>
                      )}
                    </span>
                    {!revealed && isCorrect && game.hostSeesAnswer && <span className="peek-tag">correta</span>}
                    {revealed && isCorrect && <span className="sr-only"> (correta)</span>}
                  </li>
                )
              })}
            </ol>
          ) : revealed ? (
            <p className="open-answer">
              <span className="muted">Resposta:</span> <strong>{question.answer}</strong>
              {tr(question.answer, question.translatedAnswer) && (
                <span className="second-text" lang={second ?? undefined}>
                  {' '}
                  · {tr(question.answer, question.translatedAnswer)}
                </span>
              )}
            </p>
          ) : game.hostSeesAnswer ? (
            <p className="open-answer peek">
              <span className="muted">Resposta (ainda não revelada):</span> <strong>{question.answer}</strong>
              {tr(question.answer, question.translatedAnswer) && (
                <span className="second-text" lang={second ?? undefined}>
                  {' '}
                  · {tr(question.answer, question.translatedAnswer)}
                </span>
              )}
            </p>
          ) : (
            <p className="open-answer muted">Resposta aberta: os times escrevem a resposta.</p>
          )}

          {inSequence && (
            <div className="sequence-status" role="status">
              <span>
                {sequence?.startedAt === null
                  ? question.kind === 'music'
                    ? 'Trecho em espera: toca quando a pergunta voltar para a tela dos jogadores.'
                    : 'Revelação automática em espera: começa quando a pergunta voltar para a tela dos jogadores.'
                  : question.kind === 'music'
                    ? now < (musicWindow(quiz, question, sequence)?.from ?? 0)
                      ? 'Os jogadores estão lendo o enunciado; o trecho toca em instantes…'
                      : 'Tocando o trecho; o cronômetro começa quando ele acabar.'
                  : shown === 0
                    ? 'Os jogadores estão vendo só o enunciado…'
                    : `Mostrando as alternativas: ${shown} de ${question.kind === 'multiple' ? question.options.length : 0}…`}
              </span>
              {sequence?.startedAt !== null && (
                <button type="button" className="button ghost" onClick={() => update(skipSequence(game, question))}>
                  {question.kind === 'music' ? 'Parar e começar o cronômetro' : 'Mostrar tudo agora'}
                </button>
              )}
            </div>
          )}

          {!revealed && limit !== null && (
            <Countdown
              key={question.id}
              limit={limit}
              timer={timer}
              sound
              pendingLabel={question.kind === 'music' ? 'Começa depois do trecho' : undefined}
              controls={{ onStart: startTimer, onPause: pauseTimer, onReset: () => update({ timer: null }) }}
            />
          )}

          {revealed && (
            <fieldset className="hits">
              <legend>{split ? 'Quem acertou o quê?' : 'Quem acertou?'}</legend>
              {split ? (
                <ul className="split-hits">
                  {game.teams.map((team) => {
                    const score = questionScore(game, question, team.id)
                    return (
                      <li key={team.id}>
                        <span className="team-name">{team.name}</span>
                        {(
                          [
                            ['song', 'Música'],
                            ['artist', 'Artista'],
                          ] as [PartialHit, string][]
                        ).map(([part, label]) => {
                          const on = hasPart(team.id, part)
                          return (
                            <button
                              key={part}
                              type="button"
                              className={`button hit${on ? ' on' : ''}`}
                              aria-pressed={on}
                              aria-label={`${label}: ${team.name}`}
                              onClick={() => togglePart(team.id, part)}
                            >
                              {on ? '✓ ' : ''}
                              {label}
                            </button>
                          )
                        })}
                        <span className={`split-score${score > 0 ? '' : ' muted'}`}>{score > 0 ? `+${score}` : '0'}</span>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <div className="hit-buttons">
                  {game.teams.map((team) => {
                    const hit = hitIds.includes(team.id)
                    return (
                      <button
                        key={team.id}
                        type="button"
                        className={`button hit${hit ? ' on' : ''}`}
                        aria-pressed={hit}
                        onClick={() => toggleHit(team.id)}
                      >
                        {hit ? '✓ ' : ''}
                        {team.name}
                      </button>
                    )
                  })}
                </div>
              )}
            </fieldset>
          )}

            </>
          )}

          <div className="stage-controls">
            <button type="button" className="button" onClick={back} disabled={current === 0 && !revealed && (intro || !opening)}>
              Voltar
            </button>
            <button type="button" className="button primary" onClick={forward}>
              {forwardLabel}
            </button>
          </div>
          {intro ? (
            <p className="next-up muted">
              <span>Primeira pergunta:</span> {question.text}
            </p>
          ) : next && (
            <p className="next-up muted">
              <span>A seguir{next.sectionIndex !== sectionIndex ? ` (nova seção: ${sectionName(next.section, next.sectionIndex)})` : ''}:</span>{' '}
              {next.question.text}
            </p>
          )}
        </section>

        <div className="side">
          <AudiencePanel game={game} onChange={update} onView={setView} />
          <Scoreboard game={game} />
        </div>
      </div>
      <p className="muted shortcut-hint">Atalhos: → avança, ← volta{limit !== null ? ', espaço inicia e pausa o cronômetro' : ''}.</p>
    </main>
  )
}

/**
 * Mídia da pergunta para quem apresenta. A música toca aqui: a tela dos jogadores costuma ser outra
 * janela no mesmo computador, então o som sai no mesmo alto-falante. Ao trocar de pergunta, a música para.
 */
function HostMedia({ media }: { media: QuestionMedia }) {
  const source = useMediaUrl(media.id)
  if (source.status === 'loading') return null
  if (source.status === 'missing') {
    return <p className="media-error">{media.kind === 'image' ? 'Imagem' : 'Música'} não encontrada neste navegador.</p>
  }
  return media.kind === 'image' ? (
    <img className="host-media-image" src={source.url} alt={media.name} />
  ) : (
    <div className="host-media-audio">
      <span className="muted small">Música da pergunta: {media.name}</span>
      <audio src={source.url} controls preload="auto" />
    </div>
  )
}

/** Resposta da pergunta de música para quem apresenta, com a capa pequena. */
function HostMusicAnswer({ question, peek }: { question: MusicQuestion; peek: boolean }) {
  const { title, artist, details } = musicAnswerLines(question)
  return (
    <div className={`host-music-answer${peek ? ' peek' : ''}`}>
      <CoverImage question={question} />
      <div>
        <span className="muted small">{peek ? 'Resposta (ainda não revelada)' : 'Resposta'}</span>
        {title && <strong>{title}</strong>}
        {artist && <span>{artist}</span>}
        {details && <span className="muted">{details}</span>}
      </div>
    </div>
  )
}
