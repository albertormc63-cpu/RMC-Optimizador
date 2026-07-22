const fs = require("fs");
const path = require("path");
const { PDFDocument, rgb } = require("pdf-lib");
const fontkit = require("@pdf-lib/fontkit");

const PANEL_ROOT = path.resolve(__dirname, "..");
const maquetasJsonPath = path.join(PANEL_ROOT, "maquetas.json");

const INCH = 72;
const OUTPUT_FOLDER_NAME = "_MAQUETAS_GENERADAS";
const OUTPUT_ROOT_OVERRIDE = process.env.RMC_MAQUETAS_OUTPUT_ROOT || "";

const FONT_PATHS = [
  path.join(PANEL_ROOT, "assets", "fonts", "Aldrich-Regular.ttf"),
  "/Users/rmlsub1/Library/Fonts/Aldrich-Regular.ttf",
  "/Library/Fonts/Aldrich-Regular.ttf"
];

const LAYOUT = {
  rect: {
    x: 3.07 * INCH,
    y: 10.35 * INCH,
    width: 5.3 * INCH,
    height: 0.4 * INCH
  },
  textY: 10.47 * INCH,
  fontSize: 16,
  emb: {
    x: 3.20 * INCH,
    color: hexToRgb("#174188")
  },
  wo: {
    x: 4.55 * INCH,
    color: hexToRgb("#000000")
  },
  style: {
    x: 6.36 * INCH,
    color: hexToRgb("#000000")
  },
  pcs: {
    x: 7.63 * INCH,
    color: hexToRgb("#000000")
  },
  rectFill: hexToRgb("#9d9d9c")
};

function hexToRgb(hex) {
  const normalized = String(hex).replace("#", "");
  const value = parseInt(normalized, 16);

  return rgb(
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255
  );
}

function findFontPath() {
  for (let i = 0; i < FONT_PATHS.length; i++) {
    if (fs.existsSync(FONT_PATHS[i])) {
      return FONT_PATHS[i];
    }
  }

  return "";
}

function sanitizeFilePart(value) {
  return String(value == null ? "" : value)
    .trim()
    .replace(/[\/\\:*?"<>|]/g, "-")
    .replace(/\s+/g, " ");
}

function outputPathForItem(item) {
  const folderPath = item.folderPath || path.dirname(item.mockupPath);
  const outputDir = OUTPUT_ROOT_OVERRIDE
    ? path.join(OUTPUT_ROOT_OVERRIDE, sanitizeFilePart(path.basename(folderPath)))
    : path.join(folderPath, OUTPUT_FOLDER_NAME);
  const fileName = [
    sanitizeFilePart(item.roster),
    sanitizeFilePart(item.style),
    "WO" + sanitizeFilePart(item.wo),
    "maqueta.pdf"
  ].filter(Boolean).join(" ");

  return path.join(outputDir, fileName);
}

function ensureOutputDir(outputPath) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
}

function textOrBlank(value) {
  return String(value == null ? "" : value).trim();
}

function drawMaquetaData(page, font, item) {
  page.drawRectangle({
    x: LAYOUT.rect.x,
    y: LAYOUT.rect.y,
    width: LAYOUT.rect.width,
    height: LAYOUT.rect.height,
    color: LAYOUT.rectFill
  });

  page.drawText(textOrBlank(item.emb), {
    x: LAYOUT.emb.x,
    y: LAYOUT.textY,
    size: LAYOUT.fontSize,
    font,
    color: LAYOUT.emb.color
  });

  page.drawText("WO#" + textOrBlank(item.wo), {
    x: LAYOUT.wo.x,
    y: LAYOUT.textY,
    size: LAYOUT.fontSize,
    font,
    color: LAYOUT.wo.color
  });

  page.drawText(textOrBlank(item.style), {
    x: LAYOUT.style.x,
    y: LAYOUT.textY,
    size: LAYOUT.fontSize,
    font,
    color: LAYOUT.style.color
  });

  page.drawText(textOrBlank(item.pcs) + "pz", {
    x: LAYOUT.pcs.x,
    y: LAYOUT.textY,
    size: LAYOUT.fontSize,
    font,
    color: LAYOUT.pcs.color
  });
}

async function generateOne(item, fontBytes) {
  if (item.status !== "MAQUETA_ENCONTRADA" || !item.mockupPath) {
    return {
      status: "SIN_MAQUETA_BASE",
      outputPath: "",
      error: ""
    };
  }

  if (!fs.existsSync(item.mockupPath)) {
    return {
      status: "ARCHIVO_BASE_NO_EXISTE",
      outputPath: "",
      error: ""
    };
  }

  const outputPath = outputPathForItem(item);

  if (fs.existsSync(outputPath)) {
    return {
      status: "YA_EXISTE",
      outputPath,
      error: ""
    };
  }

  const pdfBytes = fs.readFileSync(item.mockupPath);
  const pdfDoc = await PDFDocument.load(pdfBytes);
  pdfDoc.registerFontkit(fontkit);

  const font = await pdfDoc.embedFont(fontBytes);
  const pages = pdfDoc.getPages();

  if (pages.length === 0) {
    return {
      status: "PDF_SIN_PAGINAS",
      outputPath: "",
      error: ""
    };
  }

  drawMaquetaData(pages[0], font, item);

  ensureOutputDir(outputPath);
  const outputBytes = await pdfDoc.save();
  fs.writeFileSync(outputPath, outputBytes);

  return {
    status: "GENERADA",
    outputPath,
    error: ""
  };
}

async function main() {
  if (!fs.existsSync(maquetasJsonPath)) {
    throw new Error("No existe maquetas.json. Primero lee una lista diaria.");
  }

  const fontPath = findFontPath();
  if (!fontPath) {
    throw new Error("No se encontro Aldrich-Regular.ttf.");
  }

  const fontBytes = fs.readFileSync(fontPath);
  const data = JSON.parse(fs.readFileSync(maquetasJsonPath, "utf8"));
  const items = Array.isArray(data.items) ? data.items : [];

  const summary = {
    generated: 0,
    existing: 0,
    skipped: 0,
    errors: 0
  };

  for (let i = 0; i < items.length; i++) {
    try {
      const result = await generateOne(items[i], fontBytes);

      items[i].annotatedStatus = result.status;
      items[i].annotatedOutputPath = result.outputPath;
      items[i].annotatedError = result.error;

      if (result.status === "GENERADA") {
        summary.generated++;
      } else if (result.status === "YA_EXISTE") {
        summary.existing++;
      } else {
        summary.skipped++;
      }
    } catch (error) {
      items[i].annotatedStatus = "ERROR";
      items[i].annotatedOutputPath = "";
      items[i].annotatedError = error.message;
      summary.errors++;
    }
  }

  data.annotatedAt = new Date().toISOString();
  data.annotatedFontPath = fontPath;
  data.annotatedLayout = {
    units: "points",
    sourceUnits: "inches",
    rect: LAYOUT.rect,
    textY: LAYOUT.textY,
    fontSize: LAYOUT.fontSize
  };
  data.annotatedSummary = summary;

  fs.writeFileSync(maquetasJsonPath, JSON.stringify(data, null, 2));

  console.log(`MAQUETAS_GENERADAS:${JSON.stringify(summary)}`);
}

main().catch((error) => {
  console.error("Error al generar maquetas anotadas:", error.message);
  process.exit(1);
});
