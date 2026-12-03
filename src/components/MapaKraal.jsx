import { useState } from 'react'
import { icono, norm } from '../utils'

// Mapa del Kraal copiado del dibujo de la hoja INICIO de la planilla
// ("UBICACIONES DE ELEMENTOS KRAAL"). Coordenadas en píxeles de la hoja.
// Si se cambia el dibujo en la planilla, hay que actualizar estas listas a mano.

const W = 1630
const H = 570

// Paredes gruesas (bordes de celda en la planilla): [x1, y1, x2, y2]
const PAREDES = [
  [0, 231, 1333, 231], [0, 230, 0, 569], [-2, 567, 1630, 567], [1628, -2, 1628, 569],
  [444, 230, 444, 442], [888, 230, 888, 442],
  [1332, -2, 1332, 106], [1332, 126, 1332, 443],
  [1330, 441, 1481, 441], [1480, 168, 1480, 443], [1480, 147, 1630, 147],
]
// Líneas finas (escalera de celdas al costado de los caños)
const ESCALONES = [168, 189, 210, 231, 252, 273, 294, 315, 336, 357, 378, 399, 420, 441, 462, 483, 505, 525, 547]

const PAPEL = '#fce5cd'

// x, y, w, h, líneas de texto. v = texto vertical, num = ubicación numerada
const CAJAS = [
  { x: 3, y: 233, w: 155, h: 59, t: ['Tablas estantería'] },
  { x: 263, y: 233, w: 84, h: 73, t: ['Arcón', 'C7J'] },
  { x: 348, y: 233, w: 91, h: 73, t: ['Tribu'] },
  { x: 476, y: 233, w: 155, h: 59, t: ['07'], num: '07' },
  { x: 629, y: 233, w: 144, h: 60, t: ['09'], num: '09' },
  { x: 446, y: 285, w: 59, h: 149, v: true, t: ['Cajón Jefatura', 'Banderas viejas', 'Botiquín'] },
  { x: 211, y: 472, w: 229, h: 91, t: ['Cajón C7J'], fs: 20 },
  { x: 567, y: 445, w: 172, h: 118, t: ['Carpas', 'Toldos', 'Mediasombras', 'Pilotos', 'Estacas y estacones', 'Roldanas (caja azul)'] },
  { x: 820, y: 233, w: 65, h: 54, t: ['Pinturas y', 'pinceles'], fs: 12 },
  { x: 820, y: 282, w: 65, h: 178, v: true, t: ['08', 'Cajón de Manada', 'Garrafas y anafes', 'Comida (conservadoras)'], num: '08', fs: 11 },
  { x: 894, y: 233, w: 59, h: 54, t: ['Carpón', 'Almacén'], fill: '#cfe2f3', fs: 11 },
  { x: 953, y: 233, w: 66, h: 54, t: ['Carpón', 'Cocina'], fill: '#000000', fs: 11 },
  { x: 1020, y: 233, w: 66, h: 54, t: ['Carpón', 'Manada'], fill: '#ffffff', fs: 11 },
  { x: 1087, y: 233, w: 172, h: 54, t: ['Estanterías'] },
  { x: 1259, y: 233, w: 69, h: 60, t: ['Carreteles', '100 y 200', 'Baldes', 'Fuentones'], fs: 10 },
  { x: 893, y: 288, w: 47, h: 167, v: true, t: ['Caños carpones', 'Uniones carpones', 'Gomas', 'Sogas'], fs: 11 },
  { x: 941, y: 288, w: 69, h: 167, v: true, t: ['02'], num: '02' },
  { x: 894, y: 517, w: 126, h: 46, t: ['Perfiles C', 'Astas'] },
  { x: 1052, y: 334, w: 84, h: 99, v: true, t: ['01'], num: '01' },
  { x: 1137, y: 302, w: 84, h: 132, v: true, t: ['04'], num: '04' },
  { x: 1259, y: 288, w: 69, h: 154, v: true, t: ['03', 'Remos', 'Atizador y tenedor largo', 'Paellera chica'], num: '03', fs: 11 },
  { x: 1335, y: 0, w: 65, h: 91, v: true, t: ['06', 'Motosierra'], num: '06', fs: 12 },
  { x: 1402, y: 0, w: 155, h: 55, t: ['Hierros varios', 'Silletas', 'Est. carrito'] },
  { x: 1559, y: 0, w: 65, h: 91, v: true, t: ['05', 'Carritos'], num: '05', fs: 12 },
  { x: 1333, y: 133, w: 31, h: 100, v: true, t: ['Motos'] },
  { x: 1334, y: 233, w: 30, h: 206, v: true, t: ['Parrillas'], fs: 18 },
  { x: 1370, y: 190, w: 99, h: 118, v: true, t: ['Freezer'] },
  { x: 1370, y: 307, w: 99, h: 153, v: true, t: ['Freezer'] },
  { x: 1343, y: 468, w: 144, h: 96, t: ['Horno', 'Bandejas viejas', 'Carbón'], fs: 16 },
  { x: 1505, y: 150, w: 116, h: 91, v: true, t: ['Inodoros', 'Ladrillos horno'], fs: 11 },
  { x: 1508, y: 243, w: 116, h: 314, v: true, t: ['Caños', 'Bidones', 'Bacha', 'Paellera'], fs: 20 },
]
const CIRCULOS = [[1609, 104], [1609, 133]]

