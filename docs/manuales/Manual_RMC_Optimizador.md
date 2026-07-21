# Manual de RMC Optimizador

## Parte del RMC Control System

**Sistema paraguas:** RMC Control System  
**Herramienta detectada:** RMC Optimizador  
**Tipo de herramienta:** Extensión CEP para Adobe Illustrator  
**Versión documentada:** 1.0.1  
**Desarrollado y documentado por:** Alberto Villarreal

---

## 1. Descripción general

RMC Optimizador es una extensión CEP para Adobe Illustrator diseñada para automatizar procesos repetitivos de preparación y generación de archivos PDF a partir de un roster en Excel y una plantilla abierta en Illustrator.

La herramienta permite cargar un Excel, convertirlo en un archivo JSON interno, validar que el roster corresponda al archivo abierto, seleccionar talla y estilo, reemplazar textos dentro de la plantilla y generar PDFs personalizados por pieza.

Su uso principal está orientado a reducir trabajo manual en tareas de diseño repetitivas, especialmente cuando se requiere producir múltiples variantes de un mismo archivo con nombres, números, posiciones o estilos diferentes.

## 2. Objetivo

El objetivo de RMC Optimizador es disminuir el tiempo dedicado a tareas mecánicas dentro de Illustrator y reducir errores ocasionados por captura manual, selección incorrecta de archivos o repetición innecesaria de piezas ya procesadas.

La herramienta busca convertir un flujo manual de producción en un flujo guiado, validado y más consistente.

## 3. Relación con el RMC Control System

Dentro del RMC Control System, RMC Optimizador funciona como una herramienta especializada para la etapa de preparación y salida de archivos desde Adobe Illustrator.

Su función complementa el sistema interno al tomar información estructurada de producción, aplicarla a una plantilla de diseño y generar resultados listos para revisión o uso operativo.

Actualmente no se detectó una conexión directa a base de datos dentro de este repo. La relación con otros módulos del RMC Control System queda como **pendiente de validar**, especialmente si se planea sincronizar historial, pedidos, piezas o evidencia de producción con una herramienta central.

## 4. Qué hace actualmente

Funciones reales encontradas en el repositorio:

- Panel CEP para Adobe Illustrator registrado como `RMC Optimizador`.
- Carga de archivo Excel mediante selector de macOS.
- Lectura de Excel usando la dependencia `xlsx`.
- Generación de `output.json` dentro de la carpeta de la extensión.
- Visualización de roster y total de piezas en el panel.
- Consola visual dentro del panel para mostrar mensajes, advertencias y errores.
- Validación de muestras actuales de Illustrator contra `testing/muestras.json`.
- Diálogo en Illustrator para seleccionar estilo, talla y opciones avanzadas.
- Validación de coincidencia entre roster del Excel y nombre del archivo abierto.
- Filtrado por talla y estilo.
- Detección de piezas ya procesadas mediante la bandera `completed`.
- Reimpresión controlada cuando una combinación ya está totalmente procesada.
- Reemplazo de placeholders de texto en Illustrator:
  - `27` para número de jugador.
  - `FIRST` para nombre.
  - `LAST` para apellido.
  - `NAME` para nombre completo.
  - `ATT` o `ATT ` para posición.
- Ajuste automático de texto con zonas seguras:
  - `ZONASAFE`
  - `ZONASAFE_NAME`
  - `ZONASAFE_FIRST`
  - `ZONASAFE_LAST`
- Guardado de PDFs personalizados.
- Restauración de placeholders después de cada pieza.
- Reapertura del archivo original al finalizar el proceso.

## 5. Problemas que resuelve

- Trabajo manual repetitivo dentro de Illustrator.
- Captura repetida de nombres, números y posiciones.
- Riesgo de usar un Excel que no corresponde al archivo abierto.
- Pérdida de tiempo generando PDFs uno por uno.
- Reprocesamiento accidental de piezas ya marcadas como completadas.
- Falta de visibilidad inmediata sobre errores o advertencias del panel.
- Inconsistencias en nombres de salida cuando existen archivos duplicados.
- Dependencia de pasos manuales para ubicar y preparar información.

## 6. Ventajas operativas

