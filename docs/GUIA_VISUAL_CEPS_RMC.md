# Guia visual compartida para CEPs RMC

Documento base para unificar la estetica de los paneles CEP:

- `RMC Optimizador`
- `RMCOp-Nike`
- `RMC MockupTool`
- futuros CEPs RMC

El objetivo es conservar el look que mejor funciona en `RMC Optimizador`: fondo oscuro neutro, botones rojo vino con hover iluminado, consola visual separada, fuente compacta, texto verde terminal y credito visible.

## Direccion visual

La identidad recomendada debe sentirse como herramienta de produccion: compacta, oscura, legible y directa. El panel no debe parecer landing page ni dashboard decorativo; debe priorizar lectura rapida, acciones claras y logs faciles de revisar.

Principios:

- Usar el fondo de `RMC Optimizador` como base visual.
- Mantener botones primarios rojo vino y secundarios grises.
- Usar la fuente exacta de `RMC Optimizador` para la UI general: `Arial`.
- Usar la fuente exacta de `RMC Optimizador` para la consola: `monospace`.
- No aplicar `Arial` al log. El log debe conservar apariencia de terminal con `monospace`.
- Usar el verde exacto del log de `RMC Optimizador`: `#00ff00`.
- Mantener siempre el footer: `Creado por Jose Alberto Villarreal Garcia`.
- Separar el `Log de Consola` del contenido operativo principal. En especial, en `RMC MockupTool` conviene sacarlo del `aside` y dejarlo como bloque propio debajo del formulario/workspace.

## Referencia exacta: RMC Optimizador

Esta es la base que deben copiar visualmente los otros paneles. `RMCOp-Nike` y `RMC MockupTool` ya tienen mejor estructura UI/UX, pero deben ajustar su piel visual a estos valores.

CSS actual de referencia:

```css
body {
  font-family: Arial;
  padding: 10px;
  background: #2b2b2b;
  color: white;
}

button {
  width: 100%;
  padding: 10px;
  margin-top: 10px;
  background: #821424;
  border: none;
  color: white;
  cursor: pointer;
  border-radius: 4px;
}

button:hover {
  background: #a21a2f;
}

#log-container {
  background: #1e1e1e;
  color: #00ff00;
  font-family: monospace;
  font-size: 10px;
  margin-top: 20px;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid #333;
}

.log-header {
  background: #333;
  padding: 4px 8px;
  color: #ccc;
  font-weight: bold;
}

#terminal {
  height: 200px;
  padding: 8px;
  overflow-y: auto;
  white-space: pre-wrap;
}

.log-error { color: #ff5555; }
.log-success { color: #50fa7b; }
.log-warning { color: #f1fa8c; }
```

Valores exactos que deben respetarse:

| Elemento | Valor exacto RMC Optimizador |
| --- | --- |
| Fuente UI general | `Arial`, solo para textos normales, labels, botones, footer y controles |
| Fuente consola/log | `monospace`, obligatorio para `#log-container`, `#terminal` y mensajes del log |
| Fondo general | `#2b2b2b` |
| Texto general | `white` / `#ffffff` |
| Boton principal | `#821424` |
| Hover boton principal | `#a21a2f` |
| Fondo consola | `#1e1e1e` |
| Texto normal de consola | `#00ff00` |
| Header consola | `#333333` |
| Texto header consola | `#cccccc` |
| Log error | `#ff5555` |
| Log success | `#50fa7b` |
| Log warning | `#f1fa8c` |
| Footer | `#888888` |

## Diagnostico actual

### RMC Optimizador

Es el CEP con la estetica base deseada.

Puntos a conservar:

- Fondo del panel: `#2b2b2b`.
- Boton principal: `#821424`.
- Hover del boton principal: `#a21a2f`.
- Tarjetas o bloques simples: `#3a3a3a`.
- Consola separada con fondo terminal: `#1e1e1e`.
- Header del log: `#333`.
- Texto de log verde terminal: `#00ff00`.
- Footer discreto: `#888888`, borde superior `#444`.
- Boton `Limpiar` chico, gris, dentro del header del log.

Limitacion actual:

- El `manifest.xml` solo define `Size`, no define `MinSize` ni `MaxSize`, por eso el panel no escala como los otros dos.

### RMCOp-Nike

Ya tiene una estructura CSS mas escalable con variables `:root`.

Puntos buenos:

- Usa tokens CSS (`--bg`, `--panel`, `--accent`, etc.).
- Tiene botones primarios y secundarios.
- Tiene `MinSize` y `MaxSize` en el manifest.
- La consola ya esta separada del flujo principal y antes del footer.

Ajustes recomendados:

