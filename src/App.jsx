import { useState } from 'react'
import { useInventario } from './useInventario'
import { DEMO } from './api'
import { icono } from './utils'
import Resumen from './components/Resumen'
import AreaView from './components/AreaView'
import Retiros from './components/Retiros'
import MapaKraal from './components/MapaKraal'
import ItemForm from './components/ItemForm'
import RetiroForm from './components/RetiroForm'
import DevolucionForm from './components/DevolucionForm'

export default function App() {
  const { data, setData, error, cargando, refrescar } = useInventario()
  const [vista, setVista] = useState('resumen') // 'resumen' | 'retiros' | 'mapa' | nombre de hoja
  const [modal, setModal] = useState(null)

  const areas = data?.areas || []
  const area = areas.find((a) => a.hoja === vista)
  const nav = [
    { key: 'resumen', label: '🏕️ Resumen' },
    ...areas.map((a) => ({ key: a.hoja, label: `${icono(a.hoja)} ${a.hoja}` })),
    { key: 'retiros', label: '📋 Retiros' },
    { key: 'mapa', label: '🗺️ Mapa' },
  ]

  const onGuardado = (nuevo) => { setData(nuevo); setModal(null) }
  const acciones = {
    onEditar: (areaHoja, item) => setModal({ tipo: 'item', area: areaHoja, item }),
    onAgregar: (areaHoja, tabla) => setModal({ tipo: 'item', area: areaHoja, tabla }),
    onRetiro: (preset) => setModal({ tipo: 'retiro', preset }),
    onEditarRetiro: (retiro) => setModal({ tipo: 'retiro', retiro }),
    onDevolver: (retiro) => setModal({ tipo: 'devolucion', retiro }),
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">⚜️</span>
          <div>
            <h1>Materiales del 606</h1>
            <small>Inventario y retiros del Kraal</small>
          </div>
        </div>
        <div className="top-actions">
          <span className={`sync ${error ? 'err' : ''}`} title={error || ''}>
            {DEMO ? '🧪 Modo demo' : error ? '⚠️ Sin conexión' : cargando ? '🔄 Sincronizando…' : '🟢 En vivo'}
            {data?.actualizado && !error && <em> · {new Date(data.actualizado).toLocaleTimeString()}</em>}
          </span>
          <button className="btn ghost" onClick={refrescar}>Actualizar</button>
          <button className="btn primary" disabled={!data} onClick={() => acciones.onRetiro({ area: area?.hoja })}>
            + Registrar retiro
          </button>
        </div>
      </header>

      <nav className="tabs">
        {nav.map((n) => (
          <button key={n.key} className={vista === n.key ? 'active' : ''} onClick={() => setVista(n.key)}>{n.label}</button>
        ))}
      </nav>

      <main>
        {error && !data && <div className="alert">No se pudo leer la planilla: {error}</div>}
        {!data ? (
          <div className="loading">Cargando inventario…</div>
        ) : area ? (
          <AreaView key={area.hoja} area={area} data={data} setData={setData} {...acciones} />
        ) : vista === 'mapa' ? (
          <MapaKraal data={data} onArea={setVista} />
        ) : vista === 'retiros' ? (
          <Retiros data={data} {...acciones} />
        ) : (
          <Resumen data={data} onArea={setVista} {...acciones} />
        )}
      </main>

      {modal?.tipo === 'item' && (
        <ItemForm
          area={areas.find((a) => a.hoja === modal.area)}
          item={modal.item}
          tablaIdx={modal.tabla}
          onClose={() => setModal(null)}
          onGuardado={onGuardado}
        />
      )}
      {modal?.tipo === 'retiro' && (
        <RetiroForm data={data} preset={modal.preset} retiro={modal.retiro} onClose={() => setModal(null)} onGuardado={onGuardado} />
      )}
      {modal?.tipo === 'devolucion' && (
        <DevolucionForm data={data} retiro={modal.retiro} onClose={() => setModal(null)} onGuardado={onGuardado} />
      )}
    </div>
  )
}