- Ahorra tiempo en generación de archivos por lote.
- Reduce errores de captura manual.
- Aumenta consistencia en nombres de salida.
- Permite validar roster antes de procesar.
- Apoya la trazabilidad local mediante `output.json`.
- Evita repetir piezas ya procesadas, salvo confirmación explícita.
- Mantiene visible el avance del roster desde el panel.
- Mejora el control del flujo interno de diseño y producción.

## 7. Áreas de oportunidad que ataca

**Automatización de tareas mecánicas:** reemplaza pasos repetitivos de edición manual en Illustrator por un flujo guiado.

**Validación previa al proceso:** evita procesar un archivo cuando el roster del Excel no coincide con el nombre del documento abierto.

**Control de avance:** utiliza la propiedad `completed` para distinguir piezas pendientes de piezas ya generadas.

**Organización de salidas:** genera archivos PDF con nombres basados en el archivo original y la información del jugador.

**Escalabilidad del flujo:** separa panel, lector de Excel, lógica JSX y generación de PDFs, lo que facilita mantenimiento futuro.

## 8. Entradas de información

| Entrada | Fuente | Uso dentro de la herramienta |
|---|---|---|
| Archivo Excel `.xlsx` o `.xls` | Selección manual desde Finder | Fuente principal del roster y piezas a generar. |
| `A1` del Excel | Hoja principal | Nombre o identificador del roster. |
| `C14` del Excel | Hoja principal | Total de piezas reportadas. |
| Fila 16 del Excel | Hoja principal | Encabezados esperados: `Style`, `First Name`, `Last Name`, `Player#`, `Size`, `Position`. |
| Fila 17 en adelante | Hoja principal | Datos de cada pieza o jugador. |
| Documento abierto en Illustrator | Adobe Illustrator | Plantilla base donde se reemplazan textos y se guardan PDFs. |
| Nombre del archivo abierto | Adobe Illustrator | Validación contra el roster del Excel y contra talla/estilo seleccionados. |
| `testing/muestras.json` | Archivo local del repo | Lista de muestras válidas para comparar contra el documento abierto. |

## 9. Salidas generadas

| Salida | Descripción | Uso operativo |
|---|---|---|
| `output.json` | Archivo generado desde el Excel con roster, total de piezas y jugadores. | Base local para filtrar, procesar y marcar avance. |
| PDFs personalizados | Archivos guardados desde Illustrator por jugador o pieza. | Resultado operativo del proceso de optimización. |
| Mensajes en consola visual | Logs, advertencias y errores dentro del panel. | Seguimiento rápido del estado del proceso. |
| Bandera `completed` | Marca dentro de `output.json`. | Evita regenerar piezas ya procesadas sin confirmación. |

## 10. Flujo general de uso

1. Abrir Adobe Illustrator.
2. Abrir la plantilla o archivo PDF/AI correspondiente al roster.
3. Abrir el panel RMC Optimizador.
4. Presionar **Procesar Excel + Generar JSON**.
5. Seleccionar el archivo Excel del roster.
6. Confirmar que el panel muestre roster y total de piezas.
7. Presionar **Ejecutar Script Illustrator**.
8. Seleccionar estilo, talla y opciones avanzadas si aplican.
9. La herramienta valida que el Excel coincida con el archivo abierto.
10. La herramienta filtra piezas pendientes según talla y estilo.
11. Illustrator reemplaza textos en la plantilla.
12. Se guardan los PDFs generados.
13. El panel marca las piezas como completadas en `output.json`.

## 11. Estado actual

| Componente | Estado | Observación |
|---|---|---|
| Panel CEP | Funcional | Registrado en `CSXS/manifest.xml` como panel de Illustrator. |
| Lectura de Excel | Funcional | Usa `xlsx` y selector de macOS. |
| Generación de JSON | Funcional | Crea `output.json` en la raíz del panel. |
| Automatización Illustrator | Funcional | Ejecuta JSX desde el panel CEP. |
| Guardado de PDFs | Funcional | Genera PDFs por pieza filtrada. |
| Control de piezas completadas | Funcional | Evita procesar piezas ya marcadas, salvo reimpresión confirmada. |
| Validación de muestras | En prueba | Depende de `testing/muestras.json`. |
| Integración con base de datos | Pendiente de validar | No se detectó BD en este repo. |
| Integración directa con RMC Control Center | Pendiente de validar | No se detectó conexión directa en este repo. |

