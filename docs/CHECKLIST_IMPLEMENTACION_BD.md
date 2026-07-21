# Checklist de implementación BD - RMC Optimizador

## Advertencia

ESTADO ACTUAL: RMC Optimizador no registra datos en SQLite.

PENDIENTE DE IMPLEMENTAR: Esta checklist solo debe usarse cuando exista autorización explícita para implementar tracking real.

## Checklist previa

- [ ] Confirmar alcance aprobado para SQLite.
- [ ] Respaldar BD actual.
- [ ] Definir ruta compartida de SQLite.
- [ ] Confirmar qué repo es dueño de las migraciones.
- [ ] Confirmar si RMC Optimizador escribe directo a SQLite o mediante servicio común.
- [ ] Definir estados oficiales de run/item.
- [ ] Definir detección oficial de cliente: 27 Sports, Rapid u otros.
- [ ] Definir parser de WO.
- [ ] Definir parser de Fecha de Embarque.
- [ ] Definir criterio de `requiere_optimizador`.
- [ ] Definir método para registrar pedidos que no usan RMC Optimizador.
- [ ] Definir fuente de verdad para lista diaria/intake.

## Checklist de esquema

- [ ] Crear migración para `rmc_optimizador_runs`.
- [ ] Crear migración para `rmc_optimizador_items`.
- [ ] Crear migración para `rmc_optimizador_files` si aplica.
- [ ] Crear o coordinar tabla de intake/lista diaria si aplica.
- [ ] Definir índices por WO.
- [ ] Definir índices por roster.
- [ ] Definir índices por fecha de embarque.
- [ ] Definir índices por cliente.
- [ ] Definir índices por estado.
- [ ] Validar relaciones `run_id` e `item_id`.

## Checklist de escritura

- [ ] Agregar servicio de escritura.
- [ ] Agregar logs de ejecución.
- [ ] Registrar inicio de run.
- [ ] Registrar fin de run.
- [ ] Registrar errores controlados.
- [ ] Registrar warnings.
- [ ] Registrar items procesados.
- [ ] Registrar archivos generados.
- [ ] Registrar pedidos recibidos aunque no tengan run.
- [ ] Registrar `requiere_optimizador`.
- [ ] Registrar `metodo_proceso`.
- [ ] Validar insert de runs.
- [ ] Validar insert de items.
- [ ] Validar insert de files si aplica.
- [ ] Validar pedidos sin run del optimizador.
- [ ] Confirmar que un fallo de BD no destruya el flujo productivo.

## Checklist de RMC Control Center

- [ ] Validar lectura desde RMC Control Center.
- [ ] Agregar endpoint en servidor local si aplica.
- [ ] Agregar pantalla en RMC Control Center.
- [ ] Agregar vista de runs.
- [ ] Agregar vista de detalle por item.
- [ ] Agregar búsqueda rápida.
- [ ] Agregar filtros por WO.
- [ ] Agregar filtros por roster.
- [ ] Agregar filtros por Fecha de Embarque.
- [ ] Agregar filtros por cliente.
- [ ] Agregar filtros por estado.
- [ ] Agregar filtros por requiere/no requiere optimizador.
- [ ] Agregar filtros por método de proceso.
- [ ] Agregar acceso a archivo generado si aplica.

## Checklist de pruebas

- [ ] Probar con roster de ejemplo de Rapid.
- [ ] Probar con roster de ejemplo de 27 Sports.
- [ ] Probar con datos incompletos.
- [ ] Probar con archivo inexistente.
- [ ] Probar con Excel sin encabezados esperados.
- [ ] Probar con varias WOs en el nombre del roster.
- [ ] Probar con fecha de embarque faltante.
- [ ] Probar con archivo generado ya existente.
- [ ] Probar reimpresión.
- [ ] Probar pedido que no requiere RMC Optimizador.
- [ ] Probar pedido trabajado manualmente o por otro flujo.
- [ ] Probar fallo de SQLite.
- [ ] Probar consulta desde RMC Control Center.

## Checklist de documentación

- [ ] Documentar cambios.
- [ ] Actualizar `AGENTS.md`.
- [ ] Actualizar `docs/METRICAS_Y_DATOS_CALIENTES.md`.
- [ ] Actualizar `docs/PROPUESTA_SQLITE_TRACKING.md` con decisiones reales.
- [ ] Actualizar `docs/INTEGRACION_RMC_CONTROL_CENTER.md`.
- [ ] Documentar migraciones aplicadas.
- [ ] Documentar ruta de BD.
- [ ] Documentar rollback o restauración.

## Criterio de salida

No considerar terminada la fase BD hasta que:

- La BD esté respaldada.
- Las migraciones estén revisadas.
- Los inserts de runs/items estén validados.
- RMC Control Center pueda leer datos reales o de prueba aprobados.
- Se haya probado con rosters de Rapid y 27 Sports.
- El flujo actual de Illustrator siga funcionando.
