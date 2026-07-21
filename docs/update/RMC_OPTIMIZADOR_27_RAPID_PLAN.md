# RMC Optimizador - Plan Base Para Integrar 27 Sports Y Rapid En RMC Control Center

Ultima actualizacion: 2026-07-21.

## Proposito

Este documento aterriza la idea inicial para integrar pedidos de 27 Sports y Rapid al ecosistema RMC Control System sin copiar el modelo operativo de RMCOp-Nike.

RMC Optimizador no debe registrar solamente lo que el CEP procesa. Para 27/Rapid, la fuente primaria debe ser el pedido recibido desde lista diaria y desde la carpeta de arte, porque muchos pedidos se trabajan manualmente, otros solo requieren maqueta, otros requieren plantilla interna, y solo algunos pasan por el panel CEP de RMC Optimizador.

## Principio Central

RMC Control Center debe poder responder:

- Que pedidos llegaron.
- Que lineas/styles trae cada pedido.
- Donde esta el roster detallado.
- Donde esta la maqueta PDF.
- Si ya existe plantilla interna.
- Si requiere RMC Optimizador.
- Si no requiere RMC Optimizador.
- Si ya tiene mockup.
- Si ya llego a TO PRINT.
- Si ya fue impreso o esta detenido.

No debe depender de la pregunta: "el CEP ya proceso este pedido?"

## Terminos Operativos

### Lista diaria

Excel recibido por dia, por ejemplo:

```text
27 SPORTS 24 JULIO.xlsx
```

Sirve para saber que pedidos llegaron y que lineas generales hay que trabajar.

Columnas observadas:

```text
Tela
WO#
Estilo
Art
Roster
Pcs
DivReq
Emb
Codigo operativo como CT, CP o R
```

Un mismo roster puede aparecer repetido en la lista diaria. Eso no significa duplicado necesariamente. Puede representar el mismo pedido dividido por Style/categoria: adulto, nino, mujer, nina, etc.

### Pedido

Unidad logica principal de trabajo.

Ejemplo:

```text
Roster: 79809-26
Nombre: Hornets Baseball
WO lista: 175666
Cliente: 27 Sports
```

### Linea del pedido

Cada Style dentro del mismo pedido.

Ejemplos:

```text
T1625Y
T1625A
T1625W
T1625G
```

Reglas iniciales observadas:

- Style que empieza con `T`: pista fuerte de 27 Sports.
- Style que termina en `Y`: Youth / nino.
- La letra final puede representar categoria o variante operativa.
- No asumir todavia que todos los clientes usan exactamente la misma codificacion.

### Roster detallado

Excel dentro de la carpeta del pedido.

Ejemplo:

```text
/Volumes/Fullsize/New Art/79809-26 Hornets Baseball T1625/79809-26 Fielders Choice Reorders Gray T1625 WO 175666.xls
```

Este archivo contiene el detalle real del pedido: styles, colores, cantidades por talla, nombres, numeros, posiciones y otros datos de produccion.

Ejemplo observado:

```text
A1: 79809-26 Fielders Choice Reorders Gray T1625 WO 175666
TOTAL PIECES: 11
PO#: 9U COOPER
Web Order #: 35536
Ship Order #: 5553639
Style: T1625Y
Color: GRY GREY
Qty/Size:
  6 SML
  4 MED
  1 XLG
```

### Maqueta

PDF recibido o preparado como referencia visual del pedido.

Ejemplo:

```text
/Volumes/Fullsize/New Art/79809-26 Hornets Baseball T1625/79809-26 Hornets Baseball T1625.pdf
```

La maqueta no es la plantilla interna de produccion. La maqueta sirve para que un futuro MockupTool de 27/Rapid escriba datos visibles arriba del PDF, similar a como RMC MockupTool trabaja con Nike.

### Plantilla

Archivo interno hecho por RMC para produccion, optimizacion o salida desde Illustrator.

No debe confundirse con la maqueta.

## Estructura De Datos Propuesta

La SQLite compartida sigue siendo:

```text
/Users/rmlsub1/Documents/RMC - CEP/RMC_BD/RMC_CEP.sqlite
```

Cada herramienta debe tener tablas propias. No escribir datos 27/Rapid dentro de `rmcop_nike_*`.

### Tabla: rmc_optimizador_orders

Un registro por pedido/roster.

Campos propuestos:

```text
id
cliente
roster
wo_lista
nombre_pedido
source_list_excel
new_art_folder
estado
created_at
updated_at
raw_json
```

Clave logica:

```text
cliente + roster + wo_lista
```

Si falta `wo_lista`, usar:

```text
cliente + roster + nombre_pedido
```

### Tabla: rmc_optimizador_order_lines

Una linea por Style del pedido.

Campos propuestos:

```text
id
order_id
fila_excel
tela
wo_lista
style
style_base
categoria
pcs_lista
div_req
emb
codigo_operativo
line_key
estado
raw_json
```

Clave logica:

```text
cliente + roster + wo_lista + style
```

No considerar duplicado un roster repetido si cambia el Style.

### Tabla: rmc_optimizador_roster_pieces

Detalle leido desde el roster real del pedido.

Campos propuestos:

```text
id
order_id
line_id
fila_roster
style
color
qty
size
first_name
last_name
player_number
position
other
piece_key
estado
raw_json
```

Clave logica:

```text
cliente + roster + wo_lista + style + color + size + first_name + last_name + player_number
```

Cuando no hay nombre ni numero, la clave debe seguir usando Style, Color, Size y Qty.

### Tabla: rmc_optimizador_assets

Archivos relacionados al pedido.

Campos propuestos:

