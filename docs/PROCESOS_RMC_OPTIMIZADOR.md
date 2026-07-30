# Procesos - RMC Optimizador

Este documento describe el flujo operativo del CEP `RMC Optimizador`, desde la carga del Excel hasta la generacion de PDFs personalizados en Illustrator.

## Objetivo del CEP

`RMC Optimizador` automatiza la produccion de PDFs personalizados a partir de un roster en Excel y una plantilla abierta en Illustrator.

El panel permite:

- Seleccionar un archivo Excel de roster.
- Convertir el Excel a `output.json`.
- Mostrar en el panel el nombre del roster y el total de piezas.
- Validar que el archivo abierto en Illustrator coincida con el roster del Excel.
- Filtrar piezas por talla y estilo.
- Reemplazar placeholders en la plantilla.
- Guardar un PDF por jugador/pieza.
- Marcar en el JSON las combinaciones ya procesadas.
- Registrar actividad y errores en la consola visual del panel.

## Archivos principales

| Archivo | Responsabilidad |
| --- | --- |
| `index.html` | Estructura visual del panel CEP. |
| `css/style.css` | Estilos del panel y guia visual RMC. |
| `js/main.js` | Control principal del panel, botones, rutas, ejecucion Node y ExtendScript. |
| `js/readExcel.js` | Selecciona y procesa el Excel, genera `output.json`. |
| `js/readMaquetasList.js` | Selecciona una lista diaria, localiza carpetas/maquetas y genera `maquetas.json`. |
| `js/generateMaquetasPdfs.js` | Genera copias PDF de maquetas con datos operativos dibujados. |
| `js/logger.js` | Redirige `console.log`, `console.warn` y `console.error` a la consola visual. |
| `jsx/RMC-Optimizador.jsx` | Script principal ejecutado en Illustrator. |
| `jsx/components/dropdowns.jsx` | Dialogo de configuracion de talla, estilo y opciones avanzadas. |
| `jsx/components/leerJson.jsx` | Lee y filtra `output.json`, valida roster. |
| `jsx/components/guardarPDFs.jsx` | Reemplaza textos, ajusta nombres y guarda PDFs. |
| `jsx/components/extraerMuestrasActual.jsx` | Extrae muestras actuales del documento para validacion. |
| `testing/muestras.json` | Lista maestra de muestras validas. |
| `output.json` | Archivo generado desde Excel y usado por Illustrator. |
| `maquetas.json` | Archivo local generado desde lista diaria para preparar el flujo futuro de maquetas. |

## Flujo general

1. El usuario abre una plantilla PDF/AI en Illustrator.
2. El usuario abre el panel `RMC Optimizador`.
3. El usuario presiona `Procesar Excel + Generar JSON`.
4. `js/main.js` ejecuta `js/readExcel.js` usando Node.
5. `readExcel.js` muestra el selector de archivo Excel.
6. El Excel se convierte a `output.json`.
7. `main.js` lee `output.json` y actualiza el panel con roster y total de piezas.
8. El usuario presiona `Ejecutar Script Illustrator`.
9. `main.js` valida muestras contra `testing/muestras.json`.
10. `main.js` ejecuta `jsx/RMC-Optimizador.jsx` dentro de Illustrator.
11. El JSX muestra un dialogo para elegir `Style`, `Size` y opciones avanzadas.
12. El JSX valida que el nombre del archivo abierto coincida con el roster del Excel.
13. El JSX filtra los jugadores/piezas segun talla y estilo.
14. `guardarPDFs.jsx` reemplaza placeholders en la plantilla.
15. Illustrator guarda un PDF por pieza.
16. El panel marca como completada la combinacion procesada dentro de `output.json`.
17. La consola visual muestra resultado, progreso o errores.

## Flujo preparatorio: maquetas desde lista diaria

ESTADO ACTUAL: La seccion `Maquetas` del panel lee una lista diaria, genera `maquetas.json` y puede crear copias PDF anotadas sin modificar `output.json`, sin escribir SQLite y sin reemplazar PDFs existentes.

El boton `Leer lista para maquetas` ejecuta `js/readMaquetasList.js`, que busca encabezados `WO#`, `Estilo`, `Roster`, `Pcs` y `Emb`, conserva rosters repetidos como lineas separadas y localiza carpetas bajo:

```text
/Volumes/Fullsize/New Art
```

La deteccion inicial considera como maqueta base el PDF visual de la carpeta que contiene roster y style/base style, evitando PDFs con talla final. `TO PRINT` queda pendiente de indexar o acotar antes de habilitarlo como busqueda automatica, porque escanearlo completo puede tardar demasiado.

