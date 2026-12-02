import { useMemo, useState } from 'react'
import Modal from './Modal'
import { accion, refItem } from '../api'
import { hoy, nombreItem, norm } from '../utils'

function ultimo(k) {
  try { return localStorage.getItem(k) || '' } catch { return '' }
}
function recordar(k, v) {
  try { localStorage.setItem(k, v) } catch { /* ignore */ }
}

// Alta de un retiro nuevo, o corrección de uno existente (si viene `retiro`).
export default function RetiroForm({ data, preset = {}, retiro, onClose, onGuardado }) {
  const editando = !!retiro
  const op = data.opcionesRetiro || {}
  const areas = op.area?.length ? op.area : data.areas.map((a) => a.hoja)
  const [f, setF] = useState(editando ? { ...retiro } : {
    retira: ultimo('ultimoRetira'),
    rama: ultimo('ultimaRama'),
    area: preset.area || data.areas[0]?.hoja || '',
    elementos: '',
    actividad: '',
    fechaRetiro: hoy(),
    observaciones: '',
  })
  const [marcados, setMarcados] = useState([]) // ids que pasan a "fuera del Kraal"
  const [busca, setBusca] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))

  const area = data.areas.find((a) => a.hoja === f.area)
  const items = useMemo(() => {
    const t = norm(busca)
    return (area?.items || []).filter((it) => !t || norm(nombreItem(it)).includes(t))
  }, [area, busca])

  function toggle(it) {
    const ya = marcados.includes(it.id)
    setMarcados(ya ? marcados.filter((x) => x !== it.id) : [...marcados, it.id])
    if (!ya) {
      const n = nombreItem(it)
      if (!norm(f.elementos).includes(norm(n))) {
        setF((p) => ({ ...p, elementos: p.elementos.trim() ? `${p.elementos.trim()}, ${n}` : n }))
      }
    }
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!f.retira.trim()) return setError('Indicá quién retira')
    if (!f.elementos.trim()) return setError('Indicá qué elementos se retiran')
    setEnviando(true)
    try {
      let nuevo
      if (editando) {
        const campos = ['retira', 'rama', 'area', 'elementos', 'actividad', 'fechaRetiro', 'fechaDevolucion', 'estado', 'observaciones']
        const cambios = {}
        campos.forEach((c) => { if ((f[c] ?? '') !== (retiro[c] ?? '')) cambios[c] = f[c] })
        if (!Object.keys(cambios).length) return onClose()
        nuevo = await accion('updateRetiro', { fila: retiro.fila, esperado: { retira: retiro.retira }, cambios })
      } else {
        const fuera = (area?.items || []).filter((it) => marcados.includes(it.id)).map(refItem)
        nuevo = await accion('addRetiro', { ...f, marcarFuera: fuera })
        recordar('ultimoRetira', f.retira.trim())
        recordar('ultimaRama', f.rama)
      }
      onGuardado(nuevo)
    } catch (err) {
      setError(err.message || String(err))
      setEnviando(false)
    }
  }

  return (
    <Modal titulo={editando ? 'Editar retiro' : 'Registrar retiro'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <div className="row">
          <label>¿Quién retira?
            <input value={f.retira} onChange={set('retira')} required placeholder="Nombre y apellido" />
          </label>
          <label>Rama
            {op.rama?.length ? (
              <select value={f.rama} onChange={set('rama')}>
                <option value="">—</option>
                {[...new Set([...op.rama, ...(f.rama ? [f.rama] : [])])].map((r) => <option key={r}>{r}</option>)}
              </select>
            ) : <input value={f.rama} onChange={set('rama')} />}
          </label>
        </div>
        <div className="row">
          <label>Área
            <select value={f.area} onChange={(e) => { setF((p) => ({ ...p, area: e.target.value })); setMarcados([]) }}>
              {[...new Set([...areas, ...(f.area ? [f.area] : [])])].map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          <label>Fecha de retiro
            <input type="date" value={f.fechaRetiro} onChange={set('fechaRetiro')} required />
          </label>
        </div>
        <label>Actividad
          <input value={f.actividad} onChange={set('actividad')} placeholder="Ej: Campamento de verano" />
        </label>

        {!editando && area && (
          <div className="picker">
            <div className="picker-head">
              <span>Elegí lo que se lleva <small className="muted">(se marca como fuera del Kraal)</small></span>
              <input placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </div>
            <div className="picker-list">
              {items.map((it) => (
                <label key={it.id} className={`picker-item ${!it.enKraal ? 'off' : ''}`}>
                  <input type="checkbox" checked={marcados.includes(it.id)} disabled={!it.enKraal} onChange={() => toggle(it)} />
                  <span>{nombreItem(it)}</span>
                  <small className="muted">{!it.enKraal ? 'ya está afuera' : it.cantidad !== undefined && it.cantidad !== '' ? `cant. ${it.cantidad}` : ''}</small>
                </label>
              ))}
              {!items.length && <p className="empty small">No hay elementos que coincidan.</p>}
            </div>
          </div>
        )}

        <label>Elementos (como queda en la planilla)
          <textarea rows="2" value={f.elementos} onChange={set('elementos')} required placeholder="Ej: 2 carpas nuevas y 40 estacas" />
        </label>

        {editando && (
          <div className="row">
            <label>Estado
              <select value={f.estado} onChange={set('estado')}>
                {[...new Set([...(op.estado || ['Devuelto', 'No devuelto']), ...(f.estado ? [f.estado] : [])])].map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Fecha de devolución
              <input type="date" value={f.fechaDevolucion || ''} onChange={set('fechaDevolucion')} />
            </label>
          </div>
        )}

        <label>Observaciones
          <textarea rows="2" value={f.observaciones} onChange={set('observaciones')} />
        </label>

        {error && <div className="alert">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn out" disabled={enviando}>{enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar retiro'}</button>
        </div>
      </form>
    </Modal>
  )
}
