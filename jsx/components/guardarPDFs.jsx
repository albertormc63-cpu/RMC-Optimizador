function guardarPDFs(filtered, config) {
    var doc = app.activeDocument;

    // Guardar el nombre/ruta base una sola vez.
    // Ya NO cerramos/reabrimos el documento en cada iteración.
    var tiempoCache = rmcTiempoInicio();
    var cache = cachearDocumento(doc);
    rmcTiempoFin("cachearDocumento (" + doc.textFrames.length + " textos)", tiempoCache);

    if (debeBuscarZonasSafe(cache, filtered)) {
        var tiempoZonas = rmcTiempoInicio();
        cache.zonasSafe = cachearZonasSafe(doc);
        rmcTiempoFin("cachearZonasSafe (" + doc.pageItems.length + " objetos)", tiempoZonas);
    } else {
        rmcTiempoMensaje("cachearZonasSafe omitido");
    }

    var contextoGuardado = {
        nombreOriginal: doc.name.replace(/\.pdf$/i, ""),
        carpeta: doc.path,
        archivoOriginal: new File(doc.fullName.fsName)
    };

    for (var j = 0; j < filtered.length; j++) {
        var tiempoPieza = rmcTiempoInicio();

        var numeroNuevo = filtered[j].player;

        var nombreFirst = textoSeguro(filtered[j].firstName);
        var nombreLast = textoSeguro(filtered[j].lastName);
        var nombreNuevo = (
            nombreFirst + " " + nombreLast
        ).replace(/^\s+|\s+$/g, "");

        var positionNueva = textoSeguro(filtered[j].position);

        // 🔥 REEMPLAZAR TEXTOS
        var tiempoReemplazar = rmcTiempoInicio();
        reemplazarTextos(cache, numeroNuevo, nombreFirst, nombreLast, nombreNuevo, positionNueva, config);
        rmcTiempoFin("pieza " + (j + 1) + "/" + filtered.length + " reemplazarTextos", tiempoReemplazar);

        // 🔥 GUARDAR
        var tiempoGuardar = rmcTiempoInicio();
        guardarArchivo(doc, numeroNuevo, nombreNuevo, contextoGuardado);
        rmcTiempoFin("pieza " + (j + 1) + "/" + filtered.length + " guardarArchivo", tiempoGuardar);

        // 🔥 REINICIAR
        // Restauramos placeholders en memoria sin cerrar/reabrir Illustrator.
        var tiempoRestaurar = rmcTiempoInicio();
        restaurarTextos(cache);
        rmcTiempoFin("pieza " + (j + 1) + "/" + filtered.length + " restaurarTextos", tiempoRestaurar);
        rmcTiempoFin("pieza " + (j + 1) + "/" + filtered.length + " total", tiempoPieza);
    }

    // 🔥 CIERRE SEGURO FINAL
    // saveAs() deja activo el último PDF guardado.
    // Como ya restauramos placeholders, cerramos ese documento SIN guardar
    // y reabrimos una sola vez el archivo original para evitar pisar el último PDF.
    var tiempoCierre = rmcTiempoInicio();
    cerrarTrabajoYReabrirOriginal(doc, contextoGuardado);
    rmcTiempoFin("cerrar/reabrir original", tiempoCierre);
}

function rmcTiempoInicio() {
    if (typeof rmcAhora == "function") {
        return rmcAhora();
    }

    return 0;
}

function rmcTiempoFin(label, inicio) {
    if (typeof rmcTiempo == "function" && inicio !== 0) {
        rmcTiempo(label, inicio);
    }
}

function rmcTiempoMensaje(label) {
    if (typeof RMC_TIMINGS != "undefined") {
        RMC_TIMINGS.push(label);
    }
}

function cachearDocumento(doc) {
    // Cachear referencias evita recorrer todo Illustrator en cada jugador.
    var cache = {
        doc: doc,
        zonasSafe: null,
        numero: [],
        first: [],
        last: [],
        name: [],
        position: [],
        originales: [],
        zonasSafeAlertado: false
    };

    for (var k = 0; k < doc.textFrames.length; k++) {
        var tf = doc.textFrames[k];
        var registro = {
            tf: tf,
            contents: tf.contents,
            horizontalScale: tf.textRange.characterAttributes.horizontalScale,
            verticalScale: tf.textRange.characterAttributes.verticalScale
        };

        // NUMERO
        if (tf.contents == "27") {
            cache.numero.push(registro);
            cache.originales.push(registro);

        /////CAMBIO DE FIRST
        } else if (tf.contents == "FIRST") {
            cache.first.push(registro);
            cache.originales.push(registro);

        /////CAMBIO DE LAST
        } else if (tf.contents == "LAST") {
            cache.last.push(registro);
            cache.originales.push(registro);

        // NAME
        } else if (tf.contents == "NAME") {
            cache.name.push(registro);
            cache.originales.push(registro);

        // POSITION
        } else if (tf.contents == "ATT" || tf.contents == "ATT ") {
            cache.position.push(registro);
            cache.originales.push(registro);
        }
    }

    return cache;
}

