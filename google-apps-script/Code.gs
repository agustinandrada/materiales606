/**
 * Backend de Intendencia Scout sobre la planilla "Materiales del 606".
 *
 * No cambia el formato de la planilla: lee y edita las tablas de inventario
 * que ya existen en cada hoja de área (Carpas, Gas, Cocina, ...), y anota los
 * retiros en la hoja "Retiros".
 *
 * Una tabla de inventario es cualquier fila de encabezados que tenga una
 * columna "En Kraal" y una columna "Estado"; por ejemplo:
 *    Elemento | Cantidad | Estado | En Kraal | Observaciones
 *    N°       | Tipo     | Estado | En Kraal | Ultima Revision | Observaciones
 * Las filas de datos van debajo, hasta la primera fila vacía.
 *
 * Instalación:
 *  1. Abrir la planilla > Extensiones > Apps Script y pegar este archivo completo.
 *  2. Implementar > Nueva implementación > Aplicación web
 *       Ejecutar como: Yo   |   Quién tiene acceso: Cualquier persona
 *  3. Copiar la URL (/exec) en el archivo .env del proyecto (VITE_API_URL).
 *  Opcional: ejecutar `probar` desde el editor para ver qué tablas detecta.
 */

var SPREADSHEET_ID = '1TOQWWvlOBMRwA_O_RfVdVe9MzQ_BywfzydKk_8y7PYg';
var HOJA_RETIROS = 'Retiros';

// Nombres opcionales para hojas que tienen más de una tabla (clave: Hoja!Celda del primer encabezado)
var TITULOS_TABLAS = {
  'Carpas!L14': 'Carpas',
  'Carpas!S14': 'Estacas y accesorios',
  'Herramientas!K6': 'Cajón grande',
  'Herramientas!K21': 'Cajón chico y cajoncito'
};

// Encabezado de la planilla (normalizado) -> campo de la app
var CAMPOS = {
  'elemento': 'nombre', 'elementos': 'nombre',
  'n°': 'numero', 'nº': 'numero', 'n': 'numero', 'numero': 'numero',
  'tipo': 'tipo',
  'cantidad': 'cantidad',
  'estado': 'estado',
  'en kraal': 'enKraal',
  'observaciones': 'observaciones',
  'ultima revision': 'revision'
};

var COLS_RETIROS = {
  'retira': 'retira', 'rama': 'rama', 'area': 'area', 'elementos': 'elementos',
  'actividad': 'actividad', 'fecha retiro': 'fechaRetiro', 'fecha devolucion': 'fechaDevolucion',
  'estado': 'estado', 'observaciones': 'observaciones'
};

/* ------------------------------------------------------------------ */
/* Endpoints HTTP                                                      */
/* ------------------------------------------------------------------ */

