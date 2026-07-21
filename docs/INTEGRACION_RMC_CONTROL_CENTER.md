# Integración futura con RMC Control Center

## Estado actual

ESTADO ACTUAL: RMC Optimizador no tiene seguimiento visible desde RMC Control Center. No se detectaron endpoints, servidor local, servicio de API ni integración SQLite en este repo.

PROPUESTA: Cuando se autorice la integración, RMC Control Center debería consultar dos cosas separadas: pedidos/listas recibidas y ejecuciones reales de RMC Optimizador. Esto evita que los pedidos que no necesitan el CEP queden invisibles.

## Datos que debería consultar RMC Control Center

- Fecha de ejecución.
- Cliente: `27 Sports` o `Rapid`.
- WO.
- Roster.
- Fecha de Embarque.
- Talla / Size.
- Piezas.
- Nombre.
- Número.
- Estado.
- Archivo origen.
- Archivo generado.
- Ruta de salida.
- Errores.
- Advertencias.
- Observaciones.
- Tiempo de proceso.
- Requiere RMC Optimizador: sí/no.
- Método de proceso.
- Motivo de no uso del optimizador, si aplica.

## Filtros útiles

- WO.
- Roster.
- Fecha de Embarque.
- Cliente.
- Estado.
- Talla / Size.
- Nombre.
- Número.
- Archivo origen.
- Archivo generado.
- Requiere RMC Optimizador.
- Método de proceso.

## Punto crítico de diseño

RMC Control Center no debe asumir que "sin run de RMC Optimizador" significa "sin trabajo" o "pedido perdido".

PROPUESTA:

- Primero registrar la lista diaria/roster como intake de producción.
- Después marcar si cada pedido requiere RMC Optimizador.
- Si lo requiere, ligar el pedido al run correspondiente.
- Si no lo requiere, permitir estado y evidencia por flujo manual, plantilla directa u otro proceso.

Estados sugeridos para pedidos sin run:

- `no_requiere_optimizador`
- `procesado_manual`
- `procesado_por_otro_flujo`
- `pendiente_revision`

## Búsquedas operativas

### Buscar por WO

La búsqueda por WO debe encontrar runs/items relacionados aunque la WO venga en el nombre del archivo o roster. Ejemplo de fuente actual: `79553-26 LX Reorder Rams T1310 WO 174680`.

TODO: Definir parser oficial para extraer una o varias WOs desde el nombre del roster.

### Buscar por Roster

Debe permitir buscar por el identificador completo del roster o por el número inicial que actualmente se usa para validar contra Illustrator. La búsqueda debe mostrar tanto pedidos registrados en intake como runs del optimizador asociados, si existen.

### Buscar por Fecha de Embarque

Debe permitir agrupar listas diarias, pedidos sin optimizador y runs por fecha de embarque.

En los rosters de ejemplo, la fecha aparece como `Est. Ship Date` en la fila 4, columna C/D.

### Filtrar por cliente

Debe distinguir `27 Sports` y `Rapid`.

PROPUESTA: Detectar cliente por fuente controlada, selección manual o regla validada. El prefijo de `Style` puede ayudar (`T*` para 27 Sports, `R*` para Rapid), pero no debe ser la única verdad sin validación.

### Ver archivos generados

Debe mostrar nombre y ruta del PDF generado o archivo relacionado. Si el archivo no existe, debe marcarse como advertencia o estado especial.

### Ver errores o pendientes

Debe haber filtros de:

- Items con error.
- Items pendientes.
- Items que no requieren optimizador.
- Items procesados manualmente o por otro flujo.
- Runs con warnings.
- Runs incompletos.

## Vista de lista diaria / intake

Columnas sugeridas:

| Columna | Descripción |
| --- | --- |
| Fecha de embarque | Fecha asociada a la lista. |
| Cliente | 27 Sports, Rapid u otro. |
| WO | Work Order. |
| Roster | Nombre/identificador del roster. |
| Style | Style original, si existe. |
| Talla / Size | Talla o size del item. |
| Piezas | Cantidad de piezas. |
| Nombre | Nombre/apellido/nombre completo, si aplica. |
| Número | Número, si aplica. |
| Requiere optimizador | Sí/no. |
| Método de proceso | Optimizador, manual, plantilla directa u otro. |
| Estado general | Estado del pedido sin depender del CEP. |

## Vista de runs

Columnas sugeridas:

| Columna | Descripción |
| --- | --- |
| Fecha de ejecución | Inicio o creación del run. |
| Cliente | 27 Sports, Rapid u otro. |
| Fecha de embarque | Fecha asociada a la lista/roster. |
| Pedidos | Cantidad de items procesados. |
| Piezas | Suma de piezas. |
| OK | Items exitosos. |
| Errores | Items con error. |
| Tiempo | Duración del proceso. |
| Archivo origen | Excel usado como fuente. |

Nota: Esta vista solo muestra ejecuciones reales del CEP. No debe ser la única vista de producción.

## Vista de detalle

Columnas sugeridas:

| Columna | Descripción |
| --- | --- |
| WO | Work Order. |
| Roster | Nombre/identificador del roster. |
| Talla / Size | Talla normalizada o valor original. |
| Piezas | Cantidad de piezas del item. |
| Nombre | Nombre/apellido/nombre completo. |
| Número | Número de jugador/persona. |
| Estado | Estado operativo. |
| Archivo generado | PDF u otro archivo emitido. |
| Observaciones | Notas y contexto. |
| Método de proceso | Optimizador/manual/otro flujo si viene desde intake. |

## Vista de búsqueda rápida

Campos de búsqueda:

- WO.
- Roster.
- Nombre.
- Número.
- Fecha de Embarque.
- Cliente.

PROPUESTA: La búsqueda rápida debe devolver pedidos de intake, runs e items cuando sea útil. Por ejemplo, buscar un WO debe mostrar el pedido aunque no tenga run de RMC Optimizador.

## Diferencia contra Nike

A diferencia de Nike, esta vista no debe depender de variante/style family. Para 27/Rapid, el centro operativo debe ser WO, roster, fecha de embarque, archivo y estado.

No diseñar la UI futura como si todos los pedidos tuvieran:

- Línea.
- Variante.
- Style family.
- Plantilla fija por talla/variante.

## Endpoints o acceso a datos

PENDIENTE DE IMPLEMENTAR: Este repo no debe agregar endpoints reales todavía.

Opciones futuras:

- RMC Control Center lee SQLite directamente desde su backend.
- RMC Optimizador escribe SQLite y RMC Control Center solo consulta.
- Una capa común del RMC Control System recibe eventos/runs y normaliza datos.
- RMC Control Center registra primero la lista diaria y RMC Optimizador solo complementa con evidencia cuando se ejecuta.

TODO: Definir arquitectura final antes de tocar código productivo.