function debeBuscarZonasSafe(cache, filtered) {
    var plantillaUsaNombre = cache.name.length > 0 || cache.first.length > 0 || cache.last.length > 0;
    if (!plantillaUsaNombre) {
        return false;
    }

    for (var i = 0; i < filtered.length; i++) {
        var first = textoSeguro(filtered[i].firstName);
        var last = textoSeguro(filtered[i].lastName);
        var completo = (first + " " + last).replace(/^\s+|\s+$/g, "");

        if (first != "" || last != "" || completo != "") {
            return true;
        }
    }

    return false;
}

function cachearZonasSafe(doc) {
    // ZONASAFE general funciona como fallback para plantillas actuales.
    // ZONASAFE_NAME / ZONASAFE_FIRST / ZONASAFE_LAST permiten zonas específicas.
    var zonas = {
        NAME: null,
        FIRST: null,
        LAST: null,
        GENERAL: null
    };

    for (var i = 0; i < doc.pageItems.length; i++) {
        var item = doc.pageItems[i];

        if (item.name == "ZONASAFE") {
            zonas.GENERAL = item;
        } else if (item.name == "ZONASAFE_NAME") {
            zonas.NAME = item;
        } else if (item.name == "ZONASAFE_FIRST") {
            zonas.FIRST = item;
        } else if (item.name == "ZONASAFE_LAST") {
            zonas.LAST = item;
        }
    }

    return zonas;
}

function reemplazarTextos(cache, numeroNuevo, nombreFirst, nombreLast, nombreNuevo, positionNueva, config) {
    // NUMERO
    aplicarContenido(cache.numero, (numeroNuevo != null && numeroNuevo !== "") ? numeroNuevo : " ");

    /////CAMBIO DE FIRST
    aplicarContenido(cache.first, nombreFirst != "" ? nombreFirst : " ");

    for (var f = 0; f < cache.first.length; f++) {
        if (nombreFirst != "") {
            ajustarNombre(cache.first[f].tf, cache, config, "FIRST");
            // ajustarNombre(tf, doc, config);
        }
    }

    /////CAMBIO DE LAST
    aplicarContenido(cache.last, nombreLast != "" ? nombreLast : " ");

    for (var l = 0; l < cache.last.length; l++) {
        if (nombreLast != "") {
            ajustarNombre(cache.last[l].tf, cache, config, "LAST");
            // ajustarNombre(tf, doc, config);
        }
    }

    // POSITION
    aplicarContenido(cache.position, positionNueva != "" && positionNueva != null ? positionNueva : " ");

    // NAME
    aplicarContenido(cache.name, nombreNuevo != "" ? nombreNuevo : " ");

    for (var i = 0; i < cache.name.length; i++) {
        if (nombreNuevo != "") {
            ajustarNombre(cache.name[i].tf, cache, config, "NAME");
            // ajustarNombre(tf, doc, config);
        }
    }
}

function aplicarContenido(registros, contenido) {
    for (var i = 0; i < registros.length; i++) {
        registros[i].tf.contents = contenido;
    }
}

function textoSeguro(valor) {
    return (valor != null) ? String(valor) : "";
}

function restaurarTextos(cache) {
    // Devolver la plantilla a sus placeholders originales para la siguiente pieza.
    for (var i = 0; i < cache.originales.length; i++) {
        var registro = cache.originales[i];
        registro.tf.contents = registro.contents;
        registro.tf.textRange.characterAttributes.horizontalScale = registro.horizontalScale;
        registro.tf.textRange.characterAttributes.verticalScale = registro.verticalScale;
    }
}

