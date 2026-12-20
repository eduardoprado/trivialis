import { useState } from 'react'
import type { MusicQuestion, MusicSource } from '../quiz/types'
import { MAX_CLIP_DURATION } from '../quiz/types'
import { formatClock, isYouTubeClipLink, parseClock, parseYouTube } from '../quiz/youtube'
import { CoverImage } from '../ui/cover'
import MusicPlayer from '../ui/MusicPlayer'
import MediaField from './MediaField'

type Props = {
  question: MusicQuestion
  prefix: string
  onChange: (question: MusicQuestion) => void
}

/** Fonte, trecho e resposta (com capa) da pergunta "Qual é a música?". */
export default function MusicQuestionFields({ question, prefix, onChange }: Props) {
  const youtube = question.source === 'youtube' ? parseYouTube(question.youtubeUrl) : null
  const hasSource = question.source === 'youtube' ? youtube !== null : question.audio !== null
  const [previewing, setPreviewing] = useState(false)

  function setYoutubeUrl(youtubeUrl: string) {
    const link = parseYouTube(youtubeUrl)
    const previous = parseYouTube(question.youtubeUrl)
    // O início marcado no link (…?t=1m30s) vira o início do trecho, se for um link novo.
    const clipStart = link?.start != null && link.videoId !== previous?.videoId ? link.start : question.clipStart
    onChange({ ...question, youtubeUrl, clipStart })
  }

  return (
    <>
      <fieldset className="music-source">
        <legend>Música</legend>
        <div className="kind-picker">
          {(
            [
              ['youtube', 'Link do YouTube'],
              ['file', 'Arquivo de áudio'],
            ] as [MusicSource, string][]
          ).map(([source, label]) => (
            <label key={source} className={question.source === source ? 'selected' : undefined}>
              <input
                type="radio"
                name={`${prefix}-source`}
                checked={question.source === source}
                onChange={() => onChange({ ...question, source })}
              />
              {label}
            </label>
          ))}
        </div>

        {question.source === 'youtube' ? (
          <label className="field">
            <span>Link do vídeo</span>
            <input
              type="url"
              value={question.youtubeUrl}
              placeholder="https://www.youtube.com/watch?v=…"
              onChange={(event) => setYoutubeUrl(event.target.value)}
            />
            <span className="muted small">
              {isYouTubeClipLink(question.youtubeUrl)
                ? 'Links de clipe (youtube.com/clip/…) não servem: use o link do vídeo e marque o trecho abaixo.'
                : question.youtubeUrl.trim() && !youtube
                  ? 'Este link não parece ser de um vídeo do YouTube.'
                  : 'Dica: no YouTube, "Compartilhar → Começar em" gera um link que já marca o início do trecho. Na hora do quiz, precisa de internet.'}
            </span>
          </label>
        ) : (
          <MediaField
            media={question.audio}
            only="audio"
            label="Arquivo de áudio"
            hint="Fica guardado neste navegador; funciona sem internet."
            onChange={(audio) => onChange({ ...question, audio })}
          />
        )}

        <div className="row clip-fields">
          <ClockField
            label="Começa em"
            seconds={question.clipStart}
            onChange={(clipStart) => onChange({ ...question, clipStart })}
          />
          <label className="field clip-duration">
            <span>Toca por (segundos)</span>
            <input
              type="number"
              min={1}
              max={MAX_CLIP_DURATION}
              step={1}
              value={Number.isNaN(question.clipDuration) ? '' : question.clipDuration}
              onChange={(event) => onChange({ ...question, clipDuration: event.target.valueAsNumber })}
            />
          </label>
        </div>
        <p className="muted small">
          Na partida, o enunciado aparece, o trecho toca sozinho na tela de controle e, quando acaba, o cronômetro começa.
        </p>

        {hasSource &&
          (previewing ? (
            <div className="music-preview">
              <MusicPlayer question={question} showVideo />
              <button type="button" className="button ghost" onClick={() => setPreviewing(false)}>
                Fechar prévia
              </button>
            </div>
          ) : (
            <button type="button" className="button ghost music-preview-open" onClick={() => setPreviewing(true)}>
              ▶ Ouvir o trecho
            </button>
          ))}
      </fieldset>

      <fieldset className="music-answer">
        <legend>Resposta (aparece com a capa)</legend>
        <p className="muted small">Preencha o que os times devem acertar e o que quiser mostrar. Campos vazios não aparecem.</p>
        <div className="music-answer-grid">
          <TextField label="Música" value={question.songTitle} placeholder="Ex.: Bohemian Rhapsody" onChange={(songTitle) => onChange({ ...question, songTitle })} />
          <TextField label="Artista ou banda" value={question.artist} placeholder="Ex.: Queen" onChange={(artist) => onChange({ ...question, artist })} />
          <TextField label="Álbum" value={question.album} placeholder="Ex.: A Night at the Opera" onChange={(album) => onChange({ ...question, album })} />
          <TextField label="Ano" value={question.year} placeholder="Ex.: 1975" onChange={(year) => onChange({ ...question, year })} />
        </div>
        <MediaField
          media={question.cover}
          only="image"
          label="Capa do álbum"
          hint="Aparece na tela dos jogadores quando a resposta é revelada."
          onChange={(cover) => onChange({ ...question, cover })}
        />
        {!question.cover && youtube && (
          <div className="cover-fallback">
            <CoverImage question={question} />
            <span className="muted small">Sem capa enviada, a resposta usa a miniatura do vídeo.</span>
          </div>
        )}
      </fieldset>
    </>
  )
}

function TextField({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="text" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

/** Campo de tempo em minutos e segundos ("1:30"). Só muda o valor quando o texto é válido. */
function ClockField({ label, seconds, onChange }: { label: string; seconds: number; onChange: (seconds: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const invalid = draft !== null && parseClock(draft) === null
  return (
    <label className="field clip-start">
      <span>{label}</span>
      <input
        type="text"
        inputMode="numeric"
        value={draft ?? formatClock(seconds)}
        placeholder="0:00"
        aria-invalid={invalid}
        onChange={(event) => {
          setDraft(event.target.value)
          const parsed = parseClock(event.target.value)
          if (parsed !== null) onChange(parsed)
        }}
        onBlur={() => setDraft(null)}
      />
      {invalid && <span className="media-error">Use minutos:segundos, como 1:30.</span>}
    </label>
  )
}
