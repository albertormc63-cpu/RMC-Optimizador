const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const XLSX = require("xlsx");

const PANEL_ROOT = path.resolve(__dirname, "..");
const DEFAULT_DB_PATH = "/Users/rmlsub1/Documents/RMC - CEP/RMC_BD/RMC_CEP.sqlite";
const DEFAULT_MAQUETAS_JSON_PATH = path.join(PANEL_ROOT, "maquetas.json");
const NEW_ART_ROOT = "/Volumes/Fullsize/New Art";
const TO_PRINT_ROOT = "/Volumes/Fullsize/TO PRINT";
const INCLUDE_TO_PRINT = process.env.RMC_OPT_INCLUDE_TO_PRINT === "1";

const ROSTER_HEADER_ALIASES = {
  style: ["style", "estilo"],
  color: ["color"],
  qty: ["qty", "quantity", "cantidad", "piezas"],
  size: ["size", "talla"],
  firstName: ["first name", "first", "nombre"],
  lastName: ["last name", "last", "apellido"],
  playerNumber: ["player#", "player", "number", "numero", "#"],
  position: ["position", "posicion", "pos"],
  other: ["other", "otros"]
};

function parseArgs(argv) {
  const args = {
    apply: false,
    dryRun: true,
    dbPath: process.env.RMC_DB_PATH || DEFAULT_DB_PATH,
    maquetasPath: DEFAULT_MAQUETAS_JSON_PATH
  };

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--apply") {
      args.apply = true;
      args.dryRun = false;
    } else if (arg === "--dry-run") {
      args.apply = false;
      args.dryRun = true;
    } else if (arg === "--db" && argv[i + 1]) {
      args.dbPath = argv[++i];
    } else if (arg === "--maquetas" && argv[i + 1]) {
      args.maquetasPath = argv[++i];
    } else {
      throw new Error(`Argumento no reconocido: ${arg}`);
    }
  }

  return args;
}

function cleanText(value) {
  return String(value == null ? "" : value).trim();
}

function normalizeText(value) {
  return cleanText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function normalizeKey(value) {
  return cleanText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "|")
    .replace(/^\|+|\|+$/g, "");
}

