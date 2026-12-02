import { color, diasDesde, fmtFecha, icono, ordenarRetiros, pendiente, resumenArea, REVISION_VENCIDA_DIAS } from '../utils'
import TablaRetiros from './TablaRetiros'

export default function Resumen({ data, onArea, onDevolver, onEditarRetiro }) {
  const pendientes = ordenarRetiros(data.retiros.filter(pendiente))

  return (
    <>
      <section className="cards">
        {data.areas.map((a) => {
          const r = resumenArea(a)
          const dias = diasDesde(a.actualizado)
          return (
            <button key={a.hoja} className="card depto" style={{ '--c': color(a.hoja) }} onClick={() => onArea(a.hoja)}>
              <div className="card-top"><span className="icon">{icono(a.hoja)}</span><h3>{a.hoja}</h3></div>
              <div className="muted small">{a.encargado || 'Sin encargado'}</div>
              <div className="big">{r.pct}<span>%</span></div>
              <div className="muted small">en condiciones · {r.total} elementos</div>
              <div className="bar"><div style={{ width: `${r.pct}%` }} /></div>
              <div className="card-foot">
                <span className={r.rep ? 'warn' : ''}>{r.rep} a reparar</span>
                <span className={r.afuera ? 'warn' : ''}>{r.afuera} fuera del Kraal</span>
              </div>
              {a.actualizado && (
                <div className={`small revision ${dias > REVISION_VENCIDA_DIAS ? 'warn' : 'muted'}`}>
                  Revisado {fmtFecha(a.actualizado)}{dias > REVISION_VENCIDA_DIAS ? ' · toca revisar' : ''}
                </div>
              )}
            </button>
          )
        })}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Retiros sin devolver</h2>
          <span className="muted">{pendientes.length} pendientes</span>
        </div>
        <TablaRetiros retiros={pendientes} onDevolver={onDevolver} onEditar={onEditarRetiro}
          vacio="No hay retiros pendientes: todo está en el Kraal." />
      </section>
    </>
  )
}