```text
id
order_id
line_id
asset_type
path
exists
detected_at
notes
```

Tipos iniciales:

```text
SOURCE_LIST_XLSX
NEW_ART_FOLDER
ROSTER_XLS
MAQUETA_PDF
PLANTILLA_AI
PLANTILLA_PDF
MOCKUP_OUTPUT
TO_PRINT_FOLDER
TO_PRINT_FILE
```

### Tabla: rmc_optimizador_runs

Ejecuciones reales del panel CEP.

No representa todos los pedidos, solo los procesos donde RMC Optimizador fue usado.

Campos propuestos:

```text
id
order_id
line_id
started_at
finished_at
tiempo
herramienta
roster_xls_path
output_json_path
input_template_path
output_root
piezas
ok
errores
observaciones
```

### Tabla: rmc_optimizador_run_items

Resultados generados por una ejecucion del CEP.

Campos propuestos:

```text
id
run_id
order_id
line_id
piece_id
style
color
size
first_name
last_name
player_number
archivo
path
estado
error
tiempo
```

## Estados Propuestos

Estados de pedido:

```text
RECIBIDO
ARTE_ENCONTRADO
ROSTER_ENCONTRADO
MAQUETA_ENCONTRADA
PLANTILLA_LISTA
REQUIERE_OPTIMIZADOR
NO_REQUIERE_OPTIMIZADOR
OPTIMIZADOR_EN_PROCESO
OPTIMIZADO
MOCKUP_PENDIENTE
MOCKUP_LISTO
EN_TO_PRINT
IMPRESO
DETENIDO
ERROR
```

Regla importante:

Algunos estados deben ser manuales porque hay pedidos que no se pueden optimizar tal cual. El sistema debe permitir decision humana.

## Flujo Recomendado Por Fases

### Fase 1 - Solo documentar y validar lectura

- Leer lista diaria.
- Detectar pedidos y lineas.
- Mostrar preview.
- No escribir SQLite todavia.
- Validar que roster repetido con distinto Style no se marque como duplicado.
- Detectar carpetas en `New Art` por roster.
- Detectar dentro de la carpeta el roster `.xls/.xlsx` y la maqueta `.pdf`.

### Fase 2 - Importar pedidos a SQLite

- Crear tablas propias `rmc_optimizador_*`.
- Importar pedidos y lineas desde lista diaria.
- Guardar ruta del Excel fuente.
- Guardar fila de origen.
- Guardar `raw_json` para auditoria.
- Deduplicar por claves logicas.

### Fase 3 - Leer roster detallado por carpeta

- Seleccionar o detectar roster del pedido.
- Extraer header y piezas.
- Guardar piezas en `rmc_optimizador_roster_pieces`.
- Mantener compatibilidad con `.xls` y `.xlsx`.
- No romper el `output.json` actual.

### Fase 4 - Integrar con el panel CEP

- Permitir cargar un pedido desde BD.
- Permitir marcar si requiere o no requiere optimizador.
- Si requiere optimizador, generar o usar `output.json`.
- Al terminar, registrar `run` y `run_items`.

### Fase 5 - Preparar MockupTool 27/Rapid

- Usar la maqueta PDF como asset de entrada.
- Escribir datos visibles sobre la maqueta.
- Registrar salida como `MOCKUP_OUTPUT`.
- Enlazar resultado al `order_id` y `line_id`.

### Fase 6 - Vista en RMC Control Center

Mostrar por pedido:

- Cliente.
- Roster.
- WO.
- Nombre del pedido.
- Styles.
- Piezas lista diaria.
- Piezas roster.
- Roster detectado.
- Maqueta detectada.
- Plantilla interna detectada.
- Estado manual/automatico.
- Mockup.
- TO PRINT.
- Historial de ejecuciones.

## Reglas Que No Deben Romperse

- No reemplazar `output.json` en la primera fase.
- No asumir que todo pedido necesita RMC Optimizador.
- No asumir que todo pedido que no tiene run esta pendiente.
- No mezclar tablas Nike con tablas de RMC Optimizador.
- No tratar roster repetido como duplicado si cambia Style.
- No tratar maqueta como plantilla.
- No escanear profundamente `TO PRINT` en cada carga; usar indice o escaneo controlado.
- No hardcodear rutas personales dentro del codigo productivo sin configuracion.

## Ejemplo 79809-26

Lista diaria:

```text
Cliente: 27 Sports
Tela: MP8-FE782MF-060-WH
WO#: 175666
Estilo: T1625Y
Roster: 79809-26
Pcs: 1
DivReq: 2026-07-29
Emb: 2026-07-24
Codigo: CT
```

Carpeta:

```text
/Volumes/Fullsize/New Art/79809-26 Hornets Baseball T1625
```

Roster:

```text
79809-26 Fielders Choice Reorders Gray T1625 WO 175666.xls
```

Maqueta:

```text
79809-26 Hornets Baseball T1625.pdf
```

Interpretacion:

```text
Pedido recibido.
Arte localizado en New Art.
Roster detallado localizado.
Maqueta localizada.
Pendiente decidir si requiere plantilla interna, optimizador o solo flujo manual/mockup.
```

## Prompt Corto Para Continuar En RMC Optimizador

```text
Lee este documento y ayudame a convertirlo en una especificacion tecnica para RMC Optimizador.

No copies el modelo de RMCOp-Nike.
Para 27/Rapid, la lista diaria registra pedidos recibidos; el roster dentro de cada carpeta registra piezas reales; la maqueta PDF no es plantilla, es input futuro para MockupTool.

Primero propon cambios documentales y contratos de datos. No implementes SQLite hasta que se autorice.
```
