var doc = app.activeDocument;
var nombreArchivo = doc.name;


// ==============================
// DIÁLOGO
// ==============================
function dialogDropdowns() {

    var win = new Window("dialog", "Configuración de proceso");

    var grupo = win.add("group");
    grupo.orientation = "column";
    grupo.alignChildren = ["left", "center"];

    // STYLE
    var styleGroup = grupo.add("group");
    styleGroup.add("statictext", undefined, "Style:");
    var styleDropdown = styleGroup.add("dropdownlist", undefined, ["A", "W", "Y", "G", "I", "TPACK"]);
    styleDropdown.selection = 0;

    // SIZE
    var sizeGroup = grupo.add("group");
    sizeGroup.add("statictext", undefined, "Size:");
    var sizeDropdown = sizeGroup.add("dropdownlist", undefined, [
        "XSM","SML","MED","LGE","XLG","2XL","3XL","4XL", "S/M", "LXL", "2X3", "ALL"
    ]);
    sizeDropdown.selection = 0;

    //=========================
    // ===== OPCIONES AVANZADAS
    //=========================
        var advPanel = grupo.add("panel", undefined, "Opciones avanzadas");
        advPanel.orientation = "column";
        advPanel.alignChildren = ["left", "center"];

        // Checkbox activar
        var advCheckbox = advPanel.add("checkbox", undefined, "Activar opciones avanzadas");

        // Grupo interno
        var advGroup = advPanel.add("group");
        advGroup.orientation = "column";

        // Dirección del texto
        var orientGroup = advGroup.add("group");
        orientGroup.add("statictext", undefined, "Orientación texto:");

        var orientDropdown = orientGroup.add("dropdownlist", undefined, ["Horizontal", "Vertical"]);
        orientDropdown.selection = 0;

        // Escala manual
        var scaleGroup = advGroup.add("group");
        scaleGroup.add("statictext", undefined, "Horizontal Scale:");

        var scaleInput = scaleGroup.add("edittext", undefined, "100");
        scaleInput.characters = 5;

        // Desactivar por defecto
        advGroup.enabled = false;

        // Toggle
        advCheckbox.onClick = function () {
            advGroup.enabled = advCheckbox.value;
        };
        
    //=========================
    // BOTONES
    //=========================
    var btnGroup = grupo.add("group");
    btnGroup.alignment = "right";

    btnGroup.add("button", undefined, "Procesar", {name: "ok"});
    btnGroup.add("button", undefined, "Cancelar", {name: "cancel"});

    // RESULTADO
    if (win.show() == 1) {

        return {
            style: styleDropdown.selection.text,
            size: sizeDropdown.selection.text,
            advanced: advCheckbox.value,
            orientation: orientDropdown.selection.text,
            scale: advCheckbox.value ? Number(scaleInput.text) : 100,
            nombreArchivo: nombreArchivo
        };

    } else {

        return null;
    }
}


// ==============================
// VALIDACIÓN
// ==============================
function normalizarTextoSize(valor) {
    return String(valor)
        .toUpperCase()
        .replace(/\s+/g, "")
        .replace(/[\/-]/g, "");
}

function aliasesSize(size) {
    if (size == "S/M") {
        return ["S/M", "SM-MD", "SM/MD", "SMMD", "SML-MED", "SML/MED", "SMLMED"];
    }

    if (size == "LXL") {
        return ["LXL", "LG-XL", "LG/XL", "LGXL", "LGE-XLG", "LGE/XLG", "LG-XLG", "LGE-XL"];
    }

    if (size == "2X3") {
        return ["2X3", "2X-3X", "2X/3X", "2X3X", "2XL-3XL", "2XL/3XL", "2XL3XL"];
    }

    if (size == "SML") {
        return ["SML", "SM"];
    }

    if (size == "MED") {
        return ["MED", "MD"];
    }

    if (size == "LGE") {
        return ["LGE", "LG"];
    }

    if (size == "XLG") {
        return ["XLG", "XL"];
    }

    return [size];
}

function archivoTieneSize(nombre, size) {
    var nombreNormalizado = normalizarTextoSize(nombre);
    var aliases = aliasesSize(size);

    for (var i = 0; i < aliases.length; i++) {
        if (nombreNormalizado.indexOf(normalizarTextoSize(aliases[i])) != -1) {
            return true;
        }
    }

    return false;
}

function validarArchivo(style, size) {
    var validarSize = size != "ALL";

    if (
        nombreArchivo.indexOf(style) == -1 ||
        (validarSize && !archivoTieneSize(nombreArchivo, size))
    ) {
        return false;
    }

    return true;
}


// ==============================
// FLUJO CONTROLADO
// ==============================
var config;
function flujoControlado(){
    while (true) {

        config = dialogDropdowns();

        if (config == null) {
            // alert("Proceso cancelado.");
            return null;
        }

        if (validarArchivo(config.style, config.size)) {
            // alert(config.style + " - " + config.size + " Orientacion: " + config.orientation + " Escala: " + config.scale);
            break; // ✅ sale del loop si todo está bien
        }

        alert("⚠️ El archivo no coincide.\n *Verifica escritura de talla \n XSM - SML - MED - LGE - XLG - 2XL - 3XL - 4XL - S/M - LXL - 2X3 \n *Verifica escritura de estilo \n A - W - Y - G - I");

    }
    return config;
}

