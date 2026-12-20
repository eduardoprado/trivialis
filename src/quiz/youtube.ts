/** Vídeo reconhecido num link do YouTube, com o início marcado no link (`t=` ou `start=`), se houver. */
export type YouTubeLink = { videoId: string; start: number | null }

const ID = /^[A-Za-z0-9_-]{11}$/

/**
 * Reconhece links de vídeo do YouTube: youtube.com/watch?v=, youtu.be/, /shorts/, /embed/, /live/
 * e music.youtube.com. Links de "clipe" (youtube.com/clip/…) não dizem o vídeo nem o trecho, então
 * não servem.
 */
export function parseYouTube(raw: string): YouTubeLink | null {
  const text = raw.trim()
  if (!text) return null
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  let videoId: string | null = null
  if (host === 'youtu.be') {
    videoId = url.pathname.split('/')[1] ?? null
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, first, second] = url.pathname.split('/')
    if (first === 'watch') videoId = url.searchParams.get('v')
    else if (first === 'shorts' || first === 'embed' || first === 'live' || first === 'v') videoId = second ?? null
  }
  if (!videoId || !ID.test(videoId)) return null
  const start = parseTimestamp(url.searchParams.get('t') ?? url.searchParams.get('start') ?? url.hash.match(/t=([^&]+)/)?.[1] ?? null)
  return { videoId, start }
}

/** "90", "90s", "1m30s", "1h2m3s" → segundos. */
function parseTimestamp(raw: string | null): number | null {
  if (!raw) return null
  if (/^\d+$/.test(raw)) return Number(raw)
  const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
  if (!match || match[0] === '') return null
  const [, h = '0', m = '0', s = '0'] = match
  return Number(h) * 3600 + Number(m) * 60 + Number(s)
}

export function isYouTubeClipLink(raw: string): boolean {
  return /youtube\.com\/clip\//i.test(raw)
}

/**
 * Miniatura do vídeo. 'maxres' (1280×720) só existe em vídeos em HD; 'medium' (320×180) existe
 * sempre. As duas são 16:9 sem faixas pretas, ao contrário da 'hqdefault'.
 */
export function youTubeThumbnail(videoId: string, size: 'maxres' | 'medium' = 'medium'): string {
  return `https://i.ytimg.com/vi/${videoId}/${size === 'maxres' ? 'maxresdefault' : 'mqdefault'}.jpg`
}

/** Segundos → "1:05" (ou "1:02:03"). */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** "1:05", "65", "1:02:03" → segundos; null se não der para ler. */
export function parseClock(raw: string): number | null {
  const text = raw.trim()
  if (!/^\d+(:\d{1,2}){0,2}$/.test(text)) return null
  return text.split(':').reduce((total, part) => total * 60 + Number(part), 0)
}
