# Maquetas 27/Rapid - Estado Inicial En RMC Optimizador

## Estado Actual

Se agrego una primera seccion de maquetas al panel CEP de `RMC Optimizador`.

Esta fase no escribe en SQLite, no modifica `output.json` y no reemplaza PDFs existentes. Su objetivo es leer una lista diaria, resolver que maqueta PDF corresponde a cada linea operativa y crear una copia anotada con los datos principales.

## Flujo Implementado

1. El operador usa `Leer lista para maquetas`.
2. El panel ejecuta `js/readMaquetasList.js`.
3. El script permite seleccionar un Excel `.xlsx` o `.xls`.
4. El script busca encabezados dentro de las primeras 25 filas:
   - `WO#`
   - `Estilo`
   - `Roster`
   - `Pcs`
   - `Emb`
5. Cada fila con `Roster` y `Estilo` se convierte en un item de maqueta.
6. El script deriva `styleBase` desde estilos como `T1625Y`, `T4020A` o `T4034W`.
7. El script busca carpetas bajo:
   - `/Volumes/Fullsize/New Art`
8. Dentro de la carpeta encontrada, busca un PDF base que contenga roster y style/base style, evitando PDFs que terminan con talla.
9. El resultado se guarda en `maquetas.json`.
10. El panel muestra total de items, maquetas encontradas y pendientes.
11. El operador usa `Generar PDFs de maquetas`.
12. El panel ejecuta `js/generateMaquetasPdfs.js`.
13. El script crea copias anotadas dentro de `_MAQUETAS_GENERADAS`.
14. El operador usa `Dar de alta piezas`.
15. El panel ejecuta `scripts/register-optimizador-27rapid-from-maquetas.js --apply`.
16. El script crea un backup de SQLite y registra pedidos, lineas, assets y outputs esperados en tablas `rmc_opt_*`.

`TO PRINT` queda pendiente de indexar o acotar antes de habilitarlo en el panel, porque escanearlo completo desde el CEP puede bloquear el flujo.

## Contrato De `maquetas.json`

Cada item contiene:

- `rowNumber`
- `wo`
- `style`
- `styleBase`
- `roster`
- `pcs`
- `emb`
- `embRaw`
- `cliente`
- `status`
- `folderPath`
- `folderLocation`
- `mockupPath`
- `pdfCandidates`
- `annotatedStatus`
- `annotatedOutputPath`
- `annotatedError`

Estados iniciales:

- `MAQUETA_ENCONTRADA`
- `CARPETA_NO_ENCONTRADA`
- `PDF_BASE_NO_ENCONTRADO`

Estados de PDF anotado:

- `GENERADA`
- `YA_EXISTE`
- `SIN_MAQUETA_BASE`
- `ARCHIVO_BASE_NO_EXISTE`
- `PDF_SIN_PAGINAS`
- `ERROR`

## Layout De Datos Dibujados

Fuente:

- `Aldrich-Regular.ttf`
- Tamano: `16 pt`

Dependencias Node:

- `pdf-lib`
- `@pdf-lib/fontkit`

Rectangulo:

- Sin borde.
- Relleno `#9d9d9c`.
- Distancia `3.07 in`.
- Altura `10.35 in`.
- Ancho `5.3 in`.
- Alto `0.4 in`.

Textos:

- `Emb`: distancia `3.20 in`, altura `10.47 in`, color `#174188`.
- `WO#`: distancia `4.55 in`, altura `10.47 in`, color negro, texto `WO#` concatenado con el numero.
- `Estilo`: distancia `6.36 in`, altura `10.47 in`, color negro.
- `Pcs`: distancia `7.63 in`, altura `10.47 in`, color negro, texto con `pz` concatenado en minusculas.

## Reglas Iniciales

- La lista diaria no reemplaza el roster usado por `output.json`.
- Un roster repetido en la lista se conserva como lineas separadas si tiene estilos, piezas o WO diferentes.
- Para estilos con letras finales, como `T1625Y`, el style base inicial es `T1625`.
- La deteccion `cliente = 27 Sports` se aplica solo cuando el estilo inicia con `T`.
- La maqueta base se considera el PDF visual sin talla final.
- El campo `Emb` usa el texto visible/formateado del Excel cuando existe.
- Las copias anotadas no reemplazan archivos ya existentes.
- El alta de piezas lee el Excel real del roster dentro de cada carpeta detectada.
- El alta de piezas registra outputs rastreables, no necesariamente prendas fisicas individuales.
- Si una fila representa el mismo archivo impreso varias veces, se conserva como un output con `qty > 1`.

## Pendiente De Implementar

- Confirmar visualmente coordenadas con mas estilos y formatos de maqueta.
- Confirmar si debe agregarse tambien `Roster` como texto dibujado; por ahora se usa para localizar y nombrar, pero no se dibuja porque no se recibio coordenada.
- Definir si la carpeta `_MAQUETAS_GENERADAS` es definitiva.
- Confirmar si Rapid usa las mismas columnas o requiere aliases propios.
- Validar busqueda en `TO PRINT` con carpetas reales de pedidos ya impresos.
- Preparar vista y boton `Actualizar tracking` en RMC Control Center consumiendo las tablas `rmc_opt_*`.

## Validacion

Validado con una lista diaria de 27 Sports del 7 de agosto. El caso `79809-26 / T1625Y` resuelve la carpeta en `New Art`, detecta como maqueta base el PDF sin talla y genera una copia anotada en prueba temporal.
