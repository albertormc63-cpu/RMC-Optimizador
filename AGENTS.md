# AGENTS.md - RMC Optimizador

Guía interna para Codex, agentes y desarrolladores que trabajen en este repo.

## Propósito del repo

RMC Optimizador es una extensión CEP para Adobe Illustrator usada dentro del RMC Control System cuando un pedido necesita generar PDFs personalizados desde datos de roster, principalmente nombre y/o número. El flujo actual toma un Excel de roster, genera `output.json`, valida la relación entre el roster y el archivo abierto en Illustrator, filtra piezas por `Style` y `Size`, reemplaza placeholders en una plantilla y guarda PDFs personalizados.

ESTADO ACTUAL: Este repo no registra datos en SQLite, no tiene tablas propias de tracking y no expone seguimiento visible desde RMC Control Center.

ESTADO ACTUAL: No todos los pedidos que llegan en listas diarias requieren ejecutar RMC Optimizador. Algunos pedidos pueden trabajarse manualmente, por plantilla ya lista o por otro flujo. Por eso el tracking futuro no debe depender únicamente de las ejecuciones del optimizador.

## Relación con RMC Control System

RMC Optimizador forma parte del ecosistema RMC Control System junto con:

- RMCOp-Nike
- RMC MockupTool
- RMC Control Center

ESTADO ACTUAL: RMC Optimizador funciona como herramienta CEP local de producción en Illustrator. Su integración formal con SQLite y RMC Control Center está PENDIENTE DE IMPLEMENTAR.

PROPUESTA: Preparar el repo para que en una fase futura pueda reportar ejecuciones del optimizador cuando sí se use. La cobertura completa de pedidos debe venir de una capa de registro de lista diaria/roster, idealmente visible desde RMC Control Center, donde también queden los pedidos que no requieren RMC Optimizador.

## Archivos a revisar primero

Antes de modificar el repo, revisar:

| Archivo | Motivo |
| --- | --- |
| `docs/PROCESOS_RMC_OPTIMIZADOR.md` | Flujo operativo actual documentado. |
| `docs/READ_EXCEL_PROCESO_EXTRACCION.md` | Reglas actuales de lectura del Excel y generación de `output.json`. |
| `docs/manuales/Manual_RMC_Optimizador.md` | Manual técnico/operativo del estado actual. |
| `js/main.js` | Control del panel CEP, rutas, ejecución Node y ejecución JSX. |
| `js/readExcel.js` | Lectura del roster Excel y escritura de `output.json`. |
| `jsx/RMC-Optimizador.jsx` | Entrada principal del proceso en Illustrator. |
| `jsx/components/leerJson.jsx` | Validación de roster, lectura de JSON y filtrado por talla/style. |
| `jsx/components/dropdowns.jsx` | Diálogo de Style/Size y validaciones contra nombre de archivo. |
| `jsx/components/guardarPDFs.jsx` | Reemplazo de textos y guardado de PDFs. |
| `testing/muestras.json` | Catálogo local usado para validar muestras del documento. |

## Reglas para modificar el repo

- Mantener cambios pequeños, verificables y alineados al flujo CEP actual.
- No mezclar documentación, refactors y cambios productivos en la misma intervención si no es necesario.
- Documentar todo cambio operativo que afecte lectura de Excel, estructura de `output.json`, validación de archivos o generación de PDFs.
- Conservar compatibilidad con Adobe Illustrator, CEP y ExtendScript.
- Conservar compatibilidad con `.xls` y `.xlsx` mientras el flujo operativo dependa de ambos formatos.
- Proteger el flujo actual basado en `output.json`; no reemplazarlo por SQLite sin autorización explícita.
- Si algo no existe todavía, marcarlo como `TODO`, `PROPUESTA` o `PENDIENTE DE IMPLEMENTAR`.

## Qué NO hacer sin autorización

- No implementar SQLite todavía.
- No crear tablas reales.
- No agregar migraciones reales.
- No modificar una BD real o compartida.
- No agregar endpoints reales.
- No conectar el repo a RMC Control Center.
- No cambiar la estructura de `output.json` sin validar el impacto en `main.js` y JSX.
- No cambiar la lógica de guardado de PDFs sin probar en Illustrator.
- No forzar 27 Sports y Rapid al modelo de RMCOp-Nike.
- No asumir que todo pedido de lista diaria debe pasar por RMC Optimizador.
- No usar runs del optimizador como única fuente de verdad de pedidos recibidos.
- No introducir campos Nike como `style_family`, `linea` o `variante` si no aplican al flujo real de 27/Rapid.

## Datos de producción

- Tratar rosters, WOs, nombres, números y rutas locales como datos de producción.
- No subir ni duplicar archivos de clientes fuera del flujo autorizado.
- No guardar snapshots de rosters con datos sensibles en documentación salvo ejemplos mínimos y necesarios.
- Al documentar ejemplos, preferir nombres de campos, estructuras y métricas sobre datos personales completos.
- Si se agregan logs en el futuro, evitar imprimir rutas o datos personales innecesarios.

## Rutas locales, rosters y archivos de salida

ESTADO ACTUAL:

- `js/readExcel.js` permite seleccionar un Excel con un diálogo de macOS.
- `output.json` se genera en la raíz de la extensión.
- Los PDFs se guardan desde Illustrator en la carpeta del documento abierto.
- Las rutas internas del panel se calculan desde `csInterface.getSystemPath(SystemPath.EXTENSION)`.

Reglas:

- No hardcodear rutas de una máquina específica.
- Documentar cualquier ruta nueva y su propósito.
- Mantener los archivos generados separados de la lógica del repo siempre que sea posible.
- Validar que el Excel elegido corresponde al archivo abierto antes de procesar.

## Compatibilidad futura con RMC Control Center

PROPUESTA:

- Diseñar el tracking en dos capas: entrada/lista diaria y ejecución del optimizador.
- La capa de entrada debe registrar todo pedido recibido, aunque no requiera RMC Optimizador.
- La capa de ejecución debe registrar solo cuando el CEP se use para generar PDFs personalizados.
- Diseñar cualquier tracking futuro alrededor de WO, roster, fecha de embarque, cliente, talla, piezas, nombre, número, archivo generado, estado y si requiere o no optimizador.
- Mantener el modelo de RMC Optimizador independiente del modelo Nike cuando el flujo real no use línea, variante o style family.
- Preparar datos para consultas rápidas por WO, roster, fecha de embarque, cliente, método de proceso y archivo generado.
- Separar claramente servicios futuros de escritura SQLite de la lógica actual de Illustrator.

## Cómo documentar cambios

Cada cambio relevante debe dejar claro:

- Qué se cambió.
- Qué flujo afecta.
- Si modifica lectura de Excel, `output.json`, filtrado, validación o guardado.
- Si es `ESTADO ACTUAL`, `PROPUESTA`, `TODO` o `PENDIENTE DE IMPLEMENTAR`.
- Cómo se validó.
- Qué riesgos quedan.

## Criterio de seguridad

El flujo actual es productivo y depende de Illustrator. Ante duda, documentar primero y no tocar lógica productiva. Cualquier integración con SQLite o RMC Control Center debe pasar por una fase de propuesta, checklist, respaldo y pruebas con rosters reales de Rapid y 27 Sports.
