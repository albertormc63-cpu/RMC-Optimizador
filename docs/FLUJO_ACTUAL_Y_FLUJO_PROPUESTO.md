# Flujo actual y flujo propuesto

## Flujo actual

Documentado según el código y la documentación existente del repo.

Nota operativa: RMC Optimizador no representa todos los pedidos de una lista diaria. Se usa cuando el pedido necesita generar PDFs personalizados desde datos del roster, especialmente número, nombre, apellido o posición.

### Entrada

ESTADO ACTUAL:

- El usuario abre un documento PDF/AI en Adobe Illustrator.
- El usuario abre el panel CEP `RMC Optimizador`.
- El usuario selecciona un archivo Excel `.xls` o `.xlsx` desde un selector de macOS.
- `js/readExcel.js` lee la primera hoja del workbook.

El layout actual esperado del Excel es:

| Dato | Ubicación actual |
| --- | --- |
| Roster | `A1` |
| Total de piezas | `C14` |
| Encabezados | Fila 16 |
| Datos | Fila 17 en adelante |

Encabezados usados actualmente:

- `Style`
- `First Name`
- `Last Name`
- `Player#`
- `Size`
- `Position`

### Proceso

ESTADO ACTUAL:

1. `js/main.js` ejecuta `js/readExcel.js` con Node.
2. `js/readExcel.js` borra el `output.json` anterior si existe.
3. `js/readExcel.js` convierte el Excel en una estructura JSON local.
4. `js/main.js` carga `output.json` y muestra roster/total de piezas en el panel.
5. El usuario ejecuta el script de Illustrator.
6. `js/main.js` valida muestras contra `testing/muestras.json`.
7. `jsx/RMC-Optimizador.jsx` muestra diálogo de `Style`, `Size` y opciones avanzadas.
8. `jsx/components/leerJson.jsx` valida que el número inicial del roster coincida con el archivo abierto.
9. `leerJson.jsx` filtra por talla normalizada y style/variant seleccionado.
10. `jsx/components/guardarPDFs.jsx` reemplaza placeholders y guarda PDFs.
11. `js/main.js` marca piezas como `completed` en `output.json` para esa combinación.

### Salida

ESTADO ACTUAL:

- `output.json` en la raíz de la extensión.
- PDFs personalizados guardados desde Illustrator en la carpeta del documento abierto.
- Mensajes en la consola visual del panel.
- Bandera `completed` dentro de `output.json`.

### Archivos que toca

ESTADO ACTUAL:

| Archivo | Uso |
| --- | --- |
| `output.json` | Se crea, borra y actualiza durante el flujo. |
| Excel seleccionado | Se lee como fuente; no debe modificarse. |
| Documento abierto en Illustrator | Se usa como plantilla de trabajo. |
| PDFs de salida | Se generan en la carpeta del documento abierto. |
| `testing/muestras.json` | Se lee para validación de muestras. |

### Rutas usadas

ESTADO ACTUAL:

- `PANEL_ROOT` se obtiene desde `csInterface.getSystemPath(SystemPath.EXTENSION)`.
- `READ_EXCEL_PATH` apunta a `js/readExcel.js`.
- `OUTPUT_JSON_PATH` apunta a `output.json` en la raíz del CEP.
- `OPTIMIZADOR_PATH` apunta a `jsx/RMC-Optimizador.jsx`.
- Los PDFs se guardan en `doc.path`, es decir, la carpeta del documento activo en Illustrator.

### Limitaciones actuales

- Depende de Adobe Illustrator y CEP.
- Depende de macOS para el selector `osascript`.
- Depende de Node y del paquete `xlsx`.
- Espera encabezados exactos en fila 16.
- No valida explícitamente todos los encabezados faltantes antes de mapear.
- El seguimiento histórico vive solo en `output.json` y consola visual.
- No hay tracking SQLite.
- No hay consulta desde RMC Control Center.
- No hay endpoints reales.
- La detección formal de cliente 27/Rapid todavía no existe.
- No existe registro para pedidos de la lista diaria que no requieren RMC Optimizador.

## Flujo propuesto

PROPUESTA:

```text
Lista diaria / roster
→ lectura de datos
→ normalización
→ registro de intake para todos los pedidos
→ decisión: requiere RMC Optimizador sí/no
→ si sí: procesamiento / optimización / generación de PDFs
→ si no: proceso manual, plantilla directa u otro flujo
→ registro de estado y evidencia
→ consulta desde RMC Control Center
```

La evolución debe preservar el flujo productivo actual y agregar tracking por capas:

1. Normalizar campos del roster.
2. Identificar cliente, WO, roster y fecha de embarque.
3. Registrar la lista diaria completa, aunque no se use el CEP.
4. Marcar si cada pedido requiere RMC Optimizador.
5. Procesar piezas con el CEP solo cuando aplique.
6. Registrar run e items del optimizador cuando se autorice SQLite.
7. Registrar estado/evidencia de pedidos que no usaron el CEP.
8. Exponer consulta desde RMC Control Center.

## Tabla de evolución

| Etapa | Estado actual | Propuesta futura | Riesgo |
| ----- | ------------- | ---------------- | ------ |
| Selección de roster | Selector macOS en `js/readExcel.js`. | Mantener selector y agregar captura de metadatos. | Bajo si no se cambia el flujo actual. |
| Lectura de datos | Lee primera hoja, `A1`, `C14`, encabezados fila 16. | Parser con equivalencias y validaciones. | Medio: puede romper rosters existentes si se endurece demasiado. |
| Normalización | Normaliza talla en panel/JSX; calcula `variant` desde `Style`. | Normalizar WO, roster, cliente, fecha de embarque, talla y piezas. | Medio: no todos los rosters tendrán el mismo formato. |
| Intake de lista diaria | No existe como registro persistente. | Registrar todos los pedidos recibidos, usen o no usen el CEP. | Alto: sin esto habrá pedidos invisibles. |
| Decisión de uso del optimizador | Se decide operativamente fuera del sistema. | Marcar `requiere_optimizador` y `metodo_proceso`. | Medio: requiere criterio claro. |
| Procesamiento | Filtra por talla y style/variant, reemplaza placeholders. | Mantener lógica actual y registrar eventos controlados solo cuando se ejecute. | Alto si se toca JSX sin pruebas en Illustrator. |
| Generación de archivos | Guarda PDFs en carpeta del documento abierto. | Registrar archivo generado y ruta de salida. | Medio: las rutas locales pueden cambiar o no existir. |
| Tracking | `output.json` y consola visual. | Intake general + runs/items/files del optimizador. | Alto: requiere respaldo y diseño de migraciones. |
| Consulta | No existe en RMC Control Center. | Vistas de runs, detalle y búsqueda rápida. | Medio: debe evitar modelo Nike cuando no aplica. |
| Errores | Consola visual y alerts. | Errores controlados en item/run. | Medio: no bloquear producción por fallo de tracking. |

## Pendientes

TODO:

- Definir parser de WO y fecha de embarque.
- Definir detección confiable de cliente.
- Definir estados oficiales.
- Definir criterio de `requiere_optimizador`.
- Definir cómo registrar pedidos que no pasan por RMC Optimizador.
- Definir ruta SQLite compartida.
- Definir si RMC Optimizador escribe directo a BD o mediante servicio común.
- Probar con rosters reales de 27 Sports y Rapid antes de implementar.
