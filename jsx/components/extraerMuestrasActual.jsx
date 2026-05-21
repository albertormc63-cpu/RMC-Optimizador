function extraerMuestrasActual() {
    if (!app.documents.length) {
        return "NO_DOCUMENT";
    }

    var doc = app.activeDocument;
    var lista = [];
    var ignorar = {
        "[None]": true,
        "[Registration]": true,
        "[Paper]": true,
        // "[Black]": true,
        "[Ninguno]": true,
        "[Registro]": true,
        "[Papel]": true,
        "[Negro]": true
    };

    for (var i = 0; i < doc.swatches.length; i++) {
        var swatch = doc.swatches[i];

        if (ignorar[swatch.name]) {
            continue;
        }

        var colorType = "";
        var swatchName = swatch.name.toLowerCase();

        try {
            colorType = swatch.color && swatch.color.typename ? swatch.color.typename : "";
        } catch (error) {
            colorType = "";
        }

        if (
            colorType !== "PatternColor" &&
            swatchName.indexOf("pattern") === -1 &&
            swatchName.indexOf("pattren") === -1
        ) {
            lista.push(swatch.name);
        }
    }

    return lista.join("|");
}

extraerMuestrasActual();
