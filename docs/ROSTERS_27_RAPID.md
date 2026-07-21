# Rosters 27 Sports y Rapid

## Objetivo

Preparar una guía para analizar rosters/listas de 27 Sports y Rapid, detectar equivalencias de columnas y documentar diferencias contra Nike sin asumir que todos los archivos serán idénticos.

ESTADO ACTUAL: `js/readExcel.js` espera un layout específico: roster en `A1`, total de piezas en `C14`, encabezados en fila 16 y datos desde fila 17.

PROPUESTA: Un parser futuro debe permitir equivalencias de columnas, validaciones claras y detección controlada de cliente, WO y fecha de embarque.

PROPUESTA: El análisis del roster debe servir también para decidir si un pedido requiere RMC Optimizador. Si no lo requiere, debe quedar registrado como pedido recibido con otro método de proceso.

## Rosters de ejemplo revisados

| Archivo | Tipo / cliente inferido | Roster en `A1` | Fecha de embarque | Total `C14` | Styles | Observación |
| --- | --- | --- | --- | --- | --- | --- |
| `79553-26 LX Reorder Rams T1310 WO 174680.xls` | 27 Sports | `79553-26 LX Reorder Rams T1310 WO 174680` | `07/22/26` | `8` | `T1310Y` | Style empieza con `T`. |
| `79543-26 Camden Lions Softball WO 174683.xls` | Rapid | `79543-26 Camden Lions Softball WO 174683` | `07/15/26` | `19` | `R4054A` | Style empieza con `R`. |
| `79233-26 Nike Chaos Palumbo 11.xls` | Nike | `79233-26 Nike Chaos Palumbo 11 WO 173832 WO 173839` | `07/22/26` | `144` | `A1000H`, `Y1000H` | Ejemplo de comparación, no modelo base para 27/Rapid. |

## Layout observado en los ejemplos

| Dato | Ubicación observada |
| --- | --- |
| Nombre del roster | `A1` |
| Est. Ship Date | `C4` etiqueta, `D4` valor |
| Web Order # | `E4` etiqueta, `F4` valor |
| Ship Order # | `E5` etiqueta, `F5` valor |
| Total pieces | `A14` etiqueta, `C14` valor |
| Encabezados | Fila 16 |
| Datos | Fila 17 en adelante |

Encabezados observados:

- `Style`
- `Color`
- `Qty`
- `Size`
- `First Name`
- `Last Name`
- `Player#`
- `Position`
- `Other`

## Campos esperados

- WO
- Roster
- Fecha de Embarque
- Talla / Size
- Piezas
- Nombre
- Número
- Cliente / marca
- Archivo origen
- Requiere RMC Optimizador
- Método de proceso

## Equivalencias de columnas

| Campo normalizado | Posibles nombres en Excel/Roster | Requerido | Comentarios |
| ----------------- | -------------------------------- | --------- | ----------- |
| `wo` | WO, Work Order, Orden, WorkOrder | Sí para tracking futuro | Puede venir en `A1`, en nombre de archivo o como texto `WO 174680`. |
| `roster` | Roster, Roster Name, Lista, A1 | Sí | Actualmente se toma de `A1`. |
| `fecha_embarque` | Fecha de Embarque, Ship Date, Est. Ship Date, Fecha Embarque | Sí para RMC CC | En ejemplos aparece como `Est. Ship Date` en `C4/D4`. |
| `cliente` | Cliente, Marca, Customer, Brand | Sí para tracking futuro | Puede inferirse por regla controlada, no solo por style. |
| `style` | Style, Estilo, SKU | Sí para flujo actual | En 27 puede iniciar con `T`; en Rapid puede iniciar con `R`. |
| `talla` | Talla, Size | Sí | Requiere normalización de aliases. |
| `size` | Size, Talla | Sí | Puede conservarse valor original además de talla normalizada. |
| `piezas` | Piezas, Qty, Quantity, Total Pieces | Sí | En filas actuales se usa `Qty`; total del roster en `C14`. |
| `nombre` | Nombre, Name, Player Name, First Name, Last Name | No siempre | Algunos rosters pueden traer solo apellido o ir vacío. |
| `first_name` | First Name, Nombre | No siempre | Actualmente existe columna `First Name`. |
| `last_name` | Last Name, Apellido | No siempre | Actualmente existe columna `Last Name`. |
| `numero` | Número, Number, Player Number, Player# | No siempre | Actualmente se usa `Player#`. |
| `position` | Position, Posición | No siempre | Actualmente se usa para placeholder `ATT`. |
| `archivo_origen` | Archivo origen, Source File, Excel | Sí para tracking futuro | Debe guardarse como ruta o nombre auditable. |
| `requiere_optimizador` | Requiere Optimizador, Needs Optimizer, Personalizado | Sí para tracking futuro | Puede derivarse de presencia de número/nombre o decidirse manualmente. |
| `metodo_proceso` | Método, Process Method, Flujo | Sí para tracking futuro | Valores tentativos: optimizador, manual, plantilla directa, otro. |

## Ejemplos mínimos de equivalencia

| Campo normalizado | Posibles nombres |
| ----------------- | ---------------- |
| `wo` | WO, Work Order, Orden |
| `roster` | Roster, Roster Name, Lista |
| `fecha_embarque` | Fecha de Embarque, Ship Date |
| `talla` | Talla, Size |
| `piezas` | Piezas, Qty, Quantity |
| `nombre` | Nombre, Name, Player Name |
| `numero` | Número, Number, Player Number |

## Reglas sugeridas para parser futuro

PROPUESTA:

- No asumir que todos los rosters tienen exactamente las mismas columnas.
- Permitir equivalencias por encabezado.
- Validar columnas obligatorias con mensajes claros.
- Conservar valor original y valor normalizado cuando exista riesgo de pérdida.
- Permitir varias WOs en un roster.
- No depender de línea/variante/style family como Nike.
- Detectar cliente por fuente controlada, selección del usuario o reglas validadas.
- Usar el prefijo del `Style` (`T*` o `R*`) como pista, no como única fuente de verdad.
- Detectar o capturar si el pedido requiere generación personalizada con RMC Optimizador.
- Registrar pedidos sin nombre/número o sin necesidad del CEP como parte de la lista diaria, no como runs.

## Validaciones recomendadas

TODO:

- Validar que exista roster.
- Validar que exista total de piezas o que pueda calcularse desde `Qty`.
- Validar encabezados mínimos.
- Validar que las filas con `Style` tengan `Size` y `Qty`.
- Validar que el total de piezas calculado coincida con `C14` cuando aplique.
- Validar WO extraída desde `A1` o nombre de archivo.
- Validar fecha de embarque si se va a enviar a RMC Control Center.
- Validar criterio de `requiere_optimizador`.
- Validar que pedidos sin optimizador no desaparezcan del tracking.

## Nota importante

No asumir que todos los rosters tienen exactamente las mismas columnas. El parser futuro debe permitir equivalencias y validaciones. Si una equivalencia no existe, debe quedar marcada como `TODO` o reportarse como error controlado, no inventarse silenciosamente.