function sql(value) {
  if (value === null || value === undefined || value === "") {
    return "NULL";
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return `'${String(value).replace(/'/g, "''")}'`;
}

function sqlJson(value) {
  return sql(JSON.stringify(value));
}

function deriveStyleBase(style) {
  const value = cleanText(style).toUpperCase();
  const match = value.match(/^([A-Z]+[0-9]+)[A-Z]$/);

  return match ? match[1] : value;
}

function deriveStyleCategory(style) {
  const value = cleanText(style).toUpperCase();
  const match = value.match(/^[A-Z]+[0-9]+([A-Z])$/);

  return match ? match[1] : "";
}

function deriveRosterYear(roster) {
  const match = cleanText(roster).match(/-(\d{2})$/);

  if (!match) {
    return null;
  }

  return 2000 + Number(match[1]);
}

function sanitizeFilePart(value) {
  return cleanText(value)
    .replace(/[\/\\:*?"<>|]/g, "-")
    .replace(/\s+/g, " ");
}

function getFolderName(folderPath) {
  return folderPath ? path.basename(folderPath) : "";
}

function parseFolderContext(folderPath, item) {
  const folderName = getFolderName(folderPath);
  const roster = cleanText(item.roster);
  const style = cleanText(item.style).toUpperCase();
  const styleBase = cleanText(item.styleBase || deriveStyleBase(style)).toUpperCase();
  const tokens = folderName.split(/\s+/).filter(Boolean);
  const usableTokens = tokens[0] === roster ? tokens.slice(1) : tokens.slice();
  const styleIndex = usableTokens.findIndex((token) => {
    const normalized = token.toUpperCase();
    return normalized === style || normalized === styleBase || /^[A-Z]+[0-9]+[A-Z]?$/.test(normalized);
  });

  if (styleIndex === -1) {
    return {
      nombrePedido: usableTokens.join(" "),
      subdesign: "",
      descriptor: ""
    };
  }

  const beforeStyle = usableTokens.slice(0, styleIndex);
  const afterStyle = usableTokens.slice(styleIndex + 1);
  let subdesign = "";

  if (afterStyle[0] && /^[0-9]+(?:-[0-9]+)?$/.test(afterStyle[0])) {
    subdesign = afterStyle.shift();
  }

  return {
    nombrePedido: beforeStyle.join(" "),
    subdesign,
    descriptor: afterStyle.join(" ")
  };
}

function folderMatchesItem(folderName, item) {
  const name = normalizeText(folderName);
  const roster = normalizeText(item.roster);
  const style = normalizeText(item.style);
  const styleBase = normalizeText(item.styleBase || deriveStyleBase(item.style));

  return name.includes(roster) && (name.includes(style) || name.includes(styleBase));
}

function findFoldersInRoot(rootPath, item) {
  const matches = [];

  if (!fs.existsSync(rootPath)) {
    return matches;
  }

  let entries;
  try {
    entries = fs.readdirSync(rootPath, { withFileTypes: true });
  } catch (error) {
    return matches;
  }

  entries.forEach((entry) => {
    if (!entry.isDirectory() || entry.name.startsWith(".")) {
      return;
    }

    if (folderMatchesItem(entry.name, item)) {
      matches.push(path.join(rootPath, entry.name));
    }
  });

  return matches;
}

function resolveOrderFolder(item) {
  if (item.folderPath && fs.existsSync(item.folderPath)) {
    return item.folderPath;
  }

  const rosterYear = deriveRosterYear(item.roster);
  const roots = [NEW_ART_ROOT];

  if (INCLUDE_TO_PRINT) {
    roots.push(TO_PRINT_ROOT);

    if (rosterYear) {
      roots.push(path.join(TO_PRINT_ROOT, String(rosterYear)));
    }
  }

  for (let i = 0; i < roots.length; i++) {
    const matches = findFoldersInRoot(roots[i], item);

    if (matches.length > 0) {
      return matches.sort((a, b) => a.length - b.length)[0];
    }
  }

  return item.folderPath || "";
}

function scoreRosterExcel(fileName, item) {
  const name = normalizeText(fileName);
  let score = 0;

  if (!/\.xlsx?$/i.test(fileName) || fileName.startsWith("~$") || fileName.startsWith(".")) {
    return -1;
  }

  if (name.includes(normalizeText(item.roster))) {
    score += 30;
  }

  if (item.wo && name.includes(normalizeText(item.wo))) {
    score += 20;
  }

  if (item.style && name.includes(normalizeText(item.style))) {
    score += 15;
  }

  if (item.styleBase && name.includes(normalizeText(item.styleBase))) {
    score += 10;
  }

  return score;
}

function findRosterExcel(folderPath, item) {
  if (!folderPath || !fs.existsSync(folderPath)) {
    return "";
  }

  let entries;
  try {
    entries = fs.readdirSync(folderPath, { withFileTypes: true });
  } catch (error) {
    return "";
  }

  const candidates = entries
    .filter((entry) => entry.isFile())
    .map((entry) => ({
      path: path.join(folderPath, entry.name),
      score: scoreRosterExcel(entry.name, item)
    }))
    .filter((candidate) => candidate.score >= 0)
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));

  return candidates[0]?.path || "";
}

function findRosterHeaderRow(data) {
  const maxRows = Math.min(data.length, 40);

  for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
    const row = data[rowIndex] || [];
    const normalized = row.map(normalizeText);
    const indexes = {};

    Object.keys(ROSTER_HEADER_ALIASES).forEach((field) => {
      indexes[field] = -1;

      for (let i = 0; i < ROSTER_HEADER_ALIASES[field].length; i++) {
        const found = normalized.indexOf(ROSTER_HEADER_ALIASES[field][i]);

        if (found !== -1) {
          indexes[field] = found;
          break;
        }
      }
    });

    if (
      indexes.style !== -1 &&
      indexes.qty !== -1 &&
      indexes.size !== -1
    ) {
      return { rowIndex, indexes };
    }
  }

  return null;
}

function getCell(row, index) {
  return index === -1 ? "" : row[index];
}

function cleanNumberLike(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }

  return cleanText(value).replace(/\s+/g, "");
}

function parseQty(value) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0 ? Math.round(number) : 1;
}