- Cambiar `--bg` de `#202124` a `#2b2b2b` para igualarlo a `RMC Optimizador`.
- Hacer que el rojo principal se acerque mas a `#821424`, con hover/glow `#a21a2f`.
- Usar la misma consola base que `RMC Optimizador`: fondo `#1e1e1e`, texto normal `#00ff00`, fuente `monospace`.
- Cambiar la UI general a `font-family: Arial;` para igualarla al RMC base.

### RMC MockupTool

Tiene buena estructura responsive y variables CSS, pero el layout del log debe corregirse.

Puntos buenos:

- Usa tokens CSS.
- Tiene botones primarios/secundarios.
- Tiene `MinSize` y `MaxSize` en el manifest.
- Tiene controles compactos utiles para produccion.

Ajustes recomendados:

- Cambiar `--bg` de `#1f2023` a `#2b2b2b`.
- Sacar `#log-container` del `aside.side-panel`.
- Colocar el log como seccion independiente despues de `</form>` y antes del footer.
- Conservar el footer con el credito.
- Ajustar primarios al rojo de `RMC Optimizador`.
- Usar en consola el verde exacto `#00ff00`; actualmente usa un verde mas suave (`#d7f7d4`) que no se siente igual.
- Cambiar la UI general a `font-family: Arial;` para igualarla al RMC base.

## Paleta oficial recomendada

Estos colores deben ser la base compartida.

```css
:root {
  --rmc-font-ui: Arial;
  --rmc-font-log: monospace;

  --rmc-bg: #2b2b2b;
  --rmc-surface: #3a3a3a;
  --rmc-surface-soft: #333333;
  --rmc-surface-deep: #1e1e1e;
  --rmc-field: #181a1d;

  --rmc-border: #444444;
  --rmc-border-strong: #666666;

  --rmc-text: #ffffff;
  --rmc-text-soft: #eeeeee;
  --rmc-muted: #cccccc;
  --rmc-muted-low: #888888;

  --rmc-primary: #821424;
  --rmc-primary-hover: #a21a2f;
  --rmc-primary-strong: #bd1f36;

  --rmc-secondary: #444444;
  --rmc-secondary-hover: #555555;

  --rmc-focus: #f7c948;

  --rmc-log-text: #00ff00;
  --rmc-log-success: #50fa7b;
  --rmc-log-error: #ff5555;
  --rmc-log-warning: #f1fa8c;
}
```

## Uso de colores por componente

| Componente | Color |
| --- | --- |
| Fuente UI general | `--rmc-font-ui` / `Arial` |
| Fuente consola/log | `--rmc-font-log` / `monospace` |
| Background general | `--rmc-bg` / `#2b2b2b` |
| Paneles, cards, resumenes | `--rmc-surface` / `#3a3a3a` |
| Campos de texto/select | `--rmc-field` / `#181a1d` |
| Bordes suaves | `--rmc-border` / `#444444` |
| Texto principal | `--rmc-text` / `#ffffff` |
| Texto secundario | `--rmc-muted` / `#cccccc` |
| Texto discreto/footer | `--rmc-muted-low` / `#888888` |
| Boton primario | `--rmc-primary` / `#821424` |
| Boton primario hover | `--rmc-primary-hover` / `#a21a2f` |
| Boton secundario | `--rmc-secondary` / `#444444` |
| Boton secundario hover | `--rmc-secondary-hover` / `#555555` |
| Focus accesible | `--rmc-focus` / `#f7c948` |
| Fondo consola | `--rmc-surface-deep` / `#1e1e1e` |
| Texto consola normal | `--rmc-log-text` / `#00ff00` |
| Log success | `--rmc-log-success` / `#50fa7b` |
| Log error | `--rmc-log-error` / `#ff5555` |
| Log warning | `--rmc-log-warning` / `#f1fa8c` |

## Botones

### Primarios

Usar para acciones principales: procesar, generar, crear, aplicar, importar.

```css
.primary-button,
button.primary-button {
  min-height: 34px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: var(--rmc-primary);
  color: var(--rmc-text);
  cursor: pointer;
  font-weight: 700;
}

.primary-button:hover,
button.primary-button:hover {
  background: var(--rmc-primary-hover);
  box-shadow: 0 0 12px rgba(162, 26, 47, 0.45);
}
```

### Secundarios

Usar para acciones de apoyo: revisar, examinar, limpiar seleccion, validar.

```css
.secondary-button,
button.secondary-button {
  min-height: 32px;
  border: 1px solid var(--rmc-border-strong);
  border-radius: 4px;
  background: var(--rmc-secondary);
  color: var(--rmc-text-soft);
  cursor: pointer;
}

.secondary-button:hover,
button.secondary-button:hover {
  background: var(--rmc-secondary-hover);
  color: var(--rmc-text);
}
```

### Botones chicos de utilidad

