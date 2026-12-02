// Datos de ejemplo para el modo demo, con la misma forma que devuelve el Apps Script.
const ESTADOS = ['En condiciones', 'A reparar', 'Fuera de servicio']
const T = (titulo, campos) => ({ titulo, campos, fila: 6, col: 1, opcionesEstado: ESTADOS })
const BASICA = ['nombre', 'cantidad', 'estado', 'enKraal', 'observaciones']

function area(hoja, encargado, actualizado, tablas, filas) {
  return {
    hoja, encargado, ayudante: 'Clan', actualizado,
    tablas: tablas.map((t, i) => ({ ...t, fila: 6 + i * 20 })),
    items: filas.map(([tabla, datos], i) => ({ id: `${hoja}!${i}`, tabla, enKraal: true, ...datos })),
  }
}

const b = (nombre, cantidad, estado = 'En condiciones', observaciones = '', enKraal = true) =>
  [0, { nombre, cantidad, estado, observaciones, enKraal }]

export function crearDemo() {
  return {
    areas: [
      area('Carpas', 'Bogner Tobias', '2026-07-25', [
        T('Carpas', ['numero', 'tipo', 'estado', 'enKraal', 'revision', 'observaciones']),
        { ...T('Estacas y accesorios', ['numero', 'nombre', 'cantidad', 'estado', 'enKraal', 'observaciones']), opcionesEstado: ['Bueno', 'Revisar', 'Sin existencias'] },
      ], [
        [0, { numero: 1, tipo: 'Canadiense', estado: 'A reparar', revision: '2026-07-25', observaciones: 'Bolsa rota y tajo en cubretecho' }],
        [0, { numero: 2, tipo: 'Pato', estado: 'En condiciones', revision: '2026-07-25' }],
        [0, { numero: 3, tipo: 'Canadiense', estado: 'Fuera de servicio', revision: '2026-07-25', observaciones: 'Sin cubretecho' }],
        [0, { numero: 'C', tipo: 'Canadiense nueva', estado: 'En condiciones', enKraal: false, observaciones: 'Bolsa gris' }],
        [0, { numero: 'C', tipo: 'Canadiense nueva', estado: 'En condiciones', enKraal: false, observaciones: 'Bolsa gris' }],
        [0, { numero: 'I', tipo: 'Iglu Nueva', estado: 'En condiciones' }],
        [1, { numero: 1, nombre: 'Estacas de hierro', cantidad: '13 juegos de carpas', estado: 'Bueno' }],
        [1, { numero: 2, nombre: 'Separadores', cantidad: 24, estado: 'Bueno' }],
      ]),
      area('Electricidad', 'Botta Conrado', '2026-11-05', [T('', BASICA)], [
        b('Tablero', 1, 'En condiciones', '2 térmicas, 1 disyuntor y 4 tomas'),
        b('Guirnalda 26m', 1),
        b('Guirnalda 20m', 1, 'Fuera de servicio', '4 portafocos en mal estado'),
        b('Reflector 50W', 1),
        b('Prolongación 50m', 1),
        b('Focos led', 17),
      ]),
      area('Gas', 'Sibilia Fabrizio', '2025-11-01', [T('', BASICA)], [
        b('Garrafas de 3 kg', 7, 'En condiciones', '1 garrafa a reparar'),
        b('Anafes', 5, 'En condiciones', 'Aclarar nuevos anafes', false),
        b('Soles de noche', 15, 'A reparar', '2 en condición / 13 necesitan mantenimiento'),
        b('Camisas', 0, 'Fuera de servicio'),
      ]),
      area('Herramientas', 'Olivera Angel y Boloqui David', '2026-11-14', [T('Cajón grande', BASICA), T('Cajón chico y cajoncito', BASICA)], [
        b('Sierra de arco', 7, 'En condiciones', 'Faltan 4'),
        b('Pala (ancha)', 3),
        b('Pico', 1, 'En condiciones', 'Lo tiene Conra', false),
        [1, { nombre: 'Machete', cantidad: 3, estado: 'En condiciones', enKraal: true }],
        [1, { nombre: 'Alicate', cantidad: 2, estado: 'A reparar', enKraal: true, observaciones: 'Mal estado' }],
      ]),
    ],
    retiros: [
      { fila: 2, retira: 'Agustin Bogner', rama: 'Scouts', area: 'Carpas', elementos: '2 carpas nuevas y 40 estacas', actividad: 'Olimpiadas', fechaRetiro: '2026-09-19', fechaDevolucion: '', estado: 'No devuelto', observaciones: '' },
    ],
    opcionesRetiro: {
      rama: ['Lobatos', 'Scouts', 'Raiders', 'Rovers'],
      area: ['Carpas', 'Electricidad', 'Gas', 'Herramientas'],
      estado: ['Devuelto', 'No devuelto'],
    },
  }
}
