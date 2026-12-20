import { useEffect, useRef, useSyncExternalStore } from 'react'
import { getPending, settle, subscribe } from './confirm'

export default function ConfirmHost() {
  const request = useSyncExternalStore(subscribe, getPending)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (request && !element.open) element.showModal()
    else if (!request && element.open) element.close()
  }, [request])

  return (
    <dialog ref={dialog} className="confirm" onCancel={() => settle(false)} aria-labelledby="confirm-message">
      {request && (
        <form method="dialog" onSubmit={(event) => { event.preventDefault(); settle(true) }}>
          <p id="confirm-message">{request.message}</p>
          <div className="actions">
            <button type="button" className="button" onClick={() => settle(false)}>
              Cancelar
            </button>
            <button type="submit" className="button primary" autoFocus>
              {request.confirmLabel}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
