import { useCallback, useEffect, useRef, useState } from 'react'
import { useMediaUrl } from '../quiz/media'
import type { MusicQuestion } from '../quiz/types'
import { formatClock, parseYouTube } from '../quiz/youtube'
import { useNow } from './useNow'
import { loadYouTubeApi, youTubeErrorMessage, type YouTubePlayer } from './youtubeApi'

/** Tocar e parar, igual para o YouTube e para o arquivo de áudio. */
type Clip = {
  /** Toca a partir de `seconds` do áudio. */
  play(seconds: number): void
  pause(): void
}

type Props = {
  question: MusicQuestion
  /**
   * Quando o trecho deve tocar sozinho (ms do relógio). Fora dessa janela, o player fica parado,
   * a não ser que quem apresenta aperte "Tocar trecho".
   */
  schedule?: { from: number; to: number } | null
  /** Mostrar o vídeo (no editor). Na partida ele fica escondido, para não entregar a resposta. */
  showVideo?: boolean
}

type Status = { state: 'loading' } | { state: 'ready' } | { state: 'error'; message: string }

/** Toca o trecho da pergunta de música: do início marcado, pelo tempo marcado. */
export default function MusicPlayer({ question, schedule = null, showVideo = false }: Props) {
  const { clipStart, clipDuration } = question
  const youtube = question.source === 'youtube' ? parseYouTube(question.youtubeUrl) : null
  const audioUrl = useMediaUrl(question.source === 'file' ? question.audio?.id : null)
  const clip = useRef<Clip | null>(null)
  const [youtubeStatus, setStatus] = useState<Status>({ state: 'loading' })
  const [fileError, setFileError] = useState<string | null>(null)
  /** Duração da música inteira, em segundos, quando o player já sabe. */
  const [length, setLength] = useState<number | null>(null)
  /** Quando o trecho começou a tocar (ms do relógio) e até quando vai, ou null parado. */
  const [playing, setPlaying] = useState<{ from: number; to: number } | null>(null)
  const now = useNow(playing !== null, 250)

  // Monta o player do YouTube. A div é criada aqui fora do React, porque o YouTube a troca por um iframe.
  const host = useRef<HTMLDivElement>(null)
  const videoId = youtube?.videoId ?? null
  useEffect(() => {
    if (!videoId || !host.current) return
    let player: YouTubePlayer | null = null
    let cancelled = false
    const target = document.createElement('div')
    host.current.replaceChildren(target)
    setStatus({ state: 'loading' })
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return
        let ready = false
        let pending: (() => void) | null = null
        player = new YT.Player(target, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { controls: 1, rel: 0, playsinline: 1, modestbranding: 1 },
          events: {
            onReady: () => {
              ready = true
              const duration = player?.getDuration() ?? 0
              setLength(duration > 0 ? duration : null)
              setStatus({ state: 'ready' })
              pending?.()
              pending = null
            },
            onError: (event) => setStatus({ state: 'error', message: youTubeErrorMessage(event.data) }),
          },
        })
        const run = (action: () => void) => (ready ? action() : (pending = action))
        clip.current = {
          play: (seconds) =>
            run(() => {
              player?.seekTo(seconds, true)
              player?.playVideo()
            }),
          pause: () => run(() => player?.pauseVideo()),
        }
      })
      .catch((error: Error) => !cancelled && setStatus({ state: 'error', message: error.message }))
    return () => {
      cancelled = true
      clip.current = null
      player?.destroy()
    }
  }, [videoId])

  // Arquivo de áudio.
  const audio = useRef<HTMLAudioElement>(null)
  const fileUrl = audioUrl.status === 'ready' ? audioUrl.url : null
  useEffect(() => {
    if (question.source !== 'file' || !fileUrl) return
    clip.current = {
      play: (seconds) => {
        const element = audio.current
        if (!element) return
        setFileError(null)
        element.currentTime = seconds
        element.play().catch(() => setFileError('O navegador não deixou tocar. Clique em "Tocar trecho".'))
      },
      pause: () => audio.current?.pause(),
    }
    return () => {
      clip.current = null
    }
  }, [question.source, fileUrl])

  const status: Status =
    question.source === 'youtube'
      ? youtubeStatus
      : audioUrl.status === 'missing'
        ? { state: 'error', message: question.audio ? 'Arquivo de áudio não encontrado neste navegador.' : 'Nenhum arquivo escolhido.' }
        : audioUrl.status === 'loading'
          ? { state: 'loading' }
          : fileError
            ? { state: 'error', message: fileError }
            : { state: 'ready' }

  const start = useCallback(
    (window: { from: number; to: number }) => {
      const offset = Math.max(0, (Date.now() - window.from) / 1000)
      clip.current?.play(clipStart + offset)
      setPlaying(window)
    },
    [clipStart],
  )

  const stop = useCallback(() => {
    clip.current?.pause()
    setPlaying(null)
  }, [])

  // Toca sozinho na janela marcada (na partida). Recarregar a página no meio continua de onde estava.
  // Um erro de tocar o arquivo (bloqueio do navegador) não impede tentar de novo pelo botão.
  const ready = status.state === 'ready' || (question.source === 'file' && fileUrl !== null)
  const from = schedule?.from ?? null
  const to = schedule?.to ?? null
  useEffect(() => {
    if (!ready || from === null || to === null) return
    const wait = from - Date.now()
    if (Date.now() >= to) return
    const startId = window.setTimeout(() => start({ from, to }), Math.max(0, wait))
    return () => {
      window.clearTimeout(startId)
      stop()
    }
  }, [ready, from, to, start, stop])

  // Para no fim do trecho, tenha começado sozinho ou pelo botão.
  const end = playing?.to ?? null
  useEffect(() => {
    if (end === null) return
    const id = window.setTimeout(stop, Math.max(0, end - Date.now()))
    return () => window.clearTimeout(id)
  }, [end, stop])

  const elapsed = playing ? Math.min(clipDuration, Math.max(0, (now - playing.from) / 1000)) : 0
  const waiting = from !== null && to !== null && !playing && now < from

  return (
    <div className="music-player">
      {question.source === 'youtube' && (
        <div className={`music-video${showVideo ? '' : ' hidden-video'}`} ref={host} aria-hidden={!showVideo} />
      )}
      {question.source === 'file' && fileUrl && (
        <audio
          ref={audio}
          src={fileUrl}
          preload="auto"
          onLoadedMetadata={(event) => setLength(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : null)}
        />
      )}

      <div className="music-controls">
        {playing ? (
          <button type="button" className="button" onClick={stop}>
            ■ Parar
          </button>
        ) : (
          <button
            type="button"
            className="button"
            onClick={() => start({ from: Date.now(), to: Date.now() + clipDuration * 1000 })}
            disabled={!ready}
          >
            ▶ Tocar trecho
          </button>
        )}
        <span className="music-status" role="status">
          {status.state === 'error'
            ? null
            : status.state === 'loading'
              ? 'Carregando a música…'
              : playing
                ? `Tocando ${formatClock(elapsed)} de ${formatClock(clipDuration)}`
                : waiting
                  ? 'O trecho toca em instantes…'
                  : `Trecho de ${formatClock(clipDuration)} a partir de ${formatClock(clipStart)}`}
        </span>
      </div>
      {playing && (
        <div className="music-progress" aria-hidden="true">
          <div style={{ width: `${(elapsed / clipDuration) * 100}%` }} />
        </div>
      )}
      {length !== null && clipStart >= length && (
        <p className="media-error" role="alert">
          O trecho começa em {formatClock(clipStart)}, mas a música só tem {formatClock(length)}.
        </p>
      )}
      {status.state === 'error' && (
        <p className="media-error" role="alert">
          {status.message}
        </p>
      )}
    </div>
  )
}
