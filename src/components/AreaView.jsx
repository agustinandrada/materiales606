import { useState } from 'react'
import { accion, refItem } from '../api'
import {
  claseEstado, color, diasDesde, fmtFecha, hoy, icono, nombreItem, norm, ordenarRetiros,
  pendiente, resumenArea, REVISION_VENCIDA_DIAS,
} from '../utils'
import TablaRetiros from './TablaRetiros'

const ETIQUETAS = {
  numero: 'N°', tipo: 'Tipo', nombre: 'Elemento', cantidad: 'Cant.', estado: 'Estado',
  enKraal: 'En Kraal', revision: 'Revisión', observaciones: 'Observaciones',
}

export default function AreaView({ area, data, setData, onEditar, onAgregar, onRetiro, onDevolver, onEditarRetiro }) {
  const [f, setF] = useState({ texto: '', estado: '', afuera: false })
  const [ocupado, setOcupado] = useState({}) // id -> true mientras se guarda
  const [error, setError] = useState('')
  const r = resumenArea(area)
  const dias = diasDesde(area.actualizado)
  const retiros = ordenarRetiros(data.retiros.filter((x) => x.area === area.hoja && pendiente(x)))
  const t = norm(f.texto)

  const visible = (it) =>
    (!t || norm(`${nombreItem(it)} ${it.observaciones}`).includes(t)) &&
    (!f.estado || claseEstado(it.estado) === f.estado) &&
    (!f.afuera || !it.enKraal)

  async function ejecutar(clave, action, payload) {
    setOcupado((o) => ({ ...o, [clave]: true }))
    setError('')
    try {
      setData(await accion(action, payload))
    } catch (e) {
      setError(e.message || String(e))
    } finally {
      setOcupado((o) => { const n = { ...o }; delete n[clave]; return n })
    }
  }

  const toggleKraal = (it) => ejecutar(it.id, 'setEnKraal', { items: [refItem(it)], valor: !it.enKraal })
  const marcarRevisado = () => ejecutar('revision', 'setRevision', { hoja: area.hoja, fecha: hoy() })

  return (
    <div style={{ '--c': color(area.hoja) }}>
      <div className="depto-head">
        <div>
          <h2><span className="icon">{icono(area.hoja)}</span> {area.hoja}</h2>
          <div className="area-meta muted">
            {area.encargado && <span>Encargado: <strong>{area.encargado}</strong></span>}
            {area.ayudante && <span>Ayudante: {area.ayudante}</span>}
            <span className={dias > REVISION_VENCIDA_DIAS ? 'warn' : ''}>
              Última revisión: {area.actualizado ? fmtFecha(area.actualizado) : 'sin dato'}
            </span>
          </div>
        </div>
        <div className="top-actions">
          <button className="btn ghost" disabled={ocupado.revision} onClick={marcarRevisado}>
            {ocupado.revision ? 'Guardando…' : '✓ Marcar revisado hoy'}
          </button>
          <button className="btn primary" onClick={() => onRetiro({ area: area.hoja })}>+ Retiro</button>
        </div>
      </div>

      <section className="kpis">
        <div className="kpi"><span>Elementos</span><strong>{r.total}</strong></div>
        <div className="kpi"><span>En condiciones</span><strong className="ok">{r.ok}</strong></div>
        <div className="kpi"><span>A reparar</span><strong className={r.rep ? 'warn' : ''}>{r.rep}</strong></div>
        <div className="kpi"><span>Fuera de servicio</span><strong className={r.fuera ? 'bad' : ''}>{r.fuera}</strong></div>
        <div className="kpi"><span>Fuera del Kraal</span><strong className={r.afuera ? 'warn' : ''}>{r.afuera}</strong></div>
      </section>

      {error && <div className="alert">{error}</div>}

      <div className="filters filters-area">
        <input placeholder="Buscar elemento u observación…" value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} />
        <select value={f.estado} onChange={(e) => setF({ ...f, estado: e.target.value })}>
          <option value="">Todos los estados</option>
          <option value="ok">En condiciones</option>
          <option value="rep">A reparar / revisar</option>
          <option value="fuera">Fuera de servicio</option>
          <option value="none">Sin estado</option>
        </select>
        <label className="inline check">
          <input type="checkbox" checked={f.afuera} onChange={(e) => setF({ ...f, afuera: e.target.checked })} />
          Solo fuera del Kraal
        </label>
      </div>

      {area.tablas.map((tabla, ti) => {
        const items = area.items.filter((it) => it.tabla === ti)
        const filtrados = items.filter(visible)
        const cols = tabla.campos
        return (
          <section className="panel" key={ti}>
            <div className="panel-head">
              <h2>{tabla.titulo || 'Inventario'} <span className="muted small">({items.length})</span></h2>
              <button className="btn ghost sm" onClick={() => onAgregar(area.hoja, ti)}>+ Agregar elemento</button>
            </div>
            {!filtrados.length ? (
              <p className="empty">{items.length ? 'No hay elementos que coincidan con el filtro.' : 'Esta tabla está vacía.'}</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {cols.map((c) => <th key={c} className={c === 'enKraal' ? 'center' : ''}>{ETIQUETAS[c] || c}</th>)}
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((it) => (
                      <tr key={it.id} className={ocupado[it.id] ? 'saving' : ''}>
                        {cols.map((c) => <td key={c} className={celdaClase(c)}>{celda(c, it, toggleKraal, ocupado[it.id])}</td>)}
                        <td className="row-actions">
                          <button className="btn sm ghost" onClick={() => onEditar(area.hoja, it)} title="Editar">✎ Editar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )
      })}

      <section className="panel">
        <div className="panel-head"><h2>Retiros sin devolver de {area.hoja}</h2></div>
        <TablaRetiros retiros={retiros} mostrarArea={false} onDevolver={onDevolver} onEditar={onEditarRetiro}
          vacio="No hay retiros pendientes en esta área." />
      </section>
    </div>
  )
}

const celdaClase = (c) => (c === 'observaciones' ? 'obs' : c === 'enKraal' ? 'center' : c === 'cantidad' ? 'num' : '')

function celda(c, it, toggleKraal, guardando) {
  switch (c) {
    case 'nombre': return <strong>{it.nombre}</strong>
    case 'numero': return <strong>{it.numero}</strong>
    case 'estado': return it.estado ? <span className={`pill est-${claseEstado(it.estado)}`}>{it.estado}</span> : <span className="muted">—</span>
    case 'enKraal':
      return (
        <button className={`kraal ${it.enKraal ? 'si' : 'no'}`} disabled={guardando} onClick={() => toggleKraal(it)}
          title={it.enKraal ? 'Está en el Kraal (click para marcar afuera)' : 'Está afuera (click para marcar en el Kraal)'}>
          {guardando ? '…' : it.enKraal ? '✓ Sí' : '✗ No'}
        </button>
      )
    case 'revision': return fmtFecha(it.revision)
    default: return it[c] === '' || it[c] === undefined ? '' : String(it[c])
  }
}
