import { useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'

export function useConfirmDialog() {
  const resolver = useRef(null)
  const [mensagem, setMensagem] = useState('')

  function confirmar(texto) {
    setMensagem(texto)
    return new Promise((resolve) => { resolver.current = resolve })
  }

  function responder(resultado) {
    resolver.current?.(resultado)
    resolver.current = null
    setMensagem('')
  }

  const dialog = mensagem ? (
    <div className="ui-dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && responder(false)}>
      <section className="ui-dialog" role="alertdialog" aria-modal="true" aria-labelledby="ui-dialog-title">
        <div className="ui-dialog-icon"><AlertTriangle size={20} /></div>
        <div className="ui-dialog-content">
          <h2 id="ui-dialog-title">Confirmar ação</h2>
          <p>{mensagem}</p>
          <div className="ui-dialog-actions">
            <button type="button" className="ui-dialog-cancel" onClick={() => responder(false)}>Cancelar</button>
            <button type="button" className="ui-dialog-confirm" onClick={() => responder(true)}>Confirmar</button>
          </div>
        </div>
      </section>
    </div>
  ) : null

  return { confirmar, dialog }
}