function readRosterOutputs(rosterExcelPath) {
  if (!rosterExcelPath || !fs.existsSync(rosterExcelPath)) {
    return [];
  }

  const workbook = XLSX.readFile(rosterExcelPath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: ""
  });
  const header = findRosterHeaderRow(data);

  if (!header) {
    return [];
  }

  return data
    .slice(header.rowIndex + 1)
    .map((row, index) => {
      const style = cleanText(getCell(row, header.indexes.style)).toUpperCase();

      if (!style) {
        return null;
      }

      return {
        filaRoster: header.rowIndex + index + 2,
        styleRoster: style,
        color: cleanText(getCell(row, header.indexes.color)),
        qty: parseQty(getCell(row, header.indexes.qty)),
        size: cleanText(getCell(row, header.indexes.size)).toUpperCase(),
        firstName: cleanText(getCell(row, header.indexes.firstName)),
        lastName: cleanText(getCell(row, header.indexes.lastName)),
        playerNumber: cleanNumberLike(getCell(row, header.indexes.playerNumber)),
        position: cleanText(getCell(row, header.indexes.position)),
        other: cleanText(getCell(row, header.indexes.other)),
        raw: row
      };
    })
    .filter(Boolean);
}

function scoreOutputPdf(fileName, output, item) {
  if (!/\.pdf$/i.test(fileName) || fileName.startsWith(".") || fileName.includes("$P1O0")) {
    return -1;
  }

  const name = normalizeText(fileName);
  let score = 0;

  if (name.includes(normalizeText(item.roster))) {
    score += 20;
  }

  if (name.includes(normalizeText(output.styleOutput))) {
    score += 20;
  } else if (name.includes(normalizeText(output.styleBase))) {
    score += 8;
  }

  if (output.size && name.includes(normalizeText(output.size))) {
    score += 20;
  }

  if (output.playerNumber) {
    const playerRe = new RegExp(`(^|\\D)${String(output.playerNumber).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\D|$)`);
    if (playerRe.test(name)) {
      score += 30;
    } else {
      return -1;
    }
  }

  if (!output.playerNumber && output.size && score < 35) {
    return -1;
  }

  return score;
}

function findExistingProductionPdf(folderPath, output, item) {
  if (!folderPath || !fs.existsSync(folderPath)) {
    return "";
  }

  let entries;
  try {
    entries = fs.readdirSync(folderPath, { withFileTypes: true });
  } catch (error) {
    return "";
  }

  const candidates = entries
    .filter((entry) => entry.isFile())
    .map((entry) => ({
      path: path.join(folderPath, entry.name),
      score: scoreOutputPdf(entry.name, output, item)
    }))
    .filter((candidate) => candidate.score >= 0)
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));

  return candidates[0]?.path || "";
}

function buildExpectedFilename(item, context, rosterOutput) {
  const styleOutput = rosterOutput.styleRoster || item.style;
  const parts = [
    item.roster,
    context.nombrePedido,
    styleOutput,
    context.subdesign,
    context.descriptor,
    rosterOutput.size,
    rosterOutput.playerNumber
  ].filter(Boolean);

  return `${parts.map(sanitizeFilePart).join(" ")}.pdf`;
}

function buildTrackingKey(item, context, rosterOutput, expectedFilename) {
  const styleOutput = rosterOutput.styleRoster || item.style;
  const keyParts = [
    item.cliente || "PENDIENTE_DE_VALIDAR",
    item.roster,
    item.wo,
    styleOutput,
    context.subdesign,
    rosterOutput.size,
    rosterOutput.playerNumber || expectedFilename
  ];

  return keyParts.map(normalizeKey).join("|");
}

function lineMatchesRosterOutput(item, rosterOutput) {
  const itemStyle = cleanText(item.style).toUpperCase();
  const itemStyleBase = cleanText(item.styleBase || deriveStyleBase(itemStyle)).toUpperCase();
  const outputStyle = cleanText(rosterOutput.styleRoster).toUpperCase();

  return outputStyle === itemStyle || deriveStyleBase(outputStyle) === itemStyleBase;
}