Usar para `Limpiar`, reset, acciones dentro de headers o controles secundarios.

```css
.small-action-button,
#btnClearLog {
  width: auto;
  min-height: 18px;
  padding: 0 7px;
  border: 1px solid var(--rmc-border-strong);
  border-radius: 2px;
  background: var(--rmc-secondary);
  color: var(--rmc-text-soft);
  font-size: 9px;
}

.small-action-button:hover,
#btnClearLog:hover {
  background: var(--rmc-secondary-hover);
  color: var(--rmc-text);
}
```

## Consola visual

Esta es una de las piezas mas importantes de la identidad visual. Debe ser consistente en todos los CEPs.

Reglas:

- La consola debe estar fuera de `aside` y fuera de cards de contenido.
- Debe ir cerca del final del panel, antes del footer.
- El boton `Limpiar` debe vivir dentro de `.log-header`, alineado a la derecha.
- El texto del log debe usar `font-family: monospace`.
- No usar `Arial` en `#terminal`, `.log-error`, `.log-success`, `.log-warning` ni mensajes insertados dentro de la consola.
- El bloque debe tener altura fija y scroll vertical.

HTML recomendado:

```html
<section id="log-container">
  <div class="log-header">
    Log de Consola
    <button id="btnClearLog" type="button">Limpiar</button>
  </div>
  <div id="terminal"></div>
</section>
```

CSS recomendado:

```css
#log-container {
  margin-top: 20px;
  border: 1px solid #333333;
  border-radius: 4px;
  background: var(--rmc-surface-deep);
  color: var(--rmc-log-text);
  overflow: hidden;
}

.log-header {
  min-height: 28px;
  padding: 6px 8px;
  background: var(--rmc-surface-soft);
  color: var(--rmc-muted);
  font-size: 10px;
  font-weight: 700;
}

#btnClearLog {
  float: right;
  margin: -2px 0 0;
}

#terminal {
  height: 160px;
  padding: 8px;
  overflow-y: auto;
  color: var(--rmc-log-text);
  font-family: var(--rmc-font-log);
  font-size: 10px;
  white-space: pre-wrap;
  word-break: break-word;
}

.log-error { color: var(--rmc-log-error); }
.log-success { color: var(--rmc-log-success); }
.log-warning { color: var(--rmc-log-warning); }
```

Nota: `RMC Optimizador` usa `height: 200px`; `RMCOp-Nike` y `RMC MockupTool` usan `130px`. Si el objetivo es que se sienta mas como `RMC Optimizador`, usar `200px` donde el panel tenga espacio. En paneles compactos se puede bajar a `160px` o `130px` con media query.

## Footer

El footer debe mantenerse en todos los CEPs.

```html
<footer class="footer-credits">
  Creado por Jose Alberto Villarreal Garcia
</footer>
```

CSS:

```css
.footer-credits {
  margin-top: 50px;
  padding-top: 10px;
  border-top: 1px solid var(--rmc-border);
  color: var(--rmc-muted-low);
  text-align: center;
  font-family: var(--rmc-font-ui);
  font-size: 10px;
}
```

En CEPs con mucho contenido, se puede usar `margin-top: 10px`, pero el credito no debe desaparecer.

## Manifest y tamano del panel

`RMCOp-Nike` y `RMC MockupTool` ya tienen `MinSize` y `MaxSize`. `RMC Optimizador` deberia adoptar ese patron.

Base recomendada para paneles chicos:

```xml
<Geometry>
  <Size>
    <Width>320</Width>
    <Height>700</Height>
  </Size>
  <MinSize>
    <Width>280</Width>
    <Height>500</Height>
  </MinSize>
  <MaxSize>
    <Width>700</Width>
    <Height>1200</Height>
  </MaxSize>
</Geometry>
```

Base recomendada para paneles medianos/grandes:

```xml
<Geometry>
  <Size>
    <Width>620</Width>
    <Height>760</Height>
  </Size>
  <MinSize>
    <Width>420</Width>
    <Height>560</Height>
  </MinSize>
  <MaxSize>
    <Width>1100</Width>
    <Height>1200</Height>
  </MaxSize>
</Geometry>
```

## Estrategia escalable para compartir estilos

La mejor opcion es crear una carpeta compartida dentro de:

```text
/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/_RMC_SHARED_UI/
```

Estructura sugerida:

```text
_RMC_SHARED_UI/
  css/
    rmc-theme.css
    rmc-components.css
  assets/
    logo rmc m.svg
  README.md
```

Luego, cada CEP carga primero el tema compartido y despues su CSS propio:

```html
<link rel="stylesheet" href="../_RMC_SHARED_UI/css/rmc-theme.css">
<link rel="stylesheet" href="../_RMC_SHARED_UI/css/rmc-components.css">
<link rel="stylesheet" href="./css/styles.css">
```