function ajustarNombre(tf, cache, config, tipoZona) {

    // 🔥 Reset base
    var escalaBase = config.advanced ? config.scale : 100;
    tf.textRange.characterAttributes.horizontalScale = escalaBase;

    var maxWidth = obtenerAnchoZonaSafe(cache, tipoZona);
    var maxHeight = obtenerAltoZonaSafe(cache, tipoZona);

    var buffer = 0.99;

    app.redraw();

    // 🔥 ORIENTACIÓN
    if (config.orientation == "Vertical") {

        if (maxHeight != null) {

            var alto = tf.height;

            if (alto > maxHeight) {
                // alert("⚠️ El texto es demasiado alto para la zona segura, se ajustará automáticamente.");
                var escala = escalaBase * (maxHeight / alto) * buffer;
                tf.textRange.characterAttributes.horizontalScale = escala;
                app.redraw();
            }

        } else {
            alertarZonaSafeFaltante(cache);
        }
    } else {

        if (maxWidth != null) {
            var ancho = tf.width;
            if (ancho > maxWidth) {
                var escala = escalaBase * (maxWidth / ancho) * buffer;
                tf.textRange.characterAttributes.horizontalScale = escala;
                app.redraw();
            }

        } else {
            alertarZonaSafeFaltante(cache);
        }
    }
}

function alertarZonaSafeFaltante(cache) {
    if (!cache.zonasSafeAlertado) {
        alert("⚠️ No se encontró ZONASAFE del texto, agrega un rectángulo con ese nombre para ajustar el tamaño del texto automáticamente.");
        cache.zonasSafeAlertado = true;
    }
}

function guardarArchivo(doc, numeroNuevo, nombreNuevo, contextoGuardado) {
    var tiempoNombre = rmcTiempoInicio();

    // Generar el nombre base
    var nombreOriginal = contextoGuardado.nombreOriginal;

    var nombreGuardar;

    if (numeroNuevo != null && numeroNuevo !== "") {
        nombreGuardar = nombreOriginal + " " + numeroNuevo + ".pdf";
    } 
    else if (nombreNuevo) {
        nombreGuardar = nombreOriginal + " " + nombreNuevo + ".pdf";
    }
    else {
        nombreGuardar = nombreOriginal + " SIN_DATOS.pdf";
    }

    var destino = new File(contextoGuardado.carpeta + "/" + nombreGuardar);

    // 🔥 TU lógica original, manteniendo soporte para duplicados
    if (destino.exists) {

        if (nombreNuevo != "") {
            nombreGuardar = nombreOriginal + " " + numeroNuevo + " " + nombreNuevo + ".pdf";
        } else {
            nombreGuardar = nombreOriginal + " " + numeroNuevo + " DUP.pdf";
        }

        destino = new File(contextoGuardado.carpeta + "/" + nombreGuardar);
    }

    var nombreSinExtension = nombreGuardar.replace(/\.pdf$/i, "");
    var contador = 1;

    while (destino.exists) {
        nombreGuardar = nombreSinExtension + " (" + contador + ").pdf";
        destino = new File(contextoGuardado.carpeta + "/" + nombreGuardar);
        contador++;
    }
    rmcTiempoFin("verificar nombre PDF", tiempoNombre);

    var opciones = new PDFSaveOptions();
    var tiempoSaveAs = rmcTiempoInicio();
    doc.saveAs(destino, opciones);
    rmcTiempoFin("saveAs PDF", tiempoSaveAs);
}

function cerrarTrabajoYReabrirOriginal(doc, contextoGuardado) {
    if (contextoGuardado.archivoOriginal.exists) {
        doc.close(SaveOptions.DONOTSAVECHANGES);
        app.open(contextoGuardado.archivoOriginal);
    } else {
        alert("⚠️ No se pudo reabrir el archivo original:\n" + contextoGuardado.archivoOriginal.fsName);
    }
}

function obtenerZonaSafe(cache, tipoZona) {
    if (!cache.zonasSafe) {
        return null;
    }

    if (tipoZona == "NAME" && cache.zonasSafe.NAME) {
        return cache.zonasSafe.NAME;
    }

    if (tipoZona == "FIRST" && cache.zonasSafe.FIRST) {
        return cache.zonasSafe.FIRST;
    }

    if (tipoZona == "LAST" && cache.zonasSafe.LAST) {
        return cache.zonasSafe.LAST;
    }

    return cache.zonasSafe.GENERAL;
}

function obtenerAnchoZonaSafe(cache, tipoZona) {
    var zonaSafe = obtenerZonaSafe(cache, tipoZona);
    return zonaSafe ? zonaSafe.width : null; // 👈 ya está en pulgadas si tu doc está en pulgadas
}

function obtenerAltoZonaSafe(cache, tipoZona) {
    var zonaSafe = obtenerZonaSafe(cache, tipoZona);
    return zonaSafe ? zonaSafe.height : null; // 👈 ya está en pulgadas si tu doc está en pulgadas
}
