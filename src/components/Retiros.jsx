import { useState } from 'react'
import { norm, ordenarRetiros, pendiente } from '../utils'
import TablaRetiros from './TablaRetiros'

export default function Retiros({ data, onDevolver, onEditarRetiro, onRetiro }) {
  const [f, setF] = useState({ texto: '', area: '', estado: 'pendientes' })
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))
  const t = norm(f.texto)
  const retiros = ordenarRetiros(data.retiros).filter((r) =>
    (!f.area || r.area === f.area) &&
    (f.estado === '' || (f.estado === 'pendientes' ? pendiente(r) : !pendiente(r))) &&
    (!t || norm(`${r.retira} ${r.rama} ${r.elementos} ${r.actividad} ${r.observaciones}`).includes(t))
  )

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Planilla de retiros</h2>
        <button className="btn primary" onClick={() => onRetiro({})}>+ Registrar retiro</button>
      </div>
      <div className="filters">
        <input placeholder="Buscar persona, elemento o actividad…" value={f.texto} onChange={set('texto')} />
        <select value={f.area} onChange={set('area')}>
          <option value="">Todas las áreas</option>
          {data.areas.map((a) => <option key={a.hoja}>{a.hoja}</option>)}
        </select>
        <select value={f.estado} onChange={set('estado')}>
          <option value="pendientes">Sin devolver</option>
          <option value="devueltos">Devueltos</option>
          <option value="">Todos</option>
        </select>
        <span className="muted small">{retiros.length} registros</span>
      </div>
      <TablaRetiros retiros={retiros} onDevolver={onDevolver} onEditar={onEditarRetiro} />
    </section>
  )
}
