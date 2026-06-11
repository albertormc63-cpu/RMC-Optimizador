const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

const NODE_PATH = obtenerNodePath();
let PANEL_ROOT;
let READ_EXCEL_PATH;
let OPTIMIZADOR_PATH;
let OUTPUT_JSON_PATH;
let EXTRAER_MUESTRAS_PATH;
let MUESTRAS_JSON_PATH;

function obtenerNodePath() {
    const posibles = [
        "/usr/local/bin/node",
        "/opt/homebrew/bin/node"
    ];

    for (let i = 0; i < posibles.length; i++) {
        if (fs.existsSync(posibles[i])) {
            return posibles[i];
        }
    }

    return "node";
}

function quoteShell(value) {
    return `"${String(value).replace(/(["\\$`])/g, "\\$1")}"`;
}

function quoteExtendScript(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

// Esperar a que el DOM esté listo
// ES IMPORTANTE: Si usas "DOMContentLoaded", asegúrate de que tu script esté en el <head> o al inicio del <body>. Si está al final del <body>, no es necesario.
document.addEventListener("DOMContentLoaded", function () {

    document.body.style.display = "block";

    const csInterface = new CSInterface();
    configurarRutas(csInterface);

    // Click en "Procesar Excel"
    document.getElementById("btnProcesar").addEventListener("click", () => {

        // alert("Ejecutando script...");

        exec(`${quoteShell(NODE_PATH)} ${quoteShell(READ_EXCEL_PATH)}`, (error, stdout, stderr) => {

            if (error) {
                console.error("Error de sistema:", error.message);
                resetPanel();
                return;
            }

            // 2. Manejo de la cancelación del usuario
            if (stdout.trim() === "CANCELLED") {
                console.error("El usuario canceló la selección.");
                resetPanel(); // Llamamos a la función que limpia el HTML
                return;
            }

            // 3. Si todo salió bien, cargamos el JSON
            cargarJSON();
        });

    });


    // Click en "Ejecutar Script Illustrator"
    document.getElementById("btnIllustrator").addEventListener("click", () => {

        if (document.getElementById("rosterName").textContent === "Sin cargar") {
            console.warn("Intentaste ejecutar el script sin cargar un archivo Excel.");
            return;
        }

        validarMuestrasActual(csInterface, (noCoinciden) => {
            if (noCoinciden.length > 0) {
                setTimeout(() => {
                    ejecutarOptimizador(csInterface);
                }, 200);
                return;
            }

            ejecutarOptimizador(csInterface);
        });
    });

    // Click en "Limpiar Panel"
    document.getElementById("btnResetPanel").addEventListener("click", () => {
        resetPanel();
        limpiarConsola();
    });

    // Click en "Limpiar Consola"
    document.getElementById("btnClearLog").addEventListener("click", () => {
        limpiarConsola();
    });

});

function configurarRutas(csInterface) {
    PANEL_ROOT = csInterface.getSystemPath(SystemPath.EXTENSION);
    PANEL_ROOT = decodeURIComponent(PANEL_ROOT).replace(/^file:\/\//, "");

    READ_EXCEL_PATH = path.join(PANEL_ROOT, "js", "readExcel.js");
    OPTIMIZADOR_PATH = path.join(PANEL_ROOT, "jsx", "RMC-Optimizador.jsx");
    OUTPUT_JSON_PATH = path.join(PANEL_ROOT, "output.json");
    EXTRAER_MUESTRAS_PATH = path.join(PANEL_ROOT, "jsx", "components", "extraerMuestrasActual.jsx");
    MUESTRAS_JSON_PATH = path.join(PANEL_ROOT, "testing", "muestras.json");

    console.log("RMC PANEL_ROOT:", PANEL_ROOT);
    console.log("RMC READ_EXCEL_PATH:", READ_EXCEL_PATH);
    console.log("RMC NODE_PATH:", NODE_PATH);
}

function ejecutarOptimizador(csInterface) {
    const scriptPath = quoteExtendScript(OPTIMIZADOR_PATH);
    const outputJsonPath = quoteExtendScript(OUTPUT_JSON_PATH);

    csInterface.evalScript(`$.global.RMC_OUTPUT_JSON_PATH = "${outputJsonPath}"; $.evalFile("${scriptPath}")`, (result) => {
        // Verificamos si el resultado contiene la palabra SUCCESS
        if (result && result.indexOf("SUCCESS") !== -1) {
            const data = result.split("|");
            const info = {
                talla: data[1],
                estilo: data[2],
                cantidad: data[3]
            };

            const jsonPath = OUTPUT_JSON_PATH;

            let db = JSON.parse(fs.readFileSync(jsonPath, "utf8"));

            // Marcamos los jugadores
            db.players.forEach(p => {
                if (normalizarSizePanel(p.size) === normalizarSizePanel(info.talla) && p.variant === info.estilo) {
                    p.completed = true;
                }
            });

            fs.writeFileSync(jsonPath, JSON.stringify(db, null, 2));

            // LOGGER DE CONTROL
            const totalHechos = db.players.filter(p => p.completed).length;
            console.log(`✅ PROCESO COMPLETADO`);
            console.log(`- Talla [${info.talla}] | Estilo [${info.estilo}]`);
            console.log(`- Progreso del Roster: ${totalHechos} de ${db.players.length} piezas listas.`);
        } else if (result && result.indexOf("ROSTER_ERROR") !== -1) {

            console.error("El Roster del Excel no coincide con el Roster del archivo abierto.");

        } else if (result === "CANCELLED") {
            console.warn("Operación cancelada por el usuario.");

        } else {
            // Por si ocurre un error no controlado en el JSX
            console.error("❌ Error inesperado en el script de Illustrator:", result);
        }
    });
}

function validarMuestrasActual(csInterface, callback) {
    const scriptPath = quoteExtendScript(EXTRAER_MUESTRAS_PATH);
    const muestrasPath = MUESTRAS_JSON_PATH;

    if (!fs.existsSync(muestrasPath)) {
        console.warn("No se pudo validar muestras: no existe muestras.json.");
        callback([]);
        return;
    }

    let masterData;

    try {
        masterData = JSON.parse(fs.readFileSync(muestrasPath, "utf8"));
    } catch (error) {
        console.warn("No se pudo validar muestras: error leyendo muestras.json.");
        callback([]);
        return;
    }

    if (!masterData.swatches || !Array.isArray(masterData.swatches)) {
        console.warn("No se pudo validar muestras: muestras.json no tiene una lista swatches valida.");
        callback([]);
        return;
    }

    const masterList = masterData.swatches
        .map(s => s.name)
        .filter(Boolean);

    csInterface.evalScript(`$.evalFile("${scriptPath}")`, (result) => {
        if (result === "NO_DOCUMENT" || !result || result === "undefined") {
            callback([]);
            return;
        }

        const docSwatches = result.split("|").filter(Boolean);
        const noCoinciden = [];

        docSwatches.forEach(name => {
            if (masterList.indexOf(name) === -1 && noCoinciden.indexOf(name) === -1) {
                noCoinciden.push(name);
            }
        });

        if (noCoinciden.length > 0) {
            console.warn("Muestras fuera de lista valida:");
            noCoinciden.forEach(name => console.warn("  - " + name));
        }

        callback(noCoinciden);
    });
}

function cargarJSON(){
    // ==========================
        // CARGAR JSON EN EL PANEL
        // ==========================

        const jsonPath = OUTPUT_JSON_PATH;

        const rawData = fs.readFileSync(jsonPath, "utf8");

        const data = JSON.parse(rawData);

        document.getElementById("rosterName").textContent = data.roster;

        document.getElementById("totalPieces").textContent = data.totalPieces;

        console.log(data.roster + " - " + data.totalPieces + " piezas");
}

function limpiarConsola() {
    document.getElementById("terminal").innerHTML = "";

    const rosterName = document.getElementById("rosterName").textContent;
    const totalPieces = document.getElementById("totalPieces").textContent;

    if (rosterName !== "Sin cargar") {
        console.log(rosterName + " - " + totalPieces + " piezas");
    }
}

function normalizarSizePanel(size) {
    let value = String(size).toUpperCase();
    value = value.replace(/\s+/g, "");

    if (value === "S/M" || value === "SM/MD" || value === "SML/MED") {
        return "S/M";
    }

    if (value === "LG/XL" || value === "LGE/XLG" || value === "LG/XLG" || value === "LGE/XL") {
        return "LXL";
    }

    if (value === "2X/3X" || value === "2XL/3XL") {
        return "2X3";
    }

    value = value.replace(/[\/-]/g, "");

    if (value === "SMMD" || value === "SMLMED") {
        return "S/M";
    }

    if (value === "LXL" || value === "LGXL" || value === "LGEXLG" || value === "LGXLG" || value === "LGEXL") {
        return "LXL";
    }

    if (value === "2X3" || value === "2X3X" || value === "2XL3XL") {
        return "2X3";
    }

    if (value === "SM") {
        return "SML";
    }

    if (value === "MD") {
        return "MED";
    }

    if (value === "LG") {
        return "LGE";
    }

    if (value === "XL") {
        return "XLG";
    }

    return value;
}

// Función para poner todo en "Por defecto"
function resetPanel() {
    document.getElementById("rosterName").textContent = "Sin cargar";
    document.getElementById("totalPieces").textContent = "0";
    // Si tienes una tabla de jugadores, también deberías limpiarla aquí
}
