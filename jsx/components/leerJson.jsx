function procesarJSON(targetSize, targetStyle, nombreArchivo, outputJsonPath) {
    // Ruta del JSON generado por Node.js.
    // main.js la calcula desde la carpeta del panel para que funcione en otra computadora.
    if (!outputJsonPath) {
        alert("No se recibió la ruta de output.json desde el panel.");
        return [];
    }

    var file = new File(outputJsonPath);
    
    if (!file.exists) {
        alert("No se encontró el archivo JSON.");
        return [];
    }

    file.open("r");
    var content = file.read();
    file.close();

    // Usamos eval porque ExtendScript a veces no tiene JSON.parse nativo
    var rootData = eval("(" + content + ")");
    var players = rootData.players;

    // --- VALIDACIÓN DE ROSTER ---
    // Extraemos solo el número inicial (ej: "77535-26") de ambos lados
    var idRosterJSON = rootData.roster.match(/^[\d-]+/);
    var idRosterDoc  = nombreArchivo.match(/^[\d-]+/);

    // Convertimos a string y validamos que existan
    var strJSON = idRosterJSON ? idRosterJSON[0] : "No encontrado en JSON";
    var strDoc  = idRosterDoc ? idRosterDoc[0] : "No encontrado en Archivo";

    if (strJSON !== strDoc) {
        alert("❌ ERROR DE ROSTER\n\n" +
              "El archivo abierto no coincide con el Excel.\n\n" +
              "Roster en Excel: " + strJSON + "\n" +
              "Roster en Illustrator: " + strDoc);
        return []; // Detenemos el proceso devolviendo un arreglo vacío
    }
    // ----------------------------

    var coincidentes = [];
    var pendientes = [];
    var yaCompletados = 0;
    var targetSizeNormalizado = normalizarSizeRango(targetSize);

    for (var i = 0; i < players.length; i++) {
        if (normalizarSizeRango(players[i].size) == targetSizeNormalizado && players[i].variant == targetStyle) {
            coincidentes.push(players[i]);

            if (players[i].completed === true) {
                yaCompletados++;
            } else {
                pendientes.push(players[i]);
            }
        }
    }

    // Si toda la combinacion ya fue procesada, permitir una reimpresion explicita.
    if (coincidentes.length > 0 && pendientes.length === 0) {
        if (!confirm("⚠️ Esta combinación (" + targetSize + " - " + targetStyle + ") ya aparece como COMPLETADA.\n\n¿Deseas volver a generar los archivos?")) {
            return 0; // El usuario decidió no repetir
        }

        pendientes = coincidentes;
    }

    alert("✅ Roster Validado: " + strJSON + 
          "\nTotal Pzs Excel: " + rootData.totalPieces + 
          "\nYa procesadas en esta combinación: " + yaCompletados +
          "\nPiezas a procesar ahora: " + pendientes.length);

    return pendientes;
}

function normalizarSizeRango(size) {
    var value = String(size).toUpperCase();
    value = value.replace(/\s+/g, "");

    if (value == "S/M" || value == "SM/MD" || value == "SML/MED") {
        return "S/M";
    }

    if (value == "LG/XL" || value == "LGE/XLG" || value == "LG/XLG" || value == "LGE/XL") {
        return "LXL";
    }

    if (value == "2X/3X" || value == "2XL/3XL") {
        return "2X3";
    }

    value = value.replace(/[\/-]/g, "");

    if (value == "SMMD" || value == "SMLMED") {
        return "S/M";
    }

    if (
        value == "LXL" ||
        value == "LGXL" ||
        value == "LGEXLG" ||
        value == "LGXLG" ||
        value == "LGEXL"
    ) {
        return "LXL";
    }

    if (
        value == "2X3" ||
        value == "2X3X" ||
        value == "2XL3XL"
    ) {
        return "2X3";
    }

    if (value == "SM") {
        return "SML";
    }

    if (value == "MD") {
        return "MED";
    }

    if (value == "LG") {
        return "LGE";
    }

    if (value == "XL") {
        return "XLG";
    }

    return value;
}
