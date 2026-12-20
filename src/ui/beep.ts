let context: AudioContext | null = null

/**
 * Prepara o som. Precisa ser chamado dentro de um clique ou tecla:
 * os navegadores só liberam áudio depois de um gesto de quem usa a página.
 */
export function unlockAudio(): void {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
  } catch {
    context = null
  }
}

/** Três bipes curtos de fim de tempo. Sem áudio liberado, não faz nada. */
export function playTimeUp(): void {
  if (!context) return
  try {
    const start = context.currentTime
    for (let i = 0; i < 3; i++) {
      const at = start + i * 0.25
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = i === 2 ? 660 : 880
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.3, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(at)
      oscillator.stop(at + 0.2)
    }
  } catch {
    // Sem som não impede o jogo.
  }
}
