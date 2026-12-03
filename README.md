# ⚜️ Materiales del 606

App en React para ver y editar el inventario del Kraal y la planilla de retiros,
usando la planilla de Google **"Materiales del 606"** como base de datos.

- Resumen por área: % en condiciones, elementos a reparar, fuera del Kraal, encargado y fecha de última revisión
  (se marca "toca revisar" después de 6 meses).
- Una pestaña por área (Carpas, Carpones, Hidráulica, Electricidad, Cocina, Limpieza, Herramientas, Gas):
  editar elemento, cantidad, estado y observaciones; marcar "En Kraal" con un click; agregar y borrar elementos;
  marcar el área como revisada hoy.
- Retiros: registrar quién se lleva qué (queda en la hoja `Retiros` y los elementos elegidos pasan a "fuera del Kraal")
  y registrar la devolución (vuelven al Kraal).
- Mapa del Kraal: el plano de ubicaciones de la hoja INICIO, con las referencias 01–09 y acceso directo a cada área.
  Está copiado a mano en `src/components/MapaKraal.jsx`: si se cambia el dibujo en la planilla, hay que actualizarlo ahí.
- Los datos se leen de la planilla cada 15 segundos y al volver a la pestaña. Lo que se edita a mano en la planilla
  también aparece en la app.

## Cómo lee la planilla

La app **no cambia el formato** de la planilla. En cada hoja busca las tablas cuyo encabezado tenga
`Estado` y `En Kraal`, por ejemplo:

```
Elemento | Cantidad | Estado | En Kraal | Observaciones
N°       | Tipo     | Estado | En Kraal | Ultima Revision | Observaciones     (Carpas)
```

Las filas van debajo del encabezado hasta la primera fila vacía. Las tablas viejas
(`ELEMENTOS | EXISTENCIAS | A REPARAR | EN CONDICIONES`) y las listas "A comprar" se ignoran.
Las opciones de Estado, Rama y Área salen de los desplegables de la planilla.

- **Hoja nueva de área:** si tiene una tabla con ese encabezado, aparece sola en la app.
- **Agregar un elemento:** se escribe en la primera fila libre debajo de la tabla. Si no queda una fila
  de separación, se corren hacia abajo solo las celdas de esa tabla, no la fila entera.
- **Edición concurrente:** antes de escribir, la app verifica que la fila siga teniendo el mismo elemento.
  Si alguien insertó o borró filas mientras tanto, pide actualizar en vez de escribir en el lugar equivocado.
- **Títulos de tablas:** en las hojas con más de una tabla se configuran en `TITULOS_TABLAS` dentro de `Code.gs`.

## 1. Probar en modo demo

```bash
npm install
npm run dev
```

Si no hay `VITE_API_URL` en el archivo `.env`, la app funciona en **modo demo** con datos de ejemplo guardados en el navegador.

## 2. Conectar con la planilla

1. Abrí la planilla **Materiales del 606** y entrá a **Extensiones > Apps Script**.
2. Borrá el contenido de `Code.gs`, pegá el archivo `google-apps-script/Code.gs` de este proyecto y guardá.
3. (Opcional) Elegí la función **`probar`** y tocá **Ejecutar**. Aceptá los permisos. En el registro de ejecución
   vas a ver las áreas y tablas que detecta.
4. Tocá **Implementar > Nueva implementación**, elegí **Aplicación web** y configurá:
   - *Ejecutar como:* **Yo**
   - *Quién tiene acceso:* **Cualquier persona**
5. Copiá la URL que termina en `/exec`.
6. Creá un archivo `.env` en la raíz del proyecto (podés copiar `.env.example`) con:
   ```
   VITE_API_URL=https://script.google.com/macros/s/XXXXXXXX/exec
   ```
7. Reiniciá `npm run dev`.

> El script abre la planilla por su ID (`SPREADSHEET_ID` en `Code.gs`), así que también funciona desde un
> proyecto de Apps Script que ya tengas implementado. En ese caso pegá el código nuevo y andá a
> **Implementar > Administrar implementaciones > Editar > Nueva versión**: la URL `/exec` no cambia.
> Cada vez que cambies `Code.gs` tenés que publicar una versión nueva; si no, los cambios no se aplican.

## Publicarla

`npm run build` genera la carpeta `dist/`. Podés subirla gratis a Netlify, Vercel o GitHub Pages.
En la configuración del hosting, definí la variable `VITE_API_URL`.

⚠️ Cualquier persona que tenga la URL `/exec` puede leer y escribir en la planilla. No la publiques en lugares abiertos.
Google guarda el historial de versiones de la planilla (**Archivo > Historial de versiones**), por si hay que deshacer algo.
