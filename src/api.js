// Capa de datos: habla con Google Apps Script (planilla "Materiales del 606") o,
// si no hay URL configurada, usa un modo demo que guarda todo en el navegador.
import { crearDemo } from './demoData'

export const API_URL = import.meta.env.VITE_API_URL || ''
export const DEMO = !API_URL

/* ---------------------------- Google Sheets ---------------------------- */

async function remoteGet() {
  const res = await fetch(`${API_URL}?t=${Date.now()}`)
  const json = await res.json()
  if (!json.ok) throw new Error(json.error)
  return json.data
}

async function remotePost(action, payload) {
  // text/plain evita el preflight CORS que Apps Script no soporta
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, payload }),
  })
  const json = await res.json()
  if (!json.ok) throw new Error(json.error)
  return json.data
}

/* ------------------------------ Modo demo ------------------------------ */

const KEY = 'scout-inventario-demo-v2'
const hoy = () => new Date().toISOString().slice(0, 10)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  const s = crearDemo()
  save(s)
  return s
}
function save(db) {
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* ignore */ }
}
const snapshot = (db) => ({ ...db, actualizado: new Date().toISOString() })

function buscar(db, id) {
  for (const a of db.areas) {
    const it = a.items.find((x) => x.id === id)
    if (it) return { area: a, it }
  }
  throw new Error('No encontré ese elemento. Actualizá y probá de nuevo.')
}

const demoActions = {
  updateItem(db, p) { Object.assign(buscar(db, p.id).it, p.cambios) },
  addItem(db, p) {
    const a = db.areas.find((x) => x.hoja === p.hoja)
    const ti = a.tablas.findIndex((t) => t.fila === p.fila && t.col === p.col)
    if (!String(p.datos?.nombre || p.datos?.numero || '').trim()) throw new Error('El elemento necesita un nombre')
    a.items.push({ enKraal: true, ...p.datos, id: `${a.hoja}!${Date.now()}`, tabla: ti })
  },
  deleteItem(db, p) {
    const { area } = buscar(db, p.id)
    area.items = area.items.filter((x) => x.id !== p.id)
  },
  setEnKraal(db, p) { p.items.forEach((i) => { buscar(db, i.id).it.enKraal = !!p.valor }) },
  setRevision(db, p) { db.areas.find((x) => x.hoja === p.hoja).actualizado = p.fecha || hoy() },
  addRetiro(db, p) {
    if (!p.retira?.trim()) throw new Error('Indicá quién retira')
    if (!p.elementos?.trim()) throw new Error('Indicá qué elementos se retiran')
    const fila = Math.max(1, ...db.retiros.map((r) => r.fila)) + 1
    db.retiros.push({
      fila, retira: p.retira.trim(), rama: p.rama || '', area: p.area || '', elementos: p.elementos.trim(),
      actividad: p.actividad || '', fechaRetiro: p.fechaRetiro || hoy(), fechaDevolucion: '',
      estado: 'No devuelto', observaciones: p.observaciones || '',
    })
    demoActions.setEnKraal(db, { items: p.marcarFuera || [], valor: false })
  },
  updateRetiro(db, p) {
    const r = db.retiros.find((x) => x.fila === p.fila)
    if (!r) throw new Error('Retiro no encontrado')
    Object.assign(r, p.cambios)
    demoActions.setEnKraal(db, { items: p.marcarEnKraal || [], valor: true })
  },
}

/* ------------------------------- Público ------------------------------- */

export const fetchAll = async () => (DEMO ? snapshot(load()) : remoteGet())

export async function accion(action, payload) {
  if (!DEMO) return remotePost(action, payload)
  const db = load()
  demoActions[action](db, payload)
  save(db)
  return snapshot(db)
}

// Valores que el backend usa para verificar que la fila no cambió antes de escribir
export const esperado = (it) => (it.nombre !== undefined && it.nombre !== '' ? { nombre: it.nombre } : { numero: it.numero })
export const refItem = (it) => ({ id: it.id, esperado: esperado(it) })
