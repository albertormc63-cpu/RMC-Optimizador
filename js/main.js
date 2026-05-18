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

    const scriptPath = '/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/jsx/RMC-Optimizador.jsx';
    
    // csInterface.evalScript(comando, callback)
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
                    if (p.size === info.talla && p.variant === info.estilo) {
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
    });

    // Click en "Validar muestras"
    document.getElementById("btnValidarMuestras").addEventListener("click", () => {
        const fs = require("fs");

        const scriptPath = "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/jsx/components/extraerMuestrasActual.jsx";
        const muestrasPath = "/Users/rmlsub1/Library/Application Support/Adobe/CEP/extensions/RMC_PANEL/testing/muestras.json";

        if (!fs.existsSync(muestrasPath)) {
            console.error("No existe muestras.json en: " + muestrasPath);
            return;
        }

        let masterData;

        try {
            masterData = JSON.parse(fs.readFileSync(muestrasPath, "utf8"));
        } catch (error) {
            console.error("No se pudo leer muestras.json: " + error.message);
            return;
        }

        if (!masterData.swatches || !Array.isArray(masterData.swatches)) {
            console.error("muestras.json no tiene una lista swatches valida.");
            return;
        }

        const masterList = masterData.swatches
            .map(s => s.name)
            .filter(Boolean);

        csInterface.evalScript(`$.evalFile("${scriptPath}")`, (result) => {
            if (result === "NO_DOCUMENT") {
                console.error("No hay ningun documento abierto en Illustrator.");
                return;
            }

            if (!result || result === "undefined") {
                console.error("No se pudieron extraer las muestras del documento actual.");
                return;
            }

            const docSwatches = result.split("|").filter(Boolean);
            const coinciden = [];
            const noCoinciden = [];

            docSwatches.forEach(name => {
                if (masterList.indexOf(name) !== -1) {
                    coinciden.push(name);
                } else {
                    noCoinciden.push(name);
                }
            });

            console.log("MUESTRAS QUE COINCIDEN:");
            coinciden.forEach(name => console.log("  - " + name));

            console.warn("MUESTRAS QUE NO COINCIDEN:");
            noCoinciden.forEach(name => console.warn("  - " + name));

            console.log("Resumen: " + coinciden.length + " coinciden / " + noCoinciden.length + " no coinciden");
        });
    });

    // Click en "Limpiar Consola"
    document.getElementById("btnClearLog").addEventListener("click", () => {
        resetPanel(); // Limpiamos el panel también
        document.getElementById("terminal").innerHTML = "";
        // Opcional: poner un mensaje de que se limpió/*  */
        // logger("Consola limpia", "info");
    });

});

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

// Función para poner todo en "Por defecto"
function resetPanel() {
    document.getElementById("rosterName").textContent = "Sin cargar";
    document.getElementById("totalPieces").textContent = "0";
    // Si tienes una tabla de jugadores, también deberías limpiarla aquí
}
