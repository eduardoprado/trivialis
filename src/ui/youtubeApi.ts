/** O pouco da API de player do YouTube (https://developers.google.com/youtube/iframe_api_reference) que o app usa. */
export type YouTubePlayer = {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  /** Duração em segundos; 0 enquanto não sabe. */
  getDuration(): number
  destroy(): void
}

type PlayerOptions = {
  videoId: string
  width?: string | number
  height?: string | number
  playerVars?: Record<string, string | number>
  events?: {
    onReady?: () => void
    onError?: (event: { data: number }) => void
  }
}

type YouTubeNamespace = { Player: new (element: HTMLElement, options: PlayerOptions) => YouTubePlayer }

declare global {
  interface Window {
    YT?: YouTubeNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YouTubeNamespace> | null = null

/** Carrega o script do YouTube uma vez só. Falha sem internet. */
export function loadYouTubeApi(): Promise<YouTubeNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  apiPromise ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      if (window.YT) resolve(window.YT)
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => {
      apiPromise = null
      script.remove()
      reject(new Error('Não foi possível falar com o YouTube. Verifique a internet.'))
    }
    document.head.append(script)
  })
  return apiPromise
}

/** Mensagem para os códigos de erro do player do YouTube. */
export function youTubeErrorMessage(code: number): string {
  if (code === 101 || code === 150) return 'Quem publicou este vídeo não deixa ele tocar fora do YouTube. Procure outro vídeo da mesma música.'
  if (code === 100) return 'Vídeo não encontrado: ele pode ter sido removido ou ser privado.'
  if (code === 2) return 'O link do vídeo não é válido.'
  return 'O YouTube não conseguiu tocar este vídeo.'
}
