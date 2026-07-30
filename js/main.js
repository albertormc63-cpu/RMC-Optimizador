const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

const NODE_PATH = obtenerNodePath();
let PANEL_ROOT;
let READ_EXCEL_PATH;
let READ_MAQUETAS_PATH;
let GENERATE_MAQUETAS_PATH;
let REGISTER_MAQUETAS_PATH;
let OPTIMIZADOR_PATH;
let OUTPUT_JSON_PATH;
let MAQUETAS_JSON_PATH;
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

    document.getElementById("btnProcesarMaquetas").addEventListener("click", () => {
        exec(`${quoteShell(NODE_PATH)} ${quoteShell(READ_MAQUETAS_PATH)}`, (error, stdout, stderr) => {
            if (error) {
                console.error("Error de sistema al leer lista de maquetas:", error.message);
                if (stderr) {
                    console.error(stderr.trim());
                }
                resetMaquetasPanel();
                return;
            }

            if (stdout.trim() === "CANCELLED") {
                console.warn("El usuario cancelo la seleccion de lista diaria.");
                resetMaquetasPanel();
                return;
            }

            cargarMaquetasJSON();
        });
    });

    document.getElementById("btnGenerarMaquetas").addEventListener("click", () => {
        if (!fs.existsSync(MAQUETAS_JSON_PATH)) {
            console.warn("Primero lee una lista diaria para crear maquetas.json.");
            resetMaquetasPanel();
            return;
        }

        setMaquetasGenerating(true);
        console.log("Generando PDFs de maquetas...");

        exec(`${quoteShell(NODE_PATH)} ${quoteShell(GENERATE_MAQUETAS_PATH)}`, (error, stdout, stderr) => {
            setMaquetasGenerating(false);

            if (error) {
                console.error("Error de sistema al generar maquetas:", error.message);
                if (stderr) {
                    console.error(stderr.trim());
                }
                return;
            }

            cargarMaquetasJSON();
            console.log("Generacion de PDFs de maquetas finalizada.");
        });
    });

    document.getElementById("btnAltaMaquetas").addEventListener("click", () => {
        if (!fs.existsSync(MAQUETAS_JSON_PATH)) {
            console.warn("Primero lee una lista diaria para crear maquetas.json.");
            resetMaquetasPanel();
            return;
        }

        setAltaMaquetasRunning(true);
        console.log("Dando de alta piezas 27/Rapid en SQLite...");

        exec(`${quoteShell(NODE_PATH)} ${quoteShell(REGISTER_MAQUETAS_PATH)} --apply`, (error, stdout, stderr) => {
            setAltaMaquetasRunning(false);

            if (stdout) {
                stdout.trim().split(/\r?\n/).forEach(line => {
                    if (line) {
                        console.log(line);
                    }
                });
            }

            if (error) {
                console.error("Error de sistema al dar de alta piezas:", error.message);
                if (stderr) {
                    console.error(stderr.trim());
                }
                return;
            }

            if (stderr) {
                console.warn(stderr.trim());
            }

            console.log("Alta de piezas 27/Rapid finalizada.");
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
    READ_MAQUETAS_PATH = path.join(PANEL_ROOT, "js", "readMaquetasList.js");
    GENERATE_MAQUETAS_PATH = path.join(PANEL_ROOT, "js", "generateMaquetasPdfs.js");
    REGISTER_MAQUETAS_PATH = path.join(PANEL_ROOT, "scripts", "register-optimizador-27rapid-from-maquetas.js");
    OPTIMIZADOR_PATH = path.join(PANEL_ROOT, "jsx", "RMC-Optimizador.jsx");
    OUTPUT_JSON_PATH = path.join(PANEL_ROOT, "output.json");
    MAQUETAS_JSON_PATH = path.join(PANEL_ROOT, "maquetas.json");
    EXTRAER_MUESTRAS_PATH = path.join(PANEL_ROOT, "jsx", "components", "extraerMuestrasActual.jsx");
    MUESTRAS_JSON_PATH = path.join(PANEL_ROOT, "testing", "muestras.json");

    console.log("RMC PANEL_ROOT:", PANEL_ROOT);
    console.log("RMC READ_EXCEL_PATH:", READ_EXCEL_PATH);
    console.log("RMC READ_MAQUETAS_PATH:", READ_MAQUETAS_PATH);
    console.log("RMC GENERATE_MAQUETAS_PATH:", GENERATE_MAQUETAS_PATH);
    console.log("RMC REGISTER_MAQUETAS_PATH:", REGISTER_MAQUETAS_PATH);
    console.log("RMC NODE_PATH:", NODE_PATH);
}

function ejecutarOptimizador(csInterface) {
    const scriptPath = quoteExtendScript(OPTIMIZADOR_PATH);
    const outputJsonPath = quoteExtendScript(OUTPUT_JSON_PATH);
    const inicioOptimizador = Date.now();

    console.log("Ejecutando script en Illustrator...");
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
            console.log(`- Tiempo total evalScript: ${formatDuration(Date.now() - inicioOptimizador)}`);
            imprimirTiemposOptimizador(data);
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

function formatDuration(ms) {
    return (ms / 1000).toFixed(3) + "s";
}

function imprimirTiemposOptimizador(data) {
    let timingEntry = null;

    data.forEach(part => {
        if (part.indexOf("TIMINGS:") === 0) {
            timingEntry = part;
        }
    });

    if (!timingEntry) {
        console.warn("No se recibieron tiempos internos del optimizador.");
        return;
    }

    const timings = timingEntry.replace(/^TIMINGS:/, "").split(";").filter(Boolean);

    console.log("Tiempos internos del optimizador:");
    timings.forEach(item => console.log("- " + item));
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

function cargarMaquetasJSON() {
    if (!fs.existsSync(MAQUETAS_JSON_PATH)) {
        console.warn("No se encontro maquetas.json.");
        resetMaquetasPanel();
        return;
    }

    const rawData = fs.readFileSync(MAQUETAS_JSON_PATH, "utf8");
    const data = JSON.parse(rawData);

    document.getElementById("maquetasTotal").textContent = data.totalItems || 0;
    document.getElementById("maquetasFound").textContent = data.found || 0;
    document.getElementById("maquetasMissing").textContent = data.missing || 0;
    document.getElementById("maquetasGenerated").textContent = data.annotatedSummary
        ? data.annotatedSummary.generated || 0
        : 0;

    console.log("Lista de maquetas leida:");
    console.log("- Items: " + (data.totalItems || 0));
    console.log("- Maquetas encontradas: " + (data.found || 0));
    console.log("- Pendientes de ubicar: " + (data.missing || 0));

    if (data.annotatedSummary) {
        console.log("Resultado de PDFs anotados:");
        console.log("- Generadas: " + (data.annotatedSummary.generated || 0));
        console.log("- Ya existian: " + (data.annotatedSummary.existing || 0));
        console.log("- Omitidas: " + (data.annotatedSummary.skipped || 0));
        console.log("- Errores: " + (data.annotatedSummary.errors || 0));
    }

    if (Array.isArray(data.items)) {
        data.items.forEach(item => {
            const base = item.roster + " | WO " + item.wo + " | " + item.style + " | " + item.pcs + " pcs | Emb " + item.emb;

            if (item.annotatedStatus === "GENERADA") {
                console.log("[PDF] " + base + " -> " + item.annotatedOutputPath);
            } else if (item.annotatedStatus === "YA_EXISTE") {
                console.warn("[EXISTE] " + base + " -> " + item.annotatedOutputPath);
            } else if (item.annotatedStatus === "ERROR") {
                console.error("[ERROR] " + base + " -> " + item.annotatedError);
            } else if (item.status === "MAQUETA_ENCONTRADA") {
                console.log("[OK] " + base + " -> " + item.mockupPath);
            } else {
                console.warn("[PENDIENTE] " + base + " -> " + item.status);
            }
        });
    }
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
    resetMaquetasPanel();
    // Si tienes una tabla de jugadores, también deberías limpiarla aquí
}

function resetMaquetasPanel() {
    document.getElementById("maquetasTotal").textContent = "0";
    document.getElementById("maquetasFound").textContent = "0";
    document.getElementById("maquetasMissing").textContent = "0";
    document.getElementById("maquetasGenerated").textContent = "0";
}

function setMaquetasGenerating(isGenerating) {
    const button = document.getElementById("btnGenerarMaquetas");

    if (!button) {
        return;
    }

    button.disabled = isGenerating;
    button.textContent = isGenerating
        ? "Generando PDFs..."
        : "Generar PDFs de maquetas";
}

function setAltaMaquetasRunning(isRunning) {
    const button = document.getElementById("btnAltaMaquetas");

    if (!button) {
        return;
    }

    button.disabled = isRunning;
    button.textContent = isRunning
        ? "Dando de alta..."
        : "Dar de alta piezas";
}