// Referencias de la hoja INICIO. `areas` son las pestañas de la app a las que lleva cada ubicación.
const UBICACIONES = [
  { num: '01', label: 'Hidráulica y Electricidad', areas: ['Hidráulica', 'Electricidad'] },
  { num: '02', label: 'Gas', areas: ['Gas'] },
  { num: '03', label: 'Cocina', areas: ['Cocina'] },
  { num: '04', label: 'Limpieza', areas: ['Limpieza'] },
  { num: '05', label: 'Herramientas grande', areas: ['Herramientas'] },
  { num: '06', label: 'Herramientas chico', areas: ['Herramientas'] },
  { num: '07', label: 'Eventos', areas: [] },
  { num: '08', label: 'Lonas extras', areas: [] },
  { num: '09', label: 'Repuestos carpa', areas: ['Carpas'] },
]

function Caja({ c, activa, onClick }) {
  const fill = c.fill || PAPEL
  const ink = fill === '#000000' ? '#ffffff' : '#1e1e1e'
  const fs = c.fs || (c.num && c.t.length === 1 ? 18 : 14)
  const lh = fs * 1.2
  const cx = c.x + c.w / 2
  const cy = c.y + c.h / 2
  const y0 = cy - ((c.t.length - 1) * lh) / 2
  return (
    <g className={`mapa-caja${c.num ? ' num' : ''}${activa ? ' activa' : ''}`} onClick={onClick}>
      <rect x={c.x} y={c.y} width={c.w} height={c.h} fill={fill} stroke="#000" strokeWidth="1" />
      <text
        x={cx} y={y0} fontSize={fs} fill={ink} textAnchor="middle" dominantBaseline="central"
        transform={c.v ? `rotate(-90 ${cx} ${cy})` : undefined}
      >
        {c.t.map((l, i) => <tspan key={i} x={cx} y={y0 + i * lh} fontWeight={c.num && i === 0 ? 700 : 400}>{l}</tspan>)}
      </text>
    </g>
  )
}

export default function MapaKraal({ data, onArea }) {
  const [sel, setSel] = useState(null)
  const hojas = new Map((data?.areas || []).map((a) => [norm(a.hoja), a.hoja]))
  const toggle = (num) => setSel((s) => (s === num ? null : num))

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Ubicaciones de elementos en el Kraal</h2>
        <span className="muted small">Tocá un número para ver qué hay ahí</span>
      </div>

      <div className="mapa-wrap">
        <svg className="mapa" viewBox={`-6 -6 ${W + 12} ${H + 12}`} role="img" aria-label="Mapa del Kraal">
          <rect x="-6" y="-6" width={W + 12} height={H + 12} fill="#ffffff" />
          {ESCALONES.map((y) => <line key={y} x1="1481" y1={y} x2="1626" y2={y} stroke="#000" strokeWidth="1" />)}
          <line x1="1480" y1="443" x2="1480" y2="566" stroke="#000" strokeWidth="1" />
          {CIRCULOS.map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="15.5" fill={PAPEL} stroke="#000" />)}
          {CAJAS.map((c, i) => (
            <Caja key={i} c={c} activa={c.num && c.num === sel} onClick={c.num ? () => toggle(c.num) : undefined} />
          ))}
          {PAREDES.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#000" strokeWidth="4" strokeLinecap="square" />
          ))}
        </svg>
      </div>

      <ul className="mapa-ref">
        {UBICACIONES.map((u) => {
          const areas = u.areas.map((a) => hojas.get(norm(a))).filter(Boolean)
          return (
            <li key={u.num} className={sel === u.num ? 'activa' : ''}>
              <button className="mapa-num" onClick={() => toggle(u.num)}>{u.num}</button>
              <span>{u.label}</span>
              {areas.map((a) => (
                <button key={a} className="btn ghost sm" onClick={() => onArea(a)}>{icono(a)} {a}</button>
              ))}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