## 12. Limitaciones actuales

- Depende de Adobe Illustrator y del entorno CEP.
- Depende de Node.js disponible en `/usr/local/bin/node`, `/opt/homebrew/bin/node` o en el PATH.
- Depende de la librería `xlsx`.
- La selección de Excel usa `osascript`, por lo que está orientada a macOS.
- Requiere permisos correctos para CEP y acceso a archivos locales.
- Requiere que el nombre del archivo abierto contenga información compatible con roster, talla y estilo.
- Requiere placeholders específicos en la plantilla de Illustrator.
- Las zonas seguras deben existir con nombres definidos para ajuste automático de texto.
- No se detectó base de datos local en este repo.
- La opción `ALL` existe en el selector de talla, pero su comportamiento completo debe validarse en producción.

## 13. Mejoras futuras / Roadmap

| Mejora | Descripción | Prioridad | Estado |
|---|---|---:|---|
| Validar flujo `ALL` | Confirmar o ajustar procesamiento de todas las tallas. | Alta | Pendiente de validar |
| Bitácora operativa | Registrar fecha, archivo, piezas generadas y usuario. | Alta | Propuesto |
| Integración con RMC Control System | Enviar resultados a un módulo central de consulta o historial. | Media | Pendiente de validar |
| Configuración externa | Mover rutas, muestras y parámetros a archivo configurable. | Media | Propuesto |
| Validación de Excel más robusta | Detectar encabezados faltantes y mostrar mensajes más claros al usuario. | Media | Propuesto |
| Reporte de proceso | Generar resumen exportable del lote procesado. | Media | Propuesto |
| Pruebas documentadas | Agregar casos de prueba para lector Excel, filtros y piezas completadas. | Baja | Propuesto |

## 14. Mantenimiento técnico

Archivos principales:

- `CSXS/manifest.xml`: define el panel CEP, nombre visible, host Illustrator, tamaño mínimo y máximo.
- `index.html`: estructura visual del panel.
- `css/style.css`: paleta, botones, consola y layout visual.
- `js/main.js`: controla rutas, eventos del panel, ejecución de Node y ejecución de JSX.
- `js/readExcel.js`: lee Excel y genera `output.json`.
- `js/logger.js`: redirige mensajes de consola al panel.
- `jsx/RMC-Optimizador.jsx`: punto de entrada del proceso en Illustrator.
- `jsx/components/dropdowns.jsx`: diálogo de configuración, tallas, estilos y validación de nombre.
- `jsx/components/leerJson.jsx`: lectura, validación y filtrado de `output.json`.
- `jsx/components/guardarPDFs.jsx`: reemplazo de textos, ajuste de zonas seguras y guardado de PDFs.
- `jsx/components/extraerMuestrasActual.jsx`: lectura de muestras del documento abierto.

Dependencias:

- Node.js.
- Paquete `xlsx`.
- Adobe Illustrator con CEP habilitado.
- Permisos de macOS para acceso a archivos y ejecución de CEP.

Depuración común:

- Si no carga el panel, revisar `PlayerDebugMode` y ubicación de la extensión.
- Si no lee Excel, validar extensión del archivo y dependencia `xlsx`.
- Si no genera PDFs, revisar que haya documento abierto y placeholders correctos.
- Si aparece error de roster, confirmar que el Excel y el nombre del archivo abierto correspondan.
- Si el texto se sale de la zona, validar objetos `ZONASAFE`.

## 15. Espacios para imágenes

[INSERTAR IMAGEN: Panel principal de RMC Optimizador]

[INSERTAR IMAGEN: Flujo antes de optimizar]

[INSERTAR IMAGEN: Flujo después de optimizar]

[INSERTAR IMAGEN: Resultado generado o archivo procesado]

## Pendientes de validar

- Comportamiento completo de la opción `ALL` en talla.
- Uso definitivo de `testing/muestras.json` como catálogo oficial de muestras.
- Integración futura con RMC Control Center u otro módulo del RMC Control System.
- Registro histórico fuera de `output.json`.
- Estándar final para rutas, permisos e instalación en computadoras de otros usuarios.
