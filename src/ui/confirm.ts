export type Request = {
  message: string
  confirmLabel: string
  resolve: (ok: boolean) => void
}

let pending: Request | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

/**
 * Pergunta de confirmação dentro da página. Substitui window.confirm, que alguns
 * ambientes (como iframes com sandbox) bloqueiam.
 */
export function askConfirm(message: string, confirmLabel = 'Confirmar'): Promise<boolean> {
  pending?.resolve(false)
  return new Promise((resolve) => {
    pending = { message, confirmLabel, resolve }
    emit()
  })
}

export function settle(ok: boolean) {
  const request = pending
  pending = null
  emit()
  request?.resolve(ok)
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPending(): Request | null {
  return pending
}
