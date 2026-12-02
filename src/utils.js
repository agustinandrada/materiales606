const ICONOS = {
  carpas: '⛺', carpones: '🏕️', hidraulica: '🚰', electricidad: '⚡',
  cocina: '🍳', limpieza: '🧹', herramientas: '🛠️', gas: '🔥',
}
const COLORES = {
  carpas: '#3f7d4e', carpones: '#6b8e23', hidraulica: '#2b7bb9', electricidad: '#c99a12',
  cocina: '#b5523b', limpieza: '#3a9e9a', herramientas: '#5a7d9a', gas: '#d9622b',
}

export const norm = (s) =>
  String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

export const icono = (area) => ICONOS[norm(area)] || '📦'
export const color = (area) => COLORES[norm(area)] || '#1f4e3d'

// Agrupa los distintos textos de estado de la planilla en cuatro categorías
export function claseEstado(estado) {
  const e = norm(estado)
  if (!e) return 'none'
  if (['en condiciones', 'bueno', 'nuevo'].includes(e)) return 'ok'
  if (['a reparar', 'revisar', 'regular'].includes(e)) return 'rep'
  return 'fuera'
}

export function nombreItem(it) {
  if (it.nombre !== undefined && it.nombre !== '') return String(it.nombre)
  return [it.numero !== '' && it.numero !== undefined ? `N° ${it.numero}` : '', it.tipo].filter(Boolean).join(' · ')
}

export function fmtFecha(f) {
  if (!f) return ''
  const s = String(f).slice(0, 10)
  const [y, m, d] = s.split('-')
  return d ? `${d}/${m}/${y}` : s
}

export function diasDesde(f) {
  if (!f || !/^\d{4}-\d{2}-\d{2}/.test(String(f))) return null
  return Math.floor((Date.now() - new Date(String(f).slice(0, 10) + 'T12:00:00').getTime()) / 86400000)
}

export const hoy = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function resumenArea(a) {
  const r = { total: a.items.length, ok: 0, rep: 0, fuera: 0, none: 0, afuera: 0 }
  a.items.forEach((it) => {
    r[claseEstado(it.estado)]++
    if (!it.enKraal) r.afuera++
  })
  r.pct = r.total ? Math.round((r.ok / r.total) * 100) : 0
  return r
}

export const pendiente = (retiro) => norm(retiro.estado) !== 'devuelto'

export const ordenarRetiros = (rs) =>
  [...rs].sort((a, b) => String(b.fechaRetiro).localeCompare(String(a.fechaRetiro)) || b.fila - a.fila)

// Una revisión con más de 6 meses se marca como vencida (la planilla pide revisar dos veces por año)
export const REVISION_VENCIDA_DIAS = 183
