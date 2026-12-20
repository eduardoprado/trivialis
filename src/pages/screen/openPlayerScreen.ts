import { paths } from '../../router'

export function playerScreenUrl(quizId: string): string {
  return `${window.location.origin}${window.location.pathname}${paths.playerScreen(quizId)}`
}

/** Abre (ou traz para frente) a janela dos jogadores. Devolve false se o navegador bloquear. */
export function openPlayerScreen(quizId: string): boolean {
  try {
    const opened = window.open(playerScreenUrl(quizId), `trivialis-tela-${quizId}`, 'popup=yes,width=1280,height=720')
    opened?.focus()
    return opened !== null
  } catch {
    return false
  }
}
