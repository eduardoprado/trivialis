import { useState } from 'react'
import { useMediaUrl } from '../quiz/media'
import type { MusicQuestion } from '../quiz/types'
import { parseYouTube, youTubeThumbnail } from '../quiz/youtube'

/** Capa da pergunta de música: a enviada ou, sem ela, a miniatura do vídeo do YouTube. */
function useCoverSources(question: MusicQuestion): string[] {
  const cover = useMediaUrl(question.cover?.id)
  if (question.cover) return cover.status === 'ready' ? [cover.url] : []
  const youtube = question.source === 'youtube' ? parseYouTube(question.youtubeUrl) : null
  // A miniatura grande não existe em todo vídeo; a média sempre existe.
  return youtube ? [youTubeThumbnail(youtube.videoId, 'maxres'), youTubeThumbnail(youtube.videoId, 'medium')] : []
}

/** Imagem da capa, tentando a próxima fonte se uma falhar. Sem nenhuma, não mostra nada. */
export function CoverImage({ question, className }: { question: MusicQuestion; className?: string }) {
  const sources = useCoverSources(question)
  const [failed, setFailed] = useState<string[]>([])
  const src = sources.find((source) => !failed.includes(source))
  if (!src) return null
  return <img className={className} src={src} alt="" onError={() => setFailed((list) => [...list, src])} />
}