function buildRows(maquetasData) {
  const rows = {
    orders: new Map(),
    lines: new Map(),
    outputs: new Map(),
    assets: new Map(),
    warnings: []
  };

  const items = Array.isArray(maquetasData.items) ? maquetasData.items : [];

  items.forEach((item) => {
    const folderPath = resolveOrderFolder(item);
    const context = parseFolderContext(folderPath, item);
    const rosterExcelPath = findRosterExcel(folderPath, item);
    const orderKey = `${item.cliente}|${item.roster}`;
    const lineKey = `${orderKey}|${item.wo}|${item.style}`;
    const rosterYear = deriveRosterYear(item.roster);
    const folderStatus = folderPath
      ? (folderPath.includes("/TO PRINT") ? "TO_PRINT" : "NEW_ART")
      : "NO_ENCONTRADO";

    rows.orders.set(orderKey, {
      cliente: item.cliente || "PENDIENTE_DE_VALIDAR",
      roster: item.roster,
      rosterYear,
      nombrePedido: context.nombrePedido,
      currentFolder: folderPath,
      folderStatus,
      sourceListExcel: maquetasData.sourceExcel || "",
      estado: folderPath ? "ARTE_ENCONTRADO" : "CARPETA_NO_ENCONTRADA",
      raw: item
    });

    rows.lines.set(lineKey, {
      orderKey,
      cliente: item.cliente || "PENDIENTE_DE_VALIDAR",
      roster: item.roster,
      filaLista: item.rowNumber,
      wo: item.wo,
      styleLista: item.style,
      styleBase: item.styleBase || deriveStyleBase(item.style),
      styleCategoria: deriveStyleCategory(item.style),
      pcsLista: Number(item.pcs) || null,
      emb: item.emb,
      codigoOperativo: item.codigoOperativo || "",
      tela: item.tela || "",
      estado: folderPath ? "ARTE_ENCONTRADO" : "CARPETA_NO_ENCONTRADA",
      raw: item
    });

    addAsset(rows.assets, {
      orderKey,
      lineKey,
      assetType: "SOURCE_LIST_XLSX",
      path: maquetasData.sourceExcel || "",
      exists: maquetasData.sourceExcel ? fs.existsSync(maquetasData.sourceExcel) : false,
      notes: "Lista diaria 27/Rapid"
    });

    addAsset(rows.assets, {
      orderKey,
      lineKey,
      assetType: "ORDER_FOLDER",
      path: folderPath,
      exists: folderPath ? fs.existsSync(folderPath) : false,
      notes: "Carpeta detectada del roster"
    });

    addAsset(rows.assets, {
      orderKey,
      lineKey,
      assetType: "ROSTER_XLS",
      path: rosterExcelPath,
      exists: rosterExcelPath ? fs.existsSync(rosterExcelPath) : false,
      notes: "Excel real del roster"
    });

    addAsset(rows.assets, {
      orderKey,
      lineKey,
      assetType: "MAQUETA_BASE_PDF",
      path: item.mockupPath || "",
      exists: item.mockupPath ? fs.existsSync(item.mockupPath) : false,
      notes: "Maqueta visual base"
    });

    addAsset(rows.assets, {
      orderKey,
      lineKey,
      assetType: "MAQUETA_OUTPUT_PDF",
      path: item.annotatedOutputPath || "",
      exists: item.annotatedOutputPath ? fs.existsSync(item.annotatedOutputPath) : false,
      notes: "Maqueta anotada generada desde RMC Optimizador"
    });

    if (!rosterExcelPath) {
      rows.warnings.push(`Sin roster Excel: ${item.roster} ${item.style}`);
      return;
    }

    const rosterOutputs = readRosterOutputs(rosterExcelPath)
      .filter((rosterOutput) => lineMatchesRosterOutput(item, rosterOutput));

    if (rosterOutputs.length === 0) {
      rows.warnings.push(`Sin outputs para linea: ${item.roster} ${item.style} (${rosterExcelPath})`);
      return;
    }

    rosterOutputs.forEach((rosterOutput) => {
      const styleOutput = rosterOutput.styleRoster || item.style;
      const styleBase = deriveStyleBase(styleOutput);
      const expectedFilename = buildExpectedFilename(item, context, rosterOutput);
      const expectedPath = folderPath ? path.join(folderPath, expectedFilename) : "";
      const foundPath = fs.existsSync(expectedPath)
        ? expectedPath
        : findExistingProductionPdf(folderPath, {
          styleOutput,
          styleBase,
          size: rosterOutput.size,
          playerNumber: rosterOutput.playerNumber
        }, item);
      const trackingKey = buildTrackingKey(item, context, rosterOutput, expectedFilename);

      rows.outputs.set(trackingKey, {
        orderKey,
        lineKey,
        cliente: item.cliente || "PENDIENTE_DE_VALIDAR",
        roster: item.roster,
        wo: item.wo,
        nombrePedido: context.nombrePedido,
        filaRoster: rosterOutput.filaRoster,
        styleRoster: rosterOutput.styleRoster,
        styleOutput,
        styleBase,
        styleCategoria: deriveStyleCategory(styleOutput),
        subdesign: context.subdesign,
        colorOrDescriptor: context.descriptor || rosterOutput.color,
        size: rosterOutput.size,
        playerNumber: rosterOutput.playerNumber,
        firstName: rosterOutput.firstName,
        lastName: rosterOutput.lastName,
        position: rosterOutput.position,
        qty: rosterOutput.qty,
        expectedFilename,
        expectedPath,
        foundPath,
        fileStatus: foundPath ? (foundPath === expectedPath ? "ENCONTRADO" : "MOVIDO") : "PENDIENTE",
        trackingStatus: foundPath ? "ARCHIVO_LISTO" : "PENDIENTE",
        trackingKey,
        raw: {
          listItem: item,
          rosterOutput
        }
      });

      addAsset(rows.assets, {
        orderKey,
        lineKey,
        outputKey: trackingKey,
        assetType: "PRODUCTION_OUTPUT_PDF",
        path: foundPath || expectedPath,
        exists: Boolean(foundPath),
        notes: "Output de produccion esperado/rastreable"
      });
    });
  });

  return rows;
}