function doGet() {
  try {
    return json_({ ok: true, data: leerTodo_() });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var p = body.payload || {};
    var acciones = {
      updateItem: actualizarItem_,
      addItem: agregarItem_,
      deleteItem: borrarItem_,
      setEnKraal: function (q) { marcarEnKraal_(q.items, q.valor); },
      setRevision: marcarRevisionArea_,
      addRetiro: agregarRetiro_,
      updateRetiro: actualizarRetiro_
    };
    if (!acciones[body.action]) throw new Error('Acción desconocida: ' + body.action);
    var result = acciones[body.action](p);
    SpreadsheetApp.flush();
    return json_({ ok: true, result: result || null, data: leerTodo_() });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/* Lectura                                                             */
/* ------------------------------------------------------------------ */

function leerTodo_() {
  var ss = ss_();
  var areas = [];
  ss.getSheets().forEach(function (hoja) {
    if (hoja.isSheetHidden() || hoja.getName() === HOJA_RETIROS) return;
    var area = leerArea_(hoja);
    if (area) areas.push(area);
  });
  var retiros = leerRetiros_();
  return {
    areas: areas,
    retiros: retiros.filas,
    opcionesRetiro: retiros.opciones,
    actualizado: new Date().toISOString()
  };
}

function leerArea_(hoja) {
  var datos = hoja.getDataRange().getValues();
  var tablas = detectarTablas_(hoja, datos);
  if (!tablas.length) return null;

  var items = [];
  tablas.forEach(function (t, ti) {
    for (var r = t.desde; r <= t.hasta; r++) {
      var it = { id: idItem_(hoja.getName(), r + 1, t.col + 1), tabla: ti, fila: r + 1 };
      t.campos.forEach(function (campo, k) {
        if (campo) it[campo] = valor_(datos[r][t.col + k], campo);
      });
      it.enKraal = it.enKraal === true;
      items.push(it);
    }
  });

  var revision = buscarEtiqueta_(datos, /^fecha actualizacion/);
  return {
    hoja: hoja.getName(),
    encargado: textoEtiqueta_(datos, /^encargado/),
    ayudante: textoEtiqueta_(datos, /^ayudante/),
    actualizado: revision ? valor_(revision.valor, 'revision') : '',
    tablas: tablas.map(function (t) {
      return {
        titulo: t.titulo, campos: t.campos.filter(Boolean),
        fila: t.fila + 1, col: t.col + 1, opcionesEstado: t.opcionesEstado
      };
    }),
    items: items
  };
}

// Busca filas de encabezados con "En Kraal" y "Estado" y delimita cada tabla.
function detectarTablas_(hoja, datos) {
  var tablas = [];
  for (var r = 0; r < datos.length; r++) {
    for (var c = 0; c < datos[r].length; c++) {
      if (norm_(datos[r][c]) !== 'en kraal') continue;
      var c0 = c, c1 = c;
      // La tabla abarca solo encabezados conocidos y contiguos (no notas sueltas al lado)
      while (c0 > 0 && CAMPOS[norm_(datos[r][c0 - 1])]) c0--;
      while (c1 + 1 < datos[r].length && CAMPOS[norm_(datos[r][c1 + 1])]) c1++;
      var campos = [];
      for (var k = c0; k <= c1; k++) campos.push(CAMPOS[norm_(datos[r][k])] || null);
      if (campos.indexOf('estado') < 0) continue;
      if (campos.indexOf('nombre') < 0 && campos.indexOf('numero') < 0) continue;

      var hasta = r;
      while (hasta + 1 < datos.length && !filaVacia_(datos[hasta + 1], c0, c1)) hasta++;

      var ref = hoja.getName() + '!' + a1_(r + 1, c0 + 1);
      var colEstado = c0 + campos.indexOf('estado');
      tablas.push({
        fila: r, col: c0, ancho: c1 - c0 + 1, desde: r + 1, hasta: hasta, campos: campos,
        titulo: TITULOS_TABLAS[ref] || '',
        opcionesEstado: opcionesValidacion_(hoja.getRange(r + 2, colEstado + 1))
      });
      c = c1;
    }
  }
  return tablas;
}

function leerRetiros_() {
  var hoja = ss_().getSheetByName(HOJA_RETIROS);
  if (!hoja) return { filas: [], opciones: {} };
  var datos = hoja.getDataRange().getValues();
  var cols = columnasRetiros_(datos[0] || []);
  var filas = [];
  for (var r = 1; r < datos.length; r++) {
    if (filaVacia_(datos[r], 0, datos[r].length - 1)) continue;
    var o = { fila: r + 1 };
    Object.keys(cols).forEach(function (campo) {
      o[campo] = valor_(datos[r][cols[campo]], /^fecha/i.test(campo) ? 'revision' : campo);
    });
    filas.push(o);
  }
  var opciones = {};
  ['rama', 'area', 'estado'].forEach(function (campo) {
    if (cols[campo] !== undefined) opciones[campo] = opcionesValidacion_(hoja.getRange(2, cols[campo] + 1));
  });
  return { filas: filas, opciones: opciones };
}

/* ------------------------------------------------------------------ */
/* Edición de inventario                                               */
/* ------------------------------------------------------------------ */

function actualizarItem_(p) {
  var ref = ubicarItem_(p.id, p.esperado);
  escribirCampos_(ref, p.cambios || {});
  return { id: p.id };
}

function agregarItem_(p) {
  var hoja = hojaArea_(p.hoja);
  var tabla = tablaEn_(hoja, Number(p.fila), Number(p.col));
  if (!p.datos || !(String(p.datos.nombre || '').trim() || String(p.datos.numero || '').trim())) {
    throw new Error('El elemento necesita un nombre');
  }
  var ultima = tabla.hasta + 1;           // fila (1-based) del último dato o del encabezado
  var destino = ultima + 1;
  var ancho = tabla.ancho;
  var siguiente = destino + 1 <= hoja.getMaxRows()
    ? hoja.getRange(destino + 1, tabla.col + 1, 1, ancho).getValues()[0] : [];
  // Si no queda una fila libre de separación, corre hacia abajo solo las celdas de esta tabla
  if (!filaVacia_(siguiente, 0, ancho - 1)) {
    hoja.getRange(destino, tabla.col + 1, 1, ancho).insertCells(SpreadsheetApp.Dimension.ROWS);
  }
  var dst = hoja.getRange(destino, tabla.col + 1, 1, ancho);
  if (ultima > tabla.fila + 1) {
    var src = hoja.getRange(ultima, tabla.col + 1, 1, ancho);
    src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
  }
  dst.clearContent();
  var datos = p.datos;
  if (datos.enKraal === undefined) datos.enKraal = true;
  escribirCampos_({ hoja: hoja, fila: destino, col: tabla.col + 1, campos: tabla.campos }, datos);
  return { id: idItem_(hoja.getName(), destino, tabla.col + 1) };
}

function borrarItem_(p) {
  var ref = ubicarItem_(p.id, p.esperado);
  ref.hoja.getRange(ref.fila, ref.col, 1, ref.campos.length).deleteCells(SpreadsheetApp.Dimension.ROWS);
  return { id: p.id };
}

function marcarEnKraal_(items, valor) {
  (items || []).forEach(function (it) {
    escribirCampos_(ubicarItem_(it.id, it.esperado), { enKraal: !!valor });
  });
}

function marcarRevisionArea_(p) {
  var hoja = hojaArea_(p.hoja);
  var datos = hoja.getDataRange().getValues();
  var et = buscarEtiqueta_(datos, /^fecha actualizacion/);
  if (!et) throw new Error('La hoja ' + p.hoja + ' no tiene celda "FECHA ACTUALIZACIÓN:"');
  // Si la fecha estaba escrita en la misma celda que la etiqueta, va en la celda de al lado
  hoja.getRange(et.fila + 1, et.col + (et.enLinea ? 2 : 1)).setValue(fecha_(p.fecha));
}

// Devuelve la ubicación del ítem, verificando que la fila siga siendo la misma
// (por si alguien insertó o borró filas en la planilla mientras tanto).
function ubicarItem_(id, esperado) {
  var partes = String(id).split('!');
  var col = Number(partes.pop()), fila = Number(partes.pop()), nombreHoja = partes.join('!');
  var hoja = hojaArea_(nombreHoja);
  var tabla = tablaEn_(hoja, null, col, fila);
  var ref = { hoja: hoja, fila: fila, col: col, campos: tabla.campos };
  if (esperado) {
    var actual = hoja.getRange(fila, col, 1, tabla.campos.length).getValues()[0];
    var cambio = Object.keys(esperado).some(function (campo) {
      var k = tabla.campos.indexOf(campo);
      return k >= 0 && norm_(actual[k]) !== norm_(esperado[campo]);
    });
    if (cambio) throw new Error('La planilla cambió mientras editabas. Actualizá y probá de nuevo.');
  }
  return ref;
}

// Busca la tabla por su encabezado (fila/col) o por una fila de datos que contenga.
function tablaEn_(hoja, filaEnc, col, filaDato) {
  var tablas = detectarTablas_(hoja, hoja.getDataRange().getValues());
  for (var i = 0; i < tablas.length; i++) {
    var t = tablas[i];
    if (t.col + 1 !== col) continue;
    if (filaEnc && t.fila + 1 === filaEnc) return t;
    if (filaDato && filaDato > t.fila + 1 && filaDato <= t.hasta + 1) return t;
  }
  throw new Error('No encontré esa tabla o ese elemento en la hoja ' + hoja.getName() + '. Actualizá y probá de nuevo.');
}

function escribirCampos_(ref, cambios) {
  Object.keys(cambios).forEach(function (campo) {
    var k = ref.campos.indexOf(campo);
    if (k < 0) return;
    var v = cambios[campo];
    if (campo === 'enKraal') v = v === true || v === 'true';
    else if (campo === 'revision') v = v ? fecha_(v) : '';
    else if (campo === 'cantidad' || campo === 'numero') v = numeroOTexto_(v);
    else v = v === null || v === undefined ? '' : String(v);
    ref.hoja.getRange(ref.fila, ref.col + k).setValue(v);
  });
}

/* ------------------------------------------------------------------ */
/* Retiros                                                             */
/* ------------------------------------------------------------------ */

function agregarRetiro_(p) {
  if (!String(p.retira || '').trim()) throw new Error('Indicá quién retira');
  if (!String(p.elementos || '').trim()) throw new Error('Indicá qué elementos se retiran');
  var hoja = hojaRetiros_();
  var datos = hoja.getDataRange().getValues();
  var cols = columnasRetiros_(datos[0]);
  var fila = datos.length + 1;
  for (var r = 1; r < datos.length; r++) {
    if (filaVacia_(datos[r], 0, datos[r].length - 1)) { fila = r + 1; break; }
  }
  var o = {
    retira: String(p.retira).trim(), rama: p.rama || '', area: p.area || '',
    elementos: String(p.elementos).trim(), actividad: p.actividad || '',
    fechaRetiro: fecha_(p.fechaRetiro), fechaDevolucion: '',
    estado: p.estado || 'No devuelto', observaciones: p.observaciones || ''
  };
  Object.keys(cols).forEach(function (campo) {
    if (o[campo] !== undefined) hoja.getRange(fila, cols[campo] + 1).setValue(o[campo]);
  });
  marcarEnKraal_(p.marcarFuera, false);
  return { fila: fila };
}

function actualizarRetiro_(p) {
  var hoja = hojaRetiros_();
  var datos = hoja.getDataRange().getValues();
  var cols = columnasRetiros_(datos[0]);
  var fila = Number(p.fila);
  if (!fila || fila < 2 || fila > datos.length) throw new Error('Retiro no encontrado');
  if (p.esperado && p.esperado.retira !== undefined &&
      norm_(datos[fila - 1][cols.retira]) !== norm_(p.esperado.retira)) {
    throw new Error('La planilla de retiros cambió. Actualizá y probá de nuevo.');
  }
  var cambios = p.cambios || {};
  Object.keys(cambios).forEach(function (campo) {
    if (cols[campo] === undefined) return;
    var v = /^fecha/.test(campo) ? (cambios[campo] ? fecha_(cambios[campo]) : '') : cambios[campo];
    hoja.getRange(fila, cols[campo] + 1).setValue(v);
  });
  marcarEnKraal_(p.marcarEnKraal, true);
  return { fila: fila };
}

function columnasRetiros_(encabezados) {
  var cols = {};
  encabezados.forEach(function (h, i) {
    var campo = COLS_RETIROS[norm_(h)];
    if (campo && cols[campo] === undefined) cols[campo] = i;
  });
  return cols;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

var SS_ = null, TZ_ = null;
function ss_() {
  if (!SS_) SS_ = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  return SS_;
}
function tz_() { return TZ_ || (TZ_ = ss_().getSpreadsheetTimeZone()); }

function hojaArea_(nombre) {
  var h = ss_().getSheetByName(nombre);
  if (!h || nombre === HOJA_RETIROS) throw new Error('No existe la hoja "' + nombre + '"');
  return h;
}

function hojaRetiros_() {
  var h = ss_().getSheetByName(HOJA_RETIROS);
  if (!h) throw new Error('No existe la hoja "' + HOJA_RETIROS + '"');
  return h;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function idItem_(hoja, fila, col) { return hoja + '!' + fila + '!' + col; }

function norm_(v) {
  if (v === null || v === undefined || v === false) return '';
  return String(v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ').trim().replace(/\s*:$/, '');
}

function filaVacia_(fila, c0, c1) {
  for (var c = c0; c <= c1; c++) if (norm_(fila[c]) !== '') return false;
  return true;
}

function valor_(v, campo) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd');
  if (campo === 'enKraal') return v === true;
  return v === null || v === undefined ? '' : v;
}

function fecha_(s) {
  if (!s) return new Date();
  return Utilities.parseDate(String(s).slice(0, 10), tz_(), 'yyyy-MM-dd');
}

function numeroOTexto_(v) {
  var s = String(v === null || v === undefined ? '' : v).trim();
  return /^-?\d+([.,]\d+)?$/.test(s) ? Number(s.replace(',', '.')) : s;
}

function opcionesValidacion_(rango) {
  try {
    var dv = rango.getDataValidation();
    if (!dv) return [];
    var tipo = dv.getCriteriaType();
    var vals = dv.getCriteriaValues();
    if (tipo === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) return vals[0].map(String);
    if (tipo === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE) {
      return vals[0].getValues().map(function (r) { return String(r[0]); }).filter(Boolean);
    }
  } catch (e) { /* sin validación */ }
  return [];
}

// Busca la etiqueta (p. ej. "Encargado:") más arriba en la hoja y devuelve el valor a su derecha.
function buscarEtiqueta_(datos, regex) {
  for (var r = 0; r < datos.length; r++) {
    for (var c = 0; c < datos[r].length; c++) {
      var t = norm_(datos[r][c]);
      if (!regex.test(t)) continue;
      var resto = String(datos[r][c]).replace(/^[^:]*:/, '').trim();
      if (resto && String(datos[r][c]).indexOf(':') >= 0) return { fila: r, col: c, valor: resto, enLinea: true };
      for (var k = c + 1; k < datos[r].length && k <= c + 4; k++) {
        if (norm_(datos[r][k]) !== '') return { fila: r, col: k, valor: datos[r][k] };
      }
    }
  }
  return null;
}

function textoEtiqueta_(datos, regex) {
  var et = buscarEtiqueta_(datos, regex);
  return et ? String(et.valor).trim() : '';
}

function a1_(fila, col) {
  var s = '';
  while (col > 0) { var m = (col - 1) % 26; s = String.fromCharCode(65 + m) + s; col = Math.floor((col - 1) / 26); }
  return s + fila;
}

/* ------------------------------------------------------------------ */
/* Diagnóstico (ejecutar desde el editor de Apps Script)               */
/* ------------------------------------------------------------------ */

function probar() {
  var d = leerTodo_();
  d.areas.forEach(function (a) {
    Logger.log('%s — encargado: %s — %s elementos en %s tabla(s)', a.hoja, a.encargado, a.items.length, a.tablas.length);
    a.tablas.forEach(function (t) { Logger.log('   tabla en fila %s col %s: %s | estados: %s', t.fila, t.col, t.campos.join(', '), t.opcionesEstado.join(' / ')); });
  });
  Logger.log('Retiros: %s', d.retiros.length);
}
