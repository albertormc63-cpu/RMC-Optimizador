# Métricas y datos calientes - RMC Optimizador

## Objetivo

Documentar los datos operativos que RMC Optimizador maneja actualmente y los datos que debería registrar en el futuro cuando se autorice una integración con SQLite y RMC Control Center.

ESTADO ACTUAL: RMC Optimizador no registra métricas en SQLite. El seguimiento local se basa en `output.json`, mensajes del panel y archivos PDF generados desde Illustrator.

ESTADO ACTUAL: RMC Optimizador no se usa para todos los pedidos que llegan en lista. Su utilidad principal aparece cuando hay que generar PDFs personalizados con número, nombre, apellido o posición desde un roster.

PROPUESTA: Definir datos calientes en dos niveles: pedidos/listas recibidas y ejecuciones del optimizador. La primera capa debe cubrir todos los pedidos; la segunda solo debe registrar evidencia cuando RMC Optimizador se ejecuta.

## Datos importantes para 27 Sports y Rapid

Los pedidos de 27 Sports y Rapid suelen llegar como rosters/listas diarias. No siempre dependen de plantillas fijas por línea, variante, estilo y talla como Nike. Por eso el tracking futuro debe centrarse en datos operativos directos:

- WO
- Roster
- Fecha de Embarque
- Marca / cliente: `27 Sports` o `Rapid`
- Talla / Size
- Piezas
- Nombre
- Número
- Archivo origen
- Archivo generado
- Ruta de salida
- Estado del proceso
- Errores
- Advertencias
- Usuario / diseñador, si existe
- Fecha/hora de ejecución
- Tiempo de proceso
- Cantidad de pedidos procesados
- Cantidad de piezas procesadas
- Cantidad de archivos generados
- Cantidad de registros con error
- Observaciones
- Requiere RMC Optimizador: sí/no
- Motivo de uso/no uso
- Método de proceso: optimizador, manual, plantilla directa, otro flujo

## Separación clave de tracking

PROPUESTA:

| Capa | Qué registra | Cuándo aplica | Riesgo si no existe |
| --- | --- | --- | --- |
| Lista diaria / intake | Todo pedido recibido desde roster/lista, aunque no use el CEP. | Al cargar o registrar la lista de trabajo. | Los pedidos que no usan RMC Optimizador quedan invisibles. |
| Ejecución RMC Optimizador | Runs, PDFs generados, errores y archivos de salida. | Solo cuando se ejecuta el CEP. | Se confunde "no registrado" con "no trabajado". |

TODO: Definir si la capa de lista diaria vive en RMC Control Center, en una tabla compartida del RMC Control System o como staging documentado antes de integrarse.

## Datos calientes para consulta rápida

Se consideran datos calientes los campos que producción necesita encontrar sin abrir manualmente rosters, carpetas o archivos:

- WO
- Roster
- Fecha de Embarque
- Cliente / marca
- Talla
- Piezas
- Nombre
- Número
- Estado
- Ruta del archivo generado
- Requiere RMC Optimizador
- Método de proceso

PROPUESTA: Estos campos deben quedar indexables o consultables de forma directa cuando exista SQLite.

## Tabla de datos

| Dato | Descripción | Uso operativo | ¿Debe ir a SQLite? | Prioridad |
| ---- | ----------- | ------------- | ------------------ | --------- |
| WO | Work Order detectada desde el nombre del roster, archivo o campo equivalente. | Buscar un pedido específico y conectar con listas de producción. | Sí | Alta |
| Roster | Nombre o identificador completo del roster. | Validar que el Excel corresponde al archivo abierto y agrupar piezas. | Sí | Alta |
| Fecha de Embarque | Fecha objetivo de salida/embarque. | Agrupar listas diarias y priorizar producción. | Sí | Alta |
| Cliente / marca | `27 Sports`, `Rapid` u otro valor controlado. | Filtrar operación por cliente y diferenciar reglas de style. | Sí | Alta |
| Talla / Size | Talla normalizada o valor original del roster. | Filtrar piezas y validar archivos por talla. | Sí | Alta |
| Piezas | Cantidad por fila, item o roster. | Medir volumen procesado y comparar contra total esperado. | Sí | Alta |
| Nombre | Nombre, apellido o nombre completo del jugador/persona. | Generar placeholders y buscar personalizados. | Sí, si aplica | Media |
| Número | Número de jugador/persona. | Generar placeholders y buscar personalizados. | Sí, si aplica | Alta |
| Archivo origen | Ruta o nombre del Excel usado como fuente. | Auditoría y trazabilidad de entradas. | Sí | Alta |
| Archivo generado | Nombre del PDF generado. | Confirmar salida producida y abrir evidencia. | Sí | Alta |
| Ruta de salida | Carpeta o path final del archivo generado. | Localizar archivos desde RMC Control Center. | Sí | Alta |
| Estado del proceso | Pendiente, procesado, error, omitido, reimpreso u otro estado futuro. | Saber qué falta por terminar. | Sí | Alta |
| Requiere RMC Optimizador | Indica si el pedido necesita pasar por este CEP. | Evitar que pedidos no ejecutados parezcan perdidos. | Sí | Alta |
| Método de proceso | Optimizador, manual, plantilla directa u otro flujo. | Entender cómo se trabajó cada pedido. | Sí | Alta |
| Motivo de no uso | Razón por la que no se ejecutó el CEP. | Auditoría y seguimiento de pedidos sin run. | Sí | Media |
| Errores | Mensaje controlado de error. | Diagnóstico operativo y soporte. | Sí | Alta |
| Advertencias | Mensajes no bloqueantes. | Revisar casos de riesgo sin detener producción. | Sí | Media |
| Usuario / diseñador | Usuario que ejecuta el proceso, si existe. | Responsabilidad operativa e historial. | Sí, si existe | Media |
| Fecha/hora de ejecución | Momento en que inició o terminó el proceso. | Ordenar runs y auditar actividad. | Sí | Alta |
| Tiempo de proceso | Duración de la ejecución. | Medir eficiencia y detectar cuellos de botella. | Sí | Media |
| Cantidad de pedidos procesados | Conteo de pedidos/items en un run. | Métrica resumida para dashboards. | Sí | Alta |
| Cantidad de piezas procesadas | Suma de piezas procesadas. | Métrica principal de producción. | Sí | Alta |
| Cantidad de archivos generados | Número de PDFs u otros archivos emitidos. | Validar salida contra piezas. | Sí | Alta |
| Cantidad de registros con error | Conteo de items fallidos. | Priorizar corrección. | Sí | Alta |
| Observaciones | Notas manuales o automáticas. | Contexto de casos especiales. | Sí | Baja |

## Métricas futuras sugeridas

PROPUESTA:

- Runs por día.
- Runs por cliente.
- Piezas procesadas por fecha de embarque.
- Piezas procesadas por talla.
- Archivos generados por run.
- Errores por archivo origen.
- Items pendientes por roster.
- Items reimpresos.
- Pedidos recibidos que no requieren optimizador.
- Pedidos recibidos sin evidencia de proceso.
- Pedidos procesados manualmente o por otro flujo.
- Tiempo promedio por run.

TODO: Definir estados oficiales antes de implementar. Ejemplos posibles: `pendiente`, `procesado`, `error`, `omitido`, `reimpreso`.

## Advertencia

PENDIENTE DE IMPLEMENTAR: Nada de este documento implica que las tablas o métricas ya existan. Es una guía para preparar la integración futura sin romper el flujo productivo actual.
