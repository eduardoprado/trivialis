import { useRef, useState } from 'react'
import { newId } from '../quiz/factory'
import { MAX_MEDIA_BYTES, MEDIA_ACCEPT, formatBytes, storeMedia, useMediaUrl } from '../quiz/media'
import type { MediaKind, QuestionMedia } from '../quiz/types'

type Props = {
  media: QuestionMedia | null
  onChange: (media: QuestionMedia | null) => void
  /** Aceitar só um tipo de arquivo (por exemplo, a capa do álbum só aceita imagem). */
  only?: MediaKind
  label?: string
  /** Texto embaixo do nome do arquivo escolhido, no lugar do padrão. */
  hint?: string
}

const LABELS: Record<MediaKind, string> = { image: 'imagem', audio: 'música' }

/** Imagem ou música opcional da pergunta: a imagem aparece na tela dos jogadores; a música toca na tela de controle. */
export default function MediaField({ media, onChange, only, label = 'Imagem ou música (opcional)', hint }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [picking, setPicking] = useState<MediaKind>(only ?? 'image')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function pick(kind: MediaKind) {
    setPicking(kind)
    setError(null)
    // O accept muda antes de abrir: espera o React aplicar.
    requestAnimationFrame(() => input.current?.click())
  }

  async function handleFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      if (only && !file.type.startsWith(`${only}/`)) {
        throw new Error(only === 'image' ? 'Escolha um arquivo de imagem.' : 'Escolha um arquivo de áudio.')
      }
      const stored = await storeMedia(file, newId())
      if (stored.kind !== picking) {
        // Quem clicou em "Imagem" e escolheu um áudio (ou o contrário) fica com o que escolheu.
        setPicking(stored.kind)
      }
      onChange(stored)
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Não foi possível guardar o arquivo.')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="media-field">
      <span className="media-label">{label}</span>
      {media ? (
        <div className="media-current">
          <MediaPreview media={media} />
          <div className="media-meta">
            <span className="media-name" title={media.name}>
              {media.kind === 'image' ? 'Imagem' : 'Música'}: {media.name || 'sem nome'}
            </span>
            <span className="muted small">
              {hint ??
                (media.kind === 'image'
                  ? 'Aparece na tela dos jogadores, junto com o enunciado.'
                  : 'Toca na tela de controle; os jogadores veem um aviso para ouvir.')}
            </span>
            <div className="actions compact">
              <button type="button" className="button ghost" onClick={() => pick(media.kind)} disabled={busy}>
                Trocar {LABELS[media.kind]}
              </button>
              <button type="button" className="button ghost danger" onClick={() => onChange(null)} disabled={busy}>
                Remover
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="actions compact">
          {only !== 'audio' && (
            <button type="button" className="button ghost" onClick={() => pick('image')} disabled={busy}>
              + Imagem
            </button>
          )}
          {only !== 'image' && (
            <button type="button" className="button ghost" onClick={() => pick('audio')} disabled={busy}>
              + {only === 'audio' ? 'Arquivo de áudio' : 'Música'}
            </button>
          )}
          <span className="muted small">{busy ? 'Guardando…' : `Até ${formatBytes(MAX_MEDIA_BYTES)}.`}</span>
        </div>
      )}
      <input
        ref={input}
        type="file"
        hidden
        accept={MEDIA_ACCEPT[picking]}
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
      {error && (
        <p className="media-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function MediaPreview({ media }: { media: QuestionMedia }) {
  const source = useMediaUrl(media.id)
  if (source.status === 'loading') return <div className="media-preview placeholder">Carregando…</div>
  if (source.status === 'missing') return <div className="media-preview placeholder">Arquivo não encontrado neste navegador.</div>
  return media.kind === 'image' ? (
    <img className="media-preview" src={source.url} alt={media.name} />
  ) : (
    <audio className="media-audio" src={source.url} controls preload="metadata" />
  )
}
