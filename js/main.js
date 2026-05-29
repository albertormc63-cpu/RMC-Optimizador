// Esperar a que el DOM esté listo
// ES IMPORTANTE: Si usas "DOMContentLoaded", asegúrate de que tu script esté en el <head> o al inicio del <body>. Si está al final del <body>, no es necesario.
document.addEventListener("DOMContentLoaded", function () {

    document.body.style.display = "block";

    const csInterface = new CSInterface();

    const { exec } = require("child_process");

    // Click en "Procesar Excel"
    document.getElementById("btnProcesar").addEventListener("click", () => {

        // alert("Ejecutando script...");

        exec(`"/usr/local/bin/node" "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/js/readExcel.js"`, (error, stdout, stderr) => {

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

function ejecutarOptimizador(csInterface) {
    const scriptPath = "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/jsx/RMC-Optimizador.jsx";

    csInterface.evalScript(`$.evalFile("${scriptPath}")`, (result) => {
        // Verificamos si el resultado contiene la palabra SUCCESS
        if (result && result.indexOf("SUCCESS") !== -1) {
            const data = result.split("|");
            const info = {
                talla: data[1],
                estilo: data[2],
                cantidad: data[3]
            };

            const fs = require("fs");
            const jsonPath = "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/output.json";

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
    const fs = require("fs");

    const scriptPath = "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/jsx/components/extraerMuestrasActual.jsx";
    const muestrasPath = "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/testing/muestras.json";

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

        const fs = require("fs");

        const jsonPath = "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/output.json";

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
