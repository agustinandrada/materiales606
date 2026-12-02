import { fmtFecha, icono, pendiente } from '../utils'

export default function TablaRetiros({ retiros, onDevolver, onEditar, mostrarArea = true, vacio }) {
  if (!retiros.length) return <p className="empty">{vacio || 'No hay retiros registrados.'}</p>
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Retiro</th><th>Retira</th>{mostrarArea && <th>Área</th>}<th>Elementos</th>
            <th>Actividad</th><th>Devolución</th><th>Estado</th><th></th>
          </tr>
        </thead>
        <tbody>
          {retiros.map((r) => {
            const pend = pendiente(r)
            return (
              <tr key={r.fila}>
                <td>{fmtFecha(r.fechaRetiro)}</td>
                <td><strong>{r.retira}</strong>{r.rama && <div className="muted small">{r.rama}</div>}</td>
                {mostrarArea && <td>{r.area && `${icono(r.area)} ${r.area}`}</td>}
                <td>{r.elementos}{r.observaciones && <div className="muted small">{r.observaciones}</div>}</td>
                <td>{r.actividad}</td>
                <td>{fmtFecha(r.fechaDevolucion)}</td>
                <td><span className={`pill ${pend ? 'out' : 'in'}`}>{r.estado || (pend ? 'No devuelto' : 'Devuelto')}</span></td>
                <td className="row-actions">
                  {onEditar && <button className="btn sm ghost" onClick={() => onEditar(r)} title="Editar">✎</button>}
                  {pend && onDevolver && <button className="btn sm in" onClick={() => onDevolver(r)}>Devolver</button>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
