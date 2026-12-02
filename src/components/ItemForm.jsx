import { useState } from 'react'
import Modal from './Modal'
import { accion, refItem } from '../api'
import { hoy, nombreItem } from '../utils'

const texto = (v) => (v === undefined || v === null ? '' : String(v))

export default function ItemForm({ area, item, tablaIdx, onClose, onGuardado }) {
  const editando = !!item
  const ti = editando ? item.tabla : tablaIdx
  const tabla = area.tablas[ti]
  const campos = tabla.campos
  const estados = [...new Set([...(tabla.opcionesEstado || []), ...(item?.estado ? [item.estado] : [])])]
  const tipos = [...new Set(area.items.filter((x) => x.tabla === ti && x.tipo).map((x) => x.tipo))]

  const inicial = {}
  campos.forEach((c) => {
    inicial[c] = c === 'enKraal' ? (editando ? !!item.enKraal : true) : texto(item?.[c])
  })
  if (!editando && campos.includes('estado')) inicial.estado = estados[0] || ''
  if (!editando && campos.includes('revision')) inicial.revision = hoy()

  const [f, setF] = useState(inicial)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function guardar(e) {
    e.preventDefault()
    setError('')
    if (campos.includes('nombre') ? !f.nombre.trim() : !String(f.numero || f.tipo || '').trim()) {
      return setError('Completá el nombre del elemento')
    }
    setEnviando(true)
    try {
      let nuevo
      if (editando) {
        const cambios = {}
        campos.forEach((c) => {
          const antes = c === 'enKraal' ? !!item.enKraal : texto(item[c])
          if (f[c] !== antes) cambios[c] = f[c]
        })
        if (!Object.keys(cambios).length) return onClose()
        nuevo = await accion('updateItem', { ...refItem(item), cambios })
      } else {
        nuevo = await accion('addItem', { hoja: area.hoja, fila: tabla.fila, col: tabla.col, datos: f })
      }
      onGuardado(nuevo)
    } catch (err) {
      setError(err.message || String(err))
      setEnviando(false)
    }
  }

  async function borrar() {
    if (!window.confirm(`¿Borrar "${nombreItem(item)}" de la planilla? Se elimina la fila de la tabla de ${area.hoja}.`)) return
    setEnviando(true)
    setError('')
    try {
      onGuardado(await accion('deleteItem', refItem(item)))
    } catch (err) {
      setError(err.message || String(err))
      setEnviando(false)
    }
  }

  const titulo = editando ? `Editar ${nombreItem(item)}` : `Nuevo elemento en ${area.hoja}${tabla.titulo ? ` · ${tabla.titulo}` : ''}`

  return (
    <Modal titulo={titulo} onClose={onClose}>
      <form onSubmit={guardar} className="form">
        {(campos.includes('numero') || campos.includes('tipo')) && (
          <div className="row">
            {campos.includes('numero') && (
              <label>N°<input value={f.numero} onChange={set('numero')} placeholder="Ej: 12, A, C" /></label>
            )}
            {campos.includes('tipo') && (
              <label>Tipo
                <input value={f.tipo} onChange={set('tipo')} list="tipos-item" placeholder="Ej: Canadiense" />
                <datalist id="tipos-item">{tipos.map((t) => <option key={t} value={t} />)}</datalist>
              </label>
            )}
          </div>
        )}
        {campos.includes('nombre') && (
          <label>Elemento<input value={f.nombre} onChange={set('nombre')} required autoFocus={!editando} /></label>
        )}
        <div className="row">
          {campos.includes('cantidad') && (
            <label>Cantidad
              <input value={f.cantidad} onChange={set('cantidad')} placeholder="Ej: 3, Varias, 20/30" />
            </label>
          )}
          {campos.includes('estado') && (
            <label>Estado
              <select value={f.estado} onChange={set('estado')}>
                <option value="">— Sin estado —</option>
                {estados.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
          )}
        </div>
        <div className="row">
          {campos.includes('enKraal') && (
            <label className="check-row">
              <input type="checkbox" checked={f.enKraal} onChange={set('enKraal')} />
              Está en el Kraal
            </label>
          )}
          {campos.includes('revision') && (
            <label>Última revisión<input type="date" value={f.revision} onChange={set('revision')} /></label>
          )}
        </div>
        {campos.includes('observaciones') && (
          <label>Observaciones<textarea rows="3" value={f.observaciones} onChange={set('observaciones')} /></label>
        )}
        {error && <div className="alert">{error}</div>}
        <div className="form-actions">
          {editando && <button type="button" className="btn danger-ghost" onClick={borrar} disabled={enviando}>Borrar</button>}
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={enviando}>{enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Agregar'}</button>
        </div>
      </form>
    </Modal>
  )
}