Ventajas:

- Un cambio de paleta se aplica a todos los CEPs.
- Cada repo conserva su CSS especifico de layout.
- No hay que copiar y pegar los mismos colores.
- Los futuros CEPs empiezan ya con una base visual RMC.

Alternativa si algun CEP no carga bien rutas con `../`:

Crear symlinks dentro de cada repo:

```text
RMCOp-Nike/css/rmc-theme.css -> ../../_RMC_SHARED_UI/css/rmc-theme.css
RMC MockupTool/css/rmc-theme.css -> ../../_RMC_SHARED_UI/css/rmc-theme.css
RMC Optimizador/css/rmc-theme.css -> ../../_RMC_SHARED_UI/css/rmc-theme.css
```

Y en cada HTML:

```html
<link rel="stylesheet" href="./css/rmc-theme.css">
<link rel="stylesheet" href="./css/styles.css">
```

Esta alternativa suele ser mas robusta porque cada CEP sigue apuntando a una ruta local dentro de su propia carpeta.

## Convencion para CSS propio de cada CEP

El CSS de cada proyecto debe evitar definir colores base directamente. Mejor usar tokens:

```css
body {
  margin: 0;
  padding: 10px;
  background: var(--rmc-bg);
  color: var(--rmc-text);
  font-family: var(--rmc-font-ui);
  font-size: 12px;
}

.panel,
.card,
.summary-card {
  border: 1px solid var(--rmc-border);
  border-radius: 4px;
  background: var(--rmc-surface);
}
```

Si un CEP necesita colores propios por marca o cliente, deben declararse como tokens secundarios, no reemplazar la base RMC:

```css
:root {
  --client-accent: #f7c948;
}
```

## Checklist para igualar los tres CEPs

- Cambiar fondos principales a `#2b2b2b`.
- Cambiar fuente UI general a `Arial`, solo para UI normal.
- Cambiar fuente de consola/log a `monospace`.
- Verificar que `#terminal` no herede `Arial`.
- Unificar primarios a `#821424` y hover a `#a21a2f`.
- Agregar glow sutil en hover de botones primarios.
- Usar secundarios grises `#444444` / `#555555`.
- Usar texto normal del log en verde terminal exacto `#00ff00`.
- Sacar el log de `aside` en `RMC MockupTool`.
- Mantener `Log de Consola` con boton `Limpiar` dentro del header.
- Mantener `Creado por Jose Alberto Villarreal Garcia`.
- Agregar `MinSize` y `MaxSize` a `RMC Optimizador`.
- Crear `_RMC_SHARED_UI` para tokens y componentes compartidos.
- Cargar CSS compartido antes del CSS especifico de cada CEP.

## Instruccion para pasar a otros chats

Cuando se use esta guia en el chat de `RMCOp-Nike` o `RMC MockupTool`, pedirlo asi:

```text
Lee completa esta guia:
'/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC Optimizador/docs/GUIA_VISUAL_CEPS_RMC.md'

Aplica la estetica exacta de RMC Optimizador a este repo.
No reemplaces toda la UI/UX existente; conserva la estructura actual del panel.
Solo ajusta la piel visual:
- fondo #2b2b2b
- fuente UI normal Arial
- fuente del Log de Consola monospace
- no uses Arial dentro de #terminal ni en mensajes del log
- texto normal de consola #00ff00
- botones primarios #821424 y hover #a21a2f
- botones secundarios #444444 y hover #555555
- consola con fondo #1e1e1e y header #333333
- footer "Creado por Jose Alberto Villarreal Garcia"

Antes de editar, revisa index.html, css/styles.css y CSXS/manifest.xml.
```

Instruccion extra para `RMC MockupTool`:

```text
Ademas, mueve #log-container fuera de aside.side-panel.
Debe quedar como seccion independiente despues del form/workspace y antes del footer, como en RMC Optimizador.
```

Instruccion extra para `RMCOp-Nike`:

```text
La consola ya esta bien ubicada. No cambies el flujo ni el layout principal.
Solo cambia colores, fuente UI, fuente de consola y verde terminal para igualarlo a RMC Optimizador.
```

## Prioridad de implementacion

1. Crear `_RMC_SHARED_UI/css/rmc-theme.css` con los tokens oficiales.
2. Crear `_RMC_SHARED_UI/css/rmc-components.css` con botones, consola, footer y campos base.
3. Conectar `RMC Optimizador` al tema compartido sin cambiar su look.
4. Ajustar `RMCOp-Nike` para consumir tokens compartidos.
5. Mover el log de `RMC MockupTool` fuera del `aside` y conectarlo al tema compartido.
6. Actualizar el manifest de `RMC Optimizador` con `MinSize` y `MaxSize`.
