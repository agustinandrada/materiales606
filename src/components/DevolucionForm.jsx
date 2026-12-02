import { useState } from 'react'
import Modal from './Modal'
import { accion, refItem } from '../api'
import { fmtFecha, hoy, nombreItem, norm } from '../utils'

export default function DevolucionForm({ data, retiro, onClose, onGuardado }) {
  const estados = data.opcionesRetiro?.estado?.length ? data.opcionesRetiro.estado : ['Devuelto', 'No devuelto']
  const devuelto = estados.find((s) => norm(s) === 'devuelto') || 'Devuelto'
  const area = data.areas.find((a) => a.hoja === retiro.area)
  const afuera = (area?.items || []).filter((it) => !it.enKraal)
  const texto = norm(retiro.elementos)

  const [f, setF] = useState({ fechaDevolucion: hoy(), estado: devuelto, observaciones: retiro.observaciones || '' })
  // Preselecciona lo que figura en el texto del retiro
  const [vuelven, setVuelven] = useState(afuera.filter((it) => texto.includes(norm(nombreItem(it)))).map((it) => it.id))
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))
  const toggle = (id) => setVuelven((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))

  async function submit(e) {
    e.preventDefault()
    setEnviando(true)
    setError('')
    try {
      onGuardado(await accion('updateRetiro', {
        fila: retiro.fila,
        esperado: { retira: retiro.retira },
        cambios: f,
        marcarEnKraal: afuera.filter((it) => vuelven.includes(it.id)).map(refItem),
      }))
    } catch (err) {
      setError(err.message || String(err))
      setEnviando(false)
    }
  }

  return (
    <Modal titulo="Registrar devolución" onClose={onClose}>
      <form onSubmit={submit} className="form">
        <div className="resumen-retiro">
          <strong>{retiro.retira}</strong>{retiro.rama && ` · ${retiro.rama}`}<br />
          <span>{retiro.elementos}</span><br />
          <small className="muted">{retiro.area} · retirado el {fmtFecha(retiro.fechaRetiro)}{retiro.actividad && ` para ${retiro.actividad}`}</small>
        </div>
        <div className="row">
          <label>Fecha de devolución
            <input type="date" value={f.fechaDevolucion} onChange={set('fechaDevolucion')} required />
          </label>
          <label>Estado
            <select value={f.estado} onChange={set('estado')}>
              {estados.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>

        {afuera.length > 0 && (
          <div className="picker">
            <div className="picker-head"><span>¿Qué vuelve al Kraal? <small className="muted">(elementos de {retiro.area} marcados afuera)</small></span></div>
            <div className="picker-list">
              {afuera.map((it) => (
                <label key={it.id} className="picker-item">
                  <input type="checkbox" checked={vuelven.includes(it.id)} onChange={() => toggle(it.id)} />
                  <span>{nombreItem(it)}</span>
                  <small className="muted">{it.observaciones}</small>
                </label>
              ))}
            </div>
          </div>
        )}

        <label>Observaciones
          <textarea rows="2" value={f.observaciones} onChange={set('observaciones')} placeholder="Ej: volvió una carpa con el cierre roto" />
        </label>
        {error && <div className="alert">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn in" disabled={enviando}>{enviando ? 'Guardando…' : 'Registrar devolución'}</button>
        </div>
      </form>
    </Modal>
  )
}
