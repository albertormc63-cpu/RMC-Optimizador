# PROPUESTA SQLite tracking - RMC Optimizador

## Advertencia

ESTADO ACTUAL: RMC Optimizador no registra datos en SQLite.

PROPUESTA: Este documento define una estructura tentativa para integrar tracking en una fase futura.

No aplicar migraciones, no crear tablas reales y no modificar la BD real todavía sin autorización explícita. Este documento solo deja lista la propuesta técnica.

## Corrección importante de alcance

RMC Optimizador no es el punto de entrada de todos los pedidos. Solo se ejecuta cuando el trabajo necesita generar PDFs personalizados desde datos como número, nombre, apellido o posición.

PROPUESTA: La integración futura debe separar:

- Registro de pedidos/listas recibidas: cubre todos los pedidos, usen o no usen el CEP.
- Registro de ejecución del optimizador: cubre únicamente los runs reales del CEP.

Si solo se registran runs del optimizador, los pedidos que no lo usan quedarían sin historial visible.

## Objetivo de la integración futura

Registrar la lista diaria/roster completo en una capa de intake y, adicionalmente, registrar ejecuciones, items procesados y archivos generados por RMC Optimizador cuando sí se use. Así RMC Control Center podrá consultar producción de 27 Sports y Rapid por WO, roster, fecha de embarque, cliente, talla, piezas, nombre, número, estado, método de proceso y ruta de salida.

## Diagrama textual

```text
Lista diaria / roster 27/Rapid
→ registro intake de pedidos
→ decisión: requiere RMC Optimizador sí/no
→ si requiere: RMC Optimizador → PDFs personalizados → registro de run/files
→ si no requiere: proceso manual/otro flujo → estado y evidencia externa
→ consulta desde RMC Control Center
```

## Tabla propuesta: `rmc_optimizador_intake`

PROPUESTA: Registrar cada pedido/lista recibida aunque no se ejecute RMC Optimizador. Esta tabla podría vivir en RMC Control Center o en una capa común del RMC Control System; el nombre es tentativo.

| Campo | Descripción |
| --- | --- |
| `id` | Identificador único del registro de entrada. |
| `created_at` | Fecha/hora de registro. |
| `cliente` | `27 Sports`, `Rapid` u otro valor futuro. |
| `wo` | Work Order detectada. |
| `roster` | Nombre o identificador del roster/lista. |
| `fecha_embarque` | Fecha de embarque. |
| `archivo_origen` | Excel/lista de origen. |
| `style` | Style original, si existe. |
| `talla` | Talla normalizada o principal. |
| `size` | Valor original del roster. |
| `piezas` | Cantidad de piezas. |
| `nombre` | Nombre/apellido/nombre completo, si aplica. |
| `numero` | Número, si aplica. |
| `requiere_optimizador` | `1/0` o booleano equivalente. |
| `motivo_requiere_optimizador` | Por ejemplo: trae número/nombre que debe generar PDF. |
| `metodo_proceso` | `optimizador`, `manual`, `plantilla_directa`, `otro`. |
| `estado_general` | Estado del pedido independientemente del CEP. |
| `observaciones` | Notas adicionales. |

TODO: Definir si esta tabla pertenece a este repo o a RMC Control Center. La recomendación es que la fuente de verdad de pedidos recibidos no dependa únicamente de este CEP.

## Tabla propuesta: `rmc_optimizador_runs`

PROPUESTA: Registrar cada ejecución real del optimizador. No debe usarse como única lista de pedidos recibidos.

| Campo | Descripción |
| --- | --- |
| `id` | Identificador único del run. |
| `created_at` | Fecha/hora de creación del registro. |
| `started_at` | Fecha/hora de inicio. |
| `finished_at` | Fecha/hora de fin. |
| `tiempo` | Duración total del proceso. |
| `herramienta` | Nombre de la herramienta, por ejemplo `RMC Optimizador`. |
| `cliente` | `27 Sports`, `Rapid` u otro valor futuro. |
| `fecha_embarque` | Fecha de embarque asociada al roster/lista. |
| `archivo_origen` | Excel de origen. |
| `output_root` | Carpeta principal de salida. |
| `pedidos` | Cantidad de pedidos/items procesados. |
| `piezas` | Cantidad total de piezas procesadas. |
| `ok` | Cantidad de items exitosos. |
| `errores` | Cantidad de errores. |
| `warnings` | Cantidad de advertencias. |
| `observaciones` | Notas adicionales. |
| `intake_batch_id` | Referencia opcional a la lista/intake origen, si existe. |