function addAsset(assetMap, asset) {
  if (!asset.path) {
    return;
  }

  const key = `${asset.assetType}|${asset.path}`;
  assetMap.set(key, asset);
}

function orderIdSql(order) {
  return `(SELECT id FROM rmc_opt_orders WHERE cliente = ${sql(order.cliente)} AND roster = ${sql(order.roster)})`;
}

function lineIdSql(line) {
  return `(
    SELECT l.id
    FROM rmc_opt_order_lines l
    JOIN rmc_opt_orders o ON o.id = l.order_id
    WHERE o.cliente = ${sql(line.cliente)}
    AND o.roster = ${sql(line.roster)}
    AND COALESCE(l.wo, '') = ${sql(line.wo || "")}
    AND l.style_lista = ${sql(line.styleLista)}
  )`;
}

function outputIdSql(outputKey) {
  return `(SELECT id FROM rmc_opt_roster_outputs WHERE tracking_key = ${sql(outputKey)})`;
}

function buildSql(rows) {
  const statements = [
    "PRAGMA foreign_keys = ON;",
    "BEGIN;"
  ];

  for (const order of rows.orders.values()) {
    statements.push(`
INSERT INTO rmc_opt_orders (
  cliente, roster, roster_year, nombre_pedido, current_folder, folder_status,
  source_list_excel, estado, raw_json, updated_at
) VALUES (
  ${sql(order.cliente)}, ${sql(order.roster)}, ${sql(order.rosterYear)}, ${sql(order.nombrePedido)},
  ${sql(order.currentFolder)}, ${sql(order.folderStatus)}, ${sql(order.sourceListExcel)},
  ${sql(order.estado)}, ${sqlJson(order.raw)}, datetime('now')
)
ON CONFLICT(cliente, roster) DO UPDATE SET
  roster_year = excluded.roster_year,
  nombre_pedido = COALESCE(excluded.nombre_pedido, rmc_opt_orders.nombre_pedido),
  current_folder = COALESCE(excluded.current_folder, rmc_opt_orders.current_folder),
  folder_status = excluded.folder_status,
  source_list_excel = excluded.source_list_excel,
  estado = excluded.estado,
  raw_json = excluded.raw_json,
  updated_at = datetime('now');`);
  }

  for (const line of rows.lines.values()) {
    const orderRef = orderIdSql({ cliente: line.cliente, roster: line.roster });
    statements.push(`
INSERT OR IGNORE INTO rmc_opt_order_lines (
  order_id, fila_lista, wo, style_lista, style_base, style_categoria, pcs_lista,
  emb, codigo_operativo, tela, estado, raw_json, updated_at
) VALUES (
  ${orderRef}, ${sql(line.filaLista)}, ${sql(line.wo)}, ${sql(line.styleLista)},
  ${sql(line.styleBase)}, ${sql(line.styleCategoria)}, ${sql(line.pcsLista)},
  ${sql(line.emb)}, ${sql(line.codigoOperativo)}, ${sql(line.tela)},
  ${sql(line.estado)}, ${sqlJson(line.raw)}, datetime('now')
);
UPDATE rmc_opt_order_lines SET
  fila_lista = ${sql(line.filaLista)},
  style_base = ${sql(line.styleBase)},
  style_categoria = ${sql(line.styleCategoria)},
  pcs_lista = ${sql(line.pcsLista)},
  emb = ${sql(line.emb)},
  codigo_operativo = ${sql(line.codigoOperativo)},
  tela = ${sql(line.tela)},
  estado = ${sql(line.estado)},
  raw_json = ${sqlJson(line.raw)},
  updated_at = datetime('now')
WHERE order_id = ${orderRef}
AND COALESCE(wo, '') = ${sql(line.wo || "")}
AND style_lista = ${sql(line.styleLista)};`);
  }

  for (const output of rows.outputs.values()) {
    const orderRef = orderIdSql({ cliente: output.cliente, roster: output.roster });
    const lineRef = lineIdSql({
      cliente: output.cliente,
      roster: output.roster,
      wo: output.wo,
      styleLista: output.raw.listItem.style
    });
    statements.push(`
INSERT INTO rmc_opt_roster_outputs (
  order_id, line_id, fila_roster, roster, wo, nombre_pedido, style_roster,
  style_output, style_base, style_categoria, subdesign, color_or_descriptor,
  size, player_number, first_name, last_name, position, qty, expected_filename,
  expected_path, found_path, file_status, tracking_status, tracking_key,
  last_checked_at, raw_json, updated_at
) VALUES (
  ${orderRef}, ${lineRef}, ${sql(output.filaRoster)}, ${sql(output.roster)}, ${sql(output.wo)},
  ${sql(output.nombrePedido)}, ${sql(output.styleRoster)}, ${sql(output.styleOutput)},
  ${sql(output.styleBase)}, ${sql(output.styleCategoria)}, ${sql(output.subdesign)},
  ${sql(output.colorOrDescriptor)}, ${sql(output.size)}, ${sql(output.playerNumber)},
  ${sql(output.firstName)}, ${sql(output.lastName)}, ${sql(output.position)}, ${sql(output.qty)},
  ${sql(output.expectedFilename)}, ${sql(output.expectedPath)}, ${sql(output.foundPath)},
  ${sql(output.fileStatus)}, ${sql(output.trackingStatus)}, ${sql(output.trackingKey)},
  datetime('now'), ${sqlJson(output.raw)}, datetime('now')
)
ON CONFLICT(tracking_key) DO UPDATE SET
  order_id = excluded.order_id,
  line_id = excluded.line_id,
  fila_roster = excluded.fila_roster,
  roster = excluded.roster,
  wo = excluded.wo,
  nombre_pedido = excluded.nombre_pedido,
  style_roster = excluded.style_roster,
  style_output = excluded.style_output,
  style_base = excluded.style_base,
  style_categoria = excluded.style_categoria,
  subdesign = excluded.subdesign,
  color_or_descriptor = excluded.color_or_descriptor,
  size = excluded.size,
  player_number = excluded.player_number,
  first_name = excluded.first_name,
  last_name = excluded.last_name,
  position = excluded.position,
  qty = excluded.qty,
  expected_filename = excluded.expected_filename,
  expected_path = excluded.expected_path,
  found_path = excluded.found_path,
  file_status = excluded.file_status,
  tracking_status = excluded.tracking_status,
  last_checked_at = excluded.last_checked_at,
  raw_json = excluded.raw_json,
  updated_at = datetime('now');`);
  }

  for (const asset of rows.assets.values()) {
    const order = rows.orders.get(asset.orderKey);
    const line = rows.lines.get(asset.lineKey);
    const orderRef = order ? orderIdSql(order) : "NULL";
    const lineRef = line ? lineIdSql(line) : "NULL";
    const outputRef = asset.outputKey ? outputIdSql(asset.outputKey) : "NULL";

    statements.push(`
INSERT INTO rmc_opt_assets (
  order_id, line_id, output_id, asset_type, path, asset_exists, detected_at, notes, raw_json
) VALUES (
  ${orderRef}, ${lineRef}, ${outputRef}, ${sql(asset.assetType)}, ${sql(asset.path)},
  ${asset.exists ? 1 : 0}, datetime('now'), ${sql(asset.notes)}, ${sqlJson(asset)}
)
ON CONFLICT(asset_type, path) DO UPDATE SET
  order_id = excluded.order_id,
  line_id = excluded.line_id,
  output_id = excluded.output_id,
  asset_exists = excluded.asset_exists,
  detected_at = excluded.detected_at,
  notes = excluded.notes,
  raw_json = excluded.raw_json;`);
  }

  statements.push("COMMIT;");
  return statements.join("\n");
}