El boton `Generar PDFs de maquetas` ejecuta `js/generateMaquetasPdfs.js`. Por cada item con `MAQUETA_ENCONTRADA`, crea una copia en `_MAQUETAS_GENERADAS` dentro de la carpeta del pedido. La copia dibuja un rectangulo gris y los campos `Emb`, `WO#`, `Estilo` y `Pcs` con fuente Aldrich 16 pt. Si el PDF destino ya existe, no lo reemplaza.

El boton `Dar de alta piezas` ejecuta `scripts/register-optimizador-27rapid-from-maquetas.js --apply`. Este paso lee `maquetas.json`, ubica el Excel real del roster dentro de la carpeta detectada y registra pedidos, lineas, assets y outputs esperados en las tablas `rmc_opt_*` de la SQLite compartida. Antes de escribir en SQLite, el script crea un backup automatico en la carpeta `backups` junto a la BD.

## Proceso 1: carga del Excel

El proceso inicia con el boton:

```html
<button id="btnProcesar">
    Procesar Excel + Generar JSON
</button>
```

En `js/main.js`, el listener ejecuta:

```js
exec(`${quoteShell(NODE_PATH)} ${quoteShell(READ_EXCEL_PATH)}`, ...)
```

Las rutas se calculan dinamicamente desde la carpeta real de la extension:

```js
PANEL_ROOT = csInterface.getSystemPath(SystemPath.EXTENSION);
READ_EXCEL_PATH = path.join(PANEL_ROOT, "js", "readExcel.js");
OUTPUT_JSON_PATH = path.join(PANEL_ROOT, "output.json");
```

Esto evita depender de rutas absolutas viejas o del nombre anterior de la extension.

## Proceso 2: generacion de `output.json`

`js/readExcel.js`:

- Borra `output.json` si ya existe.
- Abre un selector de archivos con `osascript`.
- Acepta archivos `.xlsx` y `.xls`.
- Lee la primera hoja del workbook.
- Extrae datos del roster.
- Genera una estructura JSON con:

```json
{
  "roster": "Nombre del roster",
  "totalPieces": "Total de piezas",
  "players": [
    {
      "style": "T5000A",
      "variant": "A",
      "size": "MED",
      "firstName": "",
      "lastName": "APELLIDO",
      "player": "7",
      "position": ""
    }
  ]
}
```

El archivo se guarda en:

```text
output.json
```

dentro de la carpeta raiz del CEP.

## Proceso 3: carga de resumen en el panel

Cuando `readExcel.js` termina correctamente, `main.js` llama:

```js
cargarJSON();
```

Esta funcion lee `output.json` y actualiza:

- `#rosterName`
- `#totalPieces`

Tambien escribe en consola:

```text
ROSTER - X piezas
```

## Proceso 4: ejecucion en Illustrator

El boton `Ejecutar Script Illustrator` valida primero que ya exista un roster cargado:

```js
if (document.getElementById("rosterName").textContent === "Sin cargar") {
    console.warn("Intentaste ejecutar el script sin cargar un archivo Excel.");
    return;
}
```

Luego se valida la lista de muestras del documento abierto contra `testing/muestras.json`.

Si existen muestras fuera de la lista, se registran en consola como advertencias, pero el flujo continua.

Finalmente se ejecuta:

```js
jsx/RMC-Optimizador.jsx
```

mediante:

```js
csInterface.evalScript(...)
```

Antes de ejecutar el JSX, `main.js` pasa la ruta de `output.json` por una variable global:

```js
$.global.RMC_OUTPUT_JSON_PATH = ".../output.json";
```

## Proceso 5: dialogo de configuracion

`jsx/components/dropdowns.jsx` muestra un dialogo con:

- `Style`: `A`, `W`, `Y`, `G`, `I`, `TPACK`
- `Size`: `XSM`, `SML`, `MED`, `LGE`, `XLG`, `2XL`, `3XL`, `4XL`, `S/M`, `LXL`, `2X3`, `ALL`
- Opciones avanzadas:
  - Orientacion texto: `Horizontal` o `Vertical`
  - `Horizontal Scale`

El script valida que el nombre del archivo abierto en Illustrator contenga:

- El estilo seleccionado.
- La talla seleccionada, excepto cuando la talla es `ALL`.

La validacion contempla aliases de talla. Ejemplos:

| Talla seleccionada | Aliases aceptados |
| --- | --- |
| `SML` | `SML`, `SM` |
| `MED` | `MED`, `MD` |
| `LGE` | `LGE`, `LG` |
| `XLG` | `XLG`, `XL` |
| `S/M` | `S/M`, `SM-MD`, `SM/MD`, `SML-MED`, `SML/MED` |
| `LXL` | `LXL`, `LG-XL`, `LG/XL`, `LGE-XLG`, `LGE/XLG` |
| `2X3` | `2X3`, `2X-3X`, `2X/3X`, `2XL-3XL`, `2XL/3XL` |

## Proceso 6: validacion de roster

`jsx/components/leerJson.jsx` compara el roster del Excel contra el nombre del archivo abierto en Illustrator.

