//Creado por Jose Alberto Villarreal - RMC Linares 2026
#include "components/dropdowns.jsx"
#include "components/leerJson.jsx"
#include "components/guardarPDFs.jsx"

var RMC_TIMINGS = [];

function rmcAhora() {
    return new Date().getTime();
}

function rmcFormatoTiempo(ms) {
    return (ms / 1000).toFixed(3) + "s";
}

function rmcTiempo(label, inicio) {
    RMC_TIMINGS.push(label + ": " + rmcFormatoTiempo(rmcAhora() - inicio));
}

function rmcReporteTiempos() {
    return RMC_TIMINGS.join(";");
}

function main() {
    var tiempoScript = rmcAhora();
    var outputJsonPath = $.global.RMC_OUTPUT_JSON_PATH;

    var config = flujoControlado();
    if (config == null) {
        return "CANCELLED"; // El usuario cerró el diálogo inicial
    }
    rmcTiempo("dialogo talla/style", tiempoScript);

    var tiempoJson = rmcAhora();
    var filtered = procesarJSON(config.size, config.style, config.nombreArchivo, outputJsonPath);
    
    if (filtered === 0){
        return "CANCELLED"; // El usuario decidió no repetir
    }

    // IMPORTANTE: procesarJSON debe devolver [] si el roster no coincide
    if (filtered.length === 0) {
        return "ROSTER_ERROR"; 
    }
    rmcTiempo("validacion roster/json", tiempoJson);

    var tiempoGuardar = rmcAhora();
    guardarPDFs(filtered, config);
    rmcTiempo("guardarPDFs total", tiempoGuardar);

    // Construimos el string: STATUS|TALLA|ESTILO|CANTIDAD|ARCHIVO
    // Usamos "|" como separador porque es raro encontrarlo en nombres de archivos
    var resumen = [
        "SUCCESS",
        config.size,
        config.style,
        filtered.length,
        config.nombreArchivo,
        "TIMINGS:" + rmcReporteTiempos()
    ];
    // app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);

    return resumen.join("|");
}

// Ejecutamos la función para que evalScript reciba el return
main();