function createBackup(dbPath) {
  const timestamp = new Date()
    .toISOString()
    .replace(/[-:T]/g, "")
    .replace(/\..+$/, "");
  const backupDir = path.join(path.dirname(dbPath), "backups");
  const backupPath = path.join(backupDir, `RMC_CEP_before_rmc_opt_register_${timestamp}.sqlite`);

  fs.mkdirSync(backupDir, { recursive: true });
  fs.copyFileSync(dbPath, backupPath);

  return backupPath;
}

function applySql(dbPath, sqlText) {
  const tempPath = path.join(os.tmpdir(), `rmc_opt_register_${process.pid}.sql`);
  fs.writeFileSync(tempPath, sqlText);

  try {
    execFileSync("sqlite3", [dbPath, `.read ${tempPath}`], {
      stdio: "pipe"
    });
  } finally {
    fs.rmSync(tempPath, { force: true });
  }
}

function printSummary(rows, options = {}) {
  console.log("Resumen alta 27/Rapid:");
  console.log(`- Pedidos: ${rows.orders.size}`);
  console.log(`- Lineas: ${rows.lines.size}`);
  console.log(`- Outputs esperados: ${rows.outputs.size}`);
  console.log(`- Assets: ${rows.assets.size}`);

  const foundOutputs = [...rows.outputs.values()].filter((output) => output.foundPath).length;
  console.log(`- Outputs con archivo encontrado: ${foundOutputs}`);
  console.log(`- Outputs pendientes: ${rows.outputs.size - foundOutputs}`);

  if (rows.warnings.length > 0) {
    console.log("- Advertencias:");
    rows.warnings.slice(0, 20).forEach((warning) => console.log(`  * ${warning}`));

    if (rows.warnings.length > 20) {
      console.log(`  * ... ${rows.warnings.length - 20} advertencias mas`);
    }
  }

  if (options.showSamples) {
    console.log("- Muestras:");
    [...rows.outputs.values()].slice(0, 8).forEach((output) => {
      console.log(`  * ${output.roster} | WO ${output.wo} | ${output.styleOutput} | ${output.size} | #${output.playerNumber || "-"} | ${output.fileStatus}`);
      console.log(`    ${output.expectedFilename}`);
    });
  }
}

function main() {
  const args = parseArgs(process.argv);

  if (!fs.existsSync(args.maquetasPath)) {
    throw new Error(`No existe maquetas.json: ${args.maquetasPath}`);
  }

  const maquetasData = JSON.parse(fs.readFileSync(args.maquetasPath, "utf8"));
  const rows = buildRows(maquetasData);

  printSummary(rows, { showSamples: args.dryRun });

  if (args.dryRun) {
    console.log("Modo dry-run: no se escribio en SQLite.");
    return;
  }

  if (!fs.existsSync(args.dbPath)) {
    throw new Error(`No existe la BD: ${args.dbPath}`);
  }

  const backupPath = createBackup(args.dbPath);
  const sqlText = buildSql(rows);
  applySql(args.dbPath, sqlText);

  console.log(`Backup creado: ${backupPath}`);
  console.log("Alta 27/Rapid aplicada correctamente.");
}

try {
  main();
} catch (error) {
  console.error("Error en alta 27/Rapid:", error.message);
  process.exit(1);
}
