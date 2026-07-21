# Diferencias con RMCOp-Nike

## Objetivo

Explicar por qué RMC Optimizador para 27 Sports y Rapid no debe modelarse como una copia directa de RMCOp-Nike.

ESTADO ACTUAL: RMC Optimizador procesa rosters mediante Excel, `output.json` e Illustrator. No registra runs/items en SQLite y no tiene consulta desde RMC Control Center.

ESTADO ACTUAL: RMC Optimizador no se ejecuta para todos los pedidos en lista. Su uso principal es generar PDFs personalizados cuando el roster trae datos que deben aplicarse a la plantilla, como número, nombre, apellido o posición.

## Comparación operativa

| Tema | RMCOp-Nike | RMC Optimizador 27/Rapid |
| --------------- | ---------------------------------- | ------------------------------------------------- |
| Tipo de pedido | Nike más estructurado | 27/Rapid más personalizado |
| Plantillas | Más fijas por style/variante/talla | Menos fijo, más manual/personalizado |
| Variantes | Sí usa línea/variante | No usa línea ni variante como Nike |
| Registro BD | RMCOp-Nike registra runs/items | Actualmente RMC Optimizador no registra |
| Consulta RMC CC | Ya puede consultarse | Pendiente |
| Fuente de datos | Rosters/Lansa/Excel Nike | Listas diarias/rosters 27 y Rapid |
| Agrupación | Por ejecución y fecha de embarque | Principalmente por fecha de embarque/lista diaria |
| Cobertura de tracking | Más ligado al flujo estructurado Nike | Debe cubrir pedidos aunque no usen RMC Optimizador |

## Qué no se debe forzar

27 Sports y Rapid no deben forzarse al modelo de variantes Nike.

No usar campos como:

- `style_family`
- `variante`
- `linea`

salvo que una implementación futura demuestre que sí aplican al flujo real de 27/Rapid.

## Diferencias de style observadas

En los rosters de ejemplo revisados:

| Archivo | Cliente inferido | Styles observados | Nota |
| --- | --- | --- | --- |
| `79553-26 LX Reorder Rams T1310 WO 174680.xls` | 27 Sports | `T1310Y` | El style empieza con `T`. |
| `79543-26 Camden Lions Softball WO 174683.xls` | Rapid | `R4054A` | El style empieza con `R`. |
| `79233-26 Nike Chaos Palumbo 11.xls` | Nike | `A1000H`, `Y1000H` | Ejemplo Nike con estructura distinta. |

PROPUESTA: Para 27/Rapid, usar el prefijo de `Style` como ayuda de clasificación (`T*` para 27 Sports, `R*` para Rapid) solo si el parser futuro lo valida y permite excepciones.

## Modelo recomendado para 27/Rapid

El tracking debe centrarse en:

- WO
- Roster
- Fecha de Embarque
- Cliente
- Archivo origen
- Talla / Size
- Piezas
- Nombre
- Número
- Archivo generado
- Estado
- Errores / advertencias
- Requiere RMC Optimizador
- Método de proceso
- Motivo de no uso del optimizador

PROPUESTA: El modelo de BD debe adaptarse al flujo real de 27/Rapid, no al flujo Nike. Si en el futuro se detectan familias de style o reglas estables, deben agregarse como campos opcionales, no como requisitos base.

PROPUESTA: La fuente de verdad de pedidos recibidos debe ser una capa de lista diaria/intake, no la tabla de runs del optimizador. Los runs solo prueban que el CEP se ejecutó para ciertos pedidos.

## Riesgo principal

Forzar el modelo Nike puede causar:

- Datos vacíos o artificiales.
- Consultas confusas en RMC Control Center.
- Filtros que no representan el trabajo real.
- Seguimiento incorrecto de rosters manuales o personalizados.
- Más mantenimiento para casos especiales.

## Estado de integración

ESTADO ACTUAL: RMC Optimizador no tiene integración SQLite ni tracking visible desde RMC Control Center.

PENDIENTE DE IMPLEMENTAR: Diseñar e implementar tracking propio para 27/Rapid después de aprobar tablas, migraciones, servicios y vistas.