La comparacion usa el numero inicial del nombre:

```text
77535-26 Waldwick Warriors Reorder
77535-26 T1600A SML.pdf
```

De ambos lados se extrae:

```text
77535-26
```

Si no coinciden, el proceso se detiene con `ROSTER_ERROR`.

## Proceso 7: filtrado de piezas

Despues de validar roster, `leerJson.jsx` filtra `players` por:

- Talla normalizada.
- Variante/style seleccionado.

Ejemplo:

```js
normalizarSizeRango(players[i].size) == normalizarSizeRango(targetSize)
players[i].variant == targetStyle
```

Si todas las piezas de esa combinacion ya tienen:

```json
"completed": true
```

el script pregunta si se desean volver a generar.

Cuando la combinacion contiene piezas completadas y pendientes, las piezas con
`completed: true` se omiten y solo las pendientes se envian al proceso de
generacion. Si todas estan completadas, el usuario puede confirmar una
reimpresion completa de la combinacion.

## Proceso 8: reemplazo de textos

`jsx/components/guardarPDFs.jsx` busca placeholders en los `textFrames` del documento:

| Placeholder | Dato usado |
| --- | --- |
| `27` | Numero del jugador/pieza (`player`) |
| `FIRST` | Primer nombre (`firstName`) |
| `LAST` | Apellido (`lastName`) |
| `NAME` | Nombre completo (`firstName + lastName`) |
| `ATT` o `ATT ` | Posicion (`position`) |

Antes de iterar, el script cachea referencias del documento para evitar recorrer Illustrator en cada pieza.

Por cada jugador/pieza:

1. Reemplaza placeholders.
2. Ajusta escala de nombre si aplica.
3. Guarda el PDF.
4. Restaura placeholders originales.

## Proceso 9: zonas seguras

Para ajustar textos largos, el documento puede incluir objetos con estos nombres:

| Nombre del objeto | Uso |
| --- | --- |
| `ZONASAFE` | Zona general de fallback. |
| `ZONASAFE_NAME` | Zona especifica para `NAME`. |
| `ZONASAFE_FIRST` | Zona especifica para `FIRST`. |
| `ZONASAFE_LAST` | Zona especifica para `LAST`. |

Si existe zona segura y el texto se sale del ancho o alto permitido, se ajusta `horizontalScale`.

Si no existe zona segura y hay texto que ajustar, se muestra una alerta.

## Proceso 10: guardado de PDFs

Los PDFs se guardan en la misma carpeta del documento original.

Nombre base:

```text
NOMBRE_ORIGINAL NUMERO.pdf
```

Si no hay numero, usa nombre:

```text
NOMBRE_ORIGINAL NOMBRE.pdf
```

Si no hay numero ni nombre:

```text
NOMBRE_ORIGINAL SIN_DATOS.pdf
```

Si el archivo ya existe, el script intenta variantes con nombre y despues agrega contador:

```text
NOMBRE_ORIGINAL 7.pdf
NOMBRE_ORIGINAL 7 APELLIDO.pdf
NOMBRE_ORIGINAL 7 APELLIDO (1).pdf
```

Al final, el script cierra el documento activo sin guardar cambios y reabre el archivo original.

## Proceso 11: marcado de progreso

Cuando Illustrator devuelve `SUCCESS`, `main.js` recibe:

```text
SUCCESS|TALLA|ESTILO|CANTIDAD|ARCHIVO
```

Luego abre `output.json` y marca como completados los jugadores/piezas que coinciden con:

- Talla normalizada.
- Variante/estilo.

Ejemplo:

```json
"completed": true
```

Finalmente escribe en consola:

```text
PROCESO COMPLETADO
- Talla [MED] | Estilo [A]
- Progreso del Roster: 4 de 20 piezas listas.
```

## Consola visual

La consola del panel vive en:

```html
<div id="log-container">
    <div class="log-header">
        Log de Consola
        <button id="btnClearLog" type="button">Limpiar</button>
    </div>
    <div id="terminal"></div>
</div>
```

`js/logger.js` intercepta:

- `console.log`
- `console.warn`
- `console.error`

Y los imprime con timestamp dentro de `#terminal`.

## Puntos sensibles

- El Excel debe respetar la posicion de filas y encabezados esperada por `readExcel.js`.
- El archivo abierto en Illustrator debe coincidir con el roster del Excel.
- El nombre del archivo abierto debe contener talla y estilo.
- La plantilla debe usar placeholders esperados: `27`, `FIRST`, `LAST`, `NAME`, `ATT`.
- Para nombres largos, conviene que la plantilla tenga zonas seguras nombradas correctamente.
- `output.json` es un archivo generado y cambia durante el proceso.
- Si se cambia la estructura del Excel, se debe actualizar `readExcel.js` y la documentacion especifica del extractor.