## Tabla propuesta: `rmc_optimizador_items`

PROPUESTA: Registrar cada pedido/item procesado por el optimizador. Si el pedido no usó el CEP, debe quedar en la capa de intake con `requiere_optimizador = 0` o método equivalente.

| Campo | Descripción |
| --- | --- |
| `id` | Identificador único del item. |
| `run_id` | Referencia al run. |
| `created_at` | Fecha/hora de creación del registro. |
| `cliente` | `27 Sports`, `Rapid` u otro valor futuro. |
| `wo` | Work Order. |
| `roster` | Nombre o identificador del roster. |
| `fecha_embarque` | Fecha de embarque asociada. |
| `talla` | Talla normalizada o valor principal. |
| `size` | Valor original de `Size`, si se conserva separado. |
| `piezas` | Cantidad de piezas del item. |
| `nombre` | Nombre, apellido o nombre completo. |
| `numero` | Número del jugador/persona. |
| `archivo_origen` | Excel de origen. |
| `archivo_generado` | Nombre del archivo generado. |
| `output_path` | Ruta completa o relativa del archivo generado. |
| `estado` | Estado operativo del item. |
| `error_message` | Mensaje de error controlado. |
| `observaciones` | Notas adicionales. |
| `intake_id` | Referencia opcional al registro de entrada/lista diaria. |

## Tabla propuesta: `rmc_optimizador_files`

PROPUESTA OPCIONAL: Registrar archivos generados o relacionados.

| Campo | Descripción |
| --- | --- |
| `id` | Identificador único del archivo. |
| `run_id` | Referencia al run. |
| `item_id` | Referencia al item, si aplica. |
| `tipo_archivo` | Tipo de archivo: origen, PDF generado, evidencia u otro. |
| `path` | Ruta del archivo. |
| `exists` | Indica si el archivo existía al último chequeo. |
| `created_at` | Fecha/hora de creación del registro. |
| `last_seen_at` | Última vez que se confirmó el archivo. |
| `observaciones` | Notas adicionales. |

## Relaciones propuestas

```text
rmc_optimizador_intake.id → rmc_optimizador_items.intake_id
rmc_optimizador_runs.id → rmc_optimizador_items.run_id
rmc_optimizador_items.id → rmc_optimizador_files.item_id
rmc_optimizador_runs.id → rmc_optimizador_files.run_id
```

## Estados sugeridos

TODO: Definir catálogo final antes de implementar.

Valores tentativos:

- `pendiente`
- `procesado`
- `error`
- `omitido`
- `reimpreso`
- `no_requiere_optimizador`
- `procesado_manual`
- `procesado_otro_flujo`

## Índices sugeridos

PROPUESTA:

- `rmc_optimizador_items.wo`
- `rmc_optimizador_items.roster`
- `rmc_optimizador_items.fecha_embarque`
- `rmc_optimizador_items.cliente`
- `rmc_optimizador_items.estado`
- `rmc_optimizador_items.output_path`
- `rmc_optimizador_runs.created_at`
- `rmc_optimizador_runs.fecha_embarque`
- `rmc_optimizador_intake.wo`
- `rmc_optimizador_intake.fecha_embarque`
- `rmc_optimizador_intake.requiere_optimizador`
- `rmc_optimizador_intake.metodo_proceso`

## Consideraciones de implementación

PENDIENTE DE IMPLEMENTAR:

- Definir ruta compartida de SQLite.
- Confirmar si el repo tendrá servicio propio de escritura o si escribirá por una capa común del RMC Control System.
- Definir quién registra pedidos que no usan RMC Optimizador.
- Definir cómo marcar `requiere_optimizador`.
- Definir estados para pedidos trabajados manualmente o por otros flujos.
- Definir si el registro ocurre desde Node, desde el panel CEP o al cierre del proceso JSX.
- Evitar que un error de BD bloquee la generación de PDFs sin una estrategia clara.
- Diseñar modo offline o cola local si la BD no está disponible.
- Probar con rosters reales de Rapid y 27 Sports.

## Criterio de autorización

No implementar esta propuesta hasta que se aprueben:

- Esquema final.
- Ruta de BD.
- Sistema de migraciones.
- Plan de respaldo.
- Pruebas con rosters de ejemplo.
- Vista o consumo esperado desde RMC Control Center.
