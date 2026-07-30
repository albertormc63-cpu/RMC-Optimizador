const { execSync } = require("child_process");
const XLSX = require("xlsx");
const fs = require("fs");
const path = require("path");

const PANEL_ROOT = path.resolve(__dirname, "..");
const outputPath = path.join(PANEL_ROOT, "maquetas.json");

const SEARCH_ROOTS = [
  "/Volumes/Fullsize/New Art"
];

if (process.env.RMC_MAQUETAS_INCLUDE_TO_PRINT === "1") {
  SEARCH_ROOTS.push("/Volumes/Fullsize/TO PRINT");
}

const SIZE_TOKENS = [
  "XSM", "XS", "SML", "SM", "MED", "MD", "LGE", "LG", "XLG", "XL",
  "2XL", "2X", "3XL", "3X", "4XL", "4X", "S/M", "SM/MD", "SM-MD",
  "LXL", "LG/XL", "LG-XL", "2X3", "2X/3X", "2X-3X"
];

const HEADER_ALIASES = {
  tela: ["tela"],
  wo: ["wo", "wo#"],
  style: ["estilo", "style"],
  art: ["art"],
  roster: ["roster"],
  pcs: ["pcs", "piezas"],
  divReq: ["divreq", "div req"],
  emb: ["emb", "embarque", "fecha embarque"]
};

const REQUIRED_HEADER_FIELDS = ["wo", "style", "roster", "pcs", "emb"];

function quoteAppleScript(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function selectExcelFile() {
  const prompt = quoteAppleScript("Selecciona la lista diaria para maquetas");
  const script = [
    "osascript",
    "-e",
    `'POSIX path of (choose file with prompt "${prompt}" of type {"org.openxmlformats.spreadsheetml.sheet", "com.microsoft.excel.xls"})'`
  ].join(" ");

  return execSync(script).toString().trim();
}

function normalizeHeader(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function findHeaderRow(data) {
  const maxRows = Math.min(data.length, 25);

  for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
    const row = data[rowIndex] || [];
    const normalized = row.map(normalizeHeader);
    const indexes = {};

    Object.keys(HEADER_ALIASES).forEach((field) => {
      indexes[field] = -1;

      for (let aliasIndex = 0; aliasIndex < HEADER_ALIASES[field].length; aliasIndex++) {
        const alias = HEADER_ALIASES[field][aliasIndex];
        const found = normalized.indexOf(alias);

        if (found !== -1) {
          indexes[field] = found;
          break;
        }
      }
    });

    if (REQUIRED_HEADER_FIELDS.every((field) => indexes[field] !== -1)) {
      return { rowIndex, indexes };
    }
  }

  throw new Error("No se encontraron encabezados WO#, Estilo, Roster, Pcs y Emb en las primeras 25 filas.");
}

function cleanText(value) {
  return String(value == null ? "" : value).trim();
}

function cleanNumberLike(value) {
  if (value == null || value === "") {
    return "";
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }

  return cleanText(value);
}

function excelSerialToDate(serial) {
  if (typeof serial !== "number" || !Number.isFinite(serial)) {
    return null;
  }

  const utc = Math.round((serial - 25569) * 86400 * 1000);
  return new Date(utc);
}

function formatDateDMY(date) {
  if (!date) {
    return "";
  }

  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const year = String(date.getUTCFullYear());

  return `${day}/${month}/${year}`;
}

function parseEmb(value, cell) {
  if (cell && cell.w) {
    return {
      raw: value,
      text: localizeDateText(cleanText(cell.w))
    };
  }

  const date = excelSerialToDate(value);

  if (date) {
    return {
      raw: value,
      text: formatDateDMY(date)
    };
  }

  return {
    raw: value,
    text: cleanText(value)
  };
}

function getOptionalCell(row, index) {
  return index === -1 ? "" : row[index];
}

function findCodigoOperativo(row, headerIndexes) {
  const start = headerIndexes.emb === -1 ? 0 : headerIndexes.emb + 1;

  for (let i = start; i < row.length; i++) {
    const value = cleanText(row[i]);

    if (value) {
      return value;
    }
  }

  return "";
}

function deriveStyleBase(style) {
  const value = cleanText(style).toUpperCase();
  const match = value.match(/^([A-Z]+[0-9]+)[A-Z]$/);

  return match ? match[1] : value;
}

function localizeDateText(value) {
  const monthMap = {
    jan: "Ene",
    january: "Ene",
    feb: "Feb",
    february: "Feb",
    mar: "Mar",
    march: "Mar",
    apr: "Abr",
    april: "Abr",
    may: "May",
    jun: "Jun",
    june: "Jun",
    jul: "Jul",
    july: "Jul",
    aug: "Ago",
    august: "Ago",
    sep: "Sep",
    sept: "Sep",
    september: "Sep",
    oct: "Oct",
    october: "Oct",
    nov: "Nov",
    november: "Nov",
    dec: "Dic",
    december: "Dic"
  };

  return String(value).replace(/[A-Za-z]+/g, (match) => {
    const translated = monthMap[match.toLowerCase()];
    return translated || match;
  });
}

function normalizeSearchText(value) {
  return cleanText(value)
    .toUpperCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function hasSizeToken(fileName) {
  const normalized = normalizeSearchText(fileName);

  return SIZE_TOKENS.some((token) => {
    const tokenText = normalizeSearchText(token).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|\\s)${tokenText}(\\s|$)`).test(normalized);
  });
}

function walkForFolders(rootPath, matcher, maxDepth) {
  const matches = [];

  function walk(currentPath, depth) {
    if (depth > maxDepth) {
      return;
    }

    let entries;
    try {
      entries = fs.readdirSync(currentPath, { withFileTypes: true });
    } catch (error) {
      return;
    }

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];

      if (!entry.isDirectory()) {
        continue;
      }

      const fullPath = path.join(currentPath, entry.name);

      if (matcher(entry.name, fullPath)) {
        matches.push(fullPath);
      }

      if (matches.length >= 20) {
        return;
      }

      walk(fullPath, depth + 1);

      if (matches.length >= 20) {
        return;
      }
    }
  }

  walk(rootPath, 0);
  return matches;
}

function findFoldersForItem(item, cache) {
  const cacheKey = `${item.roster}|${item.style}`;

  if (cache[cacheKey]) {
    return cache[cacheKey];
  }

  const rosterToken = normalizeSearchText(item.roster);
  const styleBaseToken = normalizeSearchText(item.styleBase);
  const styleToken = normalizeSearchText(item.style);
  const found = [];

  for (let rootIndex = 0; rootIndex < SEARCH_ROOTS.length; rootIndex++) {
    const rootPath = SEARCH_ROOTS[rootIndex];

    if (!fs.existsSync(rootPath)) {
      continue;
    }

    const maxDepth = rootPath.indexOf("/TO PRINT") !== -1 ? 4 : 2;
    const rootMatches = walkForFolders(
      rootPath,
      (folderName) => {
        const name = normalizeSearchText(folderName);
        return (
          name.indexOf(rosterToken) !== -1 &&
          (name.indexOf(styleBaseToken) !== -1 || name.indexOf(styleToken) !== -1)
        );
      },
      maxDepth
    );

    rootMatches.forEach((folderPath) => {
      const name = normalizeSearchText(path.basename(folderPath));
      let score = 0;

      if (name.indexOf(styleToken) !== -1) {
        score += 20;
      }

      if (name.indexOf(styleBaseToken) !== -1) {
        score += 10;
      }

      found.push({
        root: rootPath,
        path: folderPath,
        location: rootPath.indexOf("/TO PRINT") !== -1 ? "TO_PRINT" : "NEW_ART",
        score
      });
    });

    if (found.length > 0 && rootPath.indexOf("/New Art") !== -1) {
      break;
    }
  }

  cache[cacheKey] = found;
  return found;
}

function scorePdfCandidate(fileName, item) {
  const normalized = normalizeSearchText(fileName);
  const rosterToken = normalizeSearchText(item.roster);
  const styleBaseToken = normalizeSearchText(item.styleBase);
  const styleToken = normalizeSearchText(item.style);

  if (normalized.indexOf(rosterToken) === -1) {
    return -1;
  }

  if (hasSizeToken(fileName)) {
    return -1;
  }

  let score = 0;

  if (normalized.endsWith(styleBaseToken)) {
    score += 50;
  }

  if (normalized.endsWith(styleToken)) {
    score += 45;
  }

  if (normalized.indexOf(styleBaseToken) !== -1) {
    score += 20;
  }

  if (normalized.indexOf(styleToken) !== -1) {
    score += 15;
  }

  return score;
}

function findBaseMockup(folderPath, item) {
  let entries;
  try {
    entries = fs.readdirSync(folderPath, { withFileTypes: true });
  } catch (error) {
    return { mockupPath: "", candidates: [] };
  }

  const candidates = entries
    .filter((entry) => entry.isFile() && /\.pdf$/i.test(entry.name))
    .map((entry) => ({
      fileName: entry.name,
      path: path.join(folderPath, entry.name),
      score: scorePdfCandidate(entry.name, item)
    }))
    .filter((candidate) => candidate.score >= 0)
    .sort((a, b) => b.score - a.score || a.fileName.localeCompare(b.fileName));

  return {
    mockupPath: candidates.length > 0 ? candidates[0].path : "",
    candidates
  };
}

function resolveItemPaths(item, folderCache) {
  const folders = findFoldersForItem(item, folderCache);

  if (folders.length === 0) {
    return {
      status: "CARPETA_NO_ENCONTRADA",
      folderPath: "",
      folderLocation: "",
      mockupPath: "",
      pdfCandidates: []
    };
  }

  const sortedFolders = folders.slice().sort((a, b) => {
    if (a.location !== b.location) {
      return a.location === "NEW_ART" ? -1 : 1;
    }

    return b.score - a.score || a.path.length - b.path.length;
  });

  for (let i = 0; i < sortedFolders.length; i++) {
    const folder = sortedFolders[i];
    const mockup = findBaseMockup(folder.path, item);

    if (mockup.mockupPath) {
      return {
        status: "MAQUETA_ENCONTRADA",
        folderPath: folder.path,
        folderLocation: folder.location,
        mockupPath: mockup.mockupPath,
        pdfCandidates: mockup.candidates.map((candidate) => candidate.path)
      };
    }
  }

  return {
    status: "PDF_BASE_NO_ENCONTRADO",
    folderPath: sortedFolders[0].path,
    folderLocation: sortedFolders[0].location,
    mockupPath: "",
    pdfCandidates: []
  };
}

function readDailyList(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const sheetRange = XLSX.utils.decode_range(sheet["!ref"] || "A1:A1");
  const data = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: ""
  });

  const header = findHeaderRow(data);
  const rows = data.slice(header.rowIndex + 1);
  const folderCache = {};

  const items = rows
    .map((row, index) => {
      const style = cleanText(row[header.indexes.style]).toUpperCase();
      const roster = cleanText(row[header.indexes.roster]);

      if (!style || !roster) {
        return null;
      }

      const sourceRowIndex = header.rowIndex + index + 1;
      const embCell = sheet[XLSX.utils.encode_cell({
        r: sheetRange.s.r + sourceRowIndex,
        c: sheetRange.s.c + header.indexes.emb
      })];
      const emb = parseEmb(row[header.indexes.emb], embCell);
      const base = {
        rowNumber: sourceRowIndex + 1,
        tela: cleanText(getOptionalCell(row, header.indexes.tela)),
        wo: cleanNumberLike(row[header.indexes.wo]),
        style,
        styleBase: deriveStyleBase(style),
        art: cleanText(getOptionalCell(row, header.indexes.art)),
        roster,
        pcs: cleanNumberLike(row[header.indexes.pcs]),
        divReq: cleanText(getOptionalCell(row, header.indexes.divReq)),
        emb: emb.text,
        embRaw: emb.raw,
        codigoOperativo: findCodigoOperativo(row, header.indexes),
        cliente: style.charAt(0) === "T" ? "27 Sports" : "PENDIENTE_DE_VALIDAR"
      };

      const paths = resolveItemPaths(base, folderCache);
      return Object.assign(base, paths);
    })
    .filter(Boolean);

  const found = items.filter((item) => item.status === "MAQUETA_ENCONTRADA").length;

  return {
    sourceExcel: filePath,
    sourceSheet: sheetName,
    generatedAt: new Date().toISOString(),
    searchRoots: SEARCH_ROOTS,
    totalRows: rows.length,
    totalItems: items.length,
    found,
    missing: items.length - found,
    items
  };
}

function main() {
  let filePath = process.argv[2];

  if (!filePath) {
    try {
      filePath = selectExcelFile();
    } catch (error) {
      console.log("CANCELLED");
      return;
    }
  }

  if (!/\.xlsx?$/i.test(filePath)) {
    console.error("Error: El archivo seleccionado no tiene una extension de Excel valida.");
    process.exit(1);
  }

  const result = readDailyList(filePath);
  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));

  console.log(`MAQUETAS_JSON:${outputPath}`);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error("Error al procesar la lista de maquetas:", error.message);
    process.exit(1);
  }
}
