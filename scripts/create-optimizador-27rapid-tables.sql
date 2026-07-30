PRAGMA foreign_keys = ON;

BEGIN;

CREATE TABLE IF NOT EXISTS rmc_opt_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente TEXT NOT NULL,
  roster TEXT NOT NULL,
  roster_year INTEGER,
  nombre_pedido TEXT,
  current_folder TEXT,
  folder_status TEXT DEFAULT 'PENDIENTE',
  source_list_excel TEXT,
  estado TEXT DEFAULT 'RECIBIDO',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  raw_json TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_rmc_opt_orders_cliente_roster
  ON rmc_opt_orders(cliente, roster);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_orders_roster
  ON rmc_opt_orders(roster);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_orders_folder_status
  ON rmc_opt_orders(folder_status);

CREATE TABLE IF NOT EXISTS rmc_opt_order_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  fila_lista INTEGER,
  wo TEXT,
  style_lista TEXT NOT NULL,
  style_base TEXT,
  style_categoria TEXT,
  pcs_lista INTEGER,
  emb TEXT,
  codigo_operativo TEXT,
  tela TEXT,
  estado TEXT DEFAULT 'RECIBIDO',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  raw_json TEXT,
  FOREIGN KEY (order_id) REFERENCES rmc_opt_orders(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_rmc_opt_order_lines_unique_line
  ON rmc_opt_order_lines(order_id, COALESCE(wo, ''), style_lista);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_order_lines_wo
  ON rmc_opt_order_lines(wo);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_order_lines_style
  ON rmc_opt_order_lines(style_lista);

CREATE TABLE IF NOT EXISTS rmc_opt_roster_outputs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  line_id INTEGER,
  fila_roster INTEGER,
  roster TEXT NOT NULL,
  wo TEXT,
  nombre_pedido TEXT,
  style_roster TEXT,
  style_output TEXT NOT NULL,
  style_base TEXT,
  style_categoria TEXT,
  subdesign TEXT,
  color_or_descriptor TEXT,
  size TEXT,
  player_number TEXT,
  first_name TEXT,
  last_name TEXT,
  position TEXT,
  qty INTEGER NOT NULL DEFAULT 1,
  expected_filename TEXT,
  expected_path TEXT,
  found_path TEXT,
  file_status TEXT NOT NULL DEFAULT 'PENDIENTE',
  tracking_status TEXT NOT NULL DEFAULT 'PENDIENTE',
  tracking_key TEXT NOT NULL,
  last_checked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  raw_json TEXT,
  FOREIGN KEY (order_id) REFERENCES rmc_opt_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (line_id) REFERENCES rmc_opt_order_lines(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_rmc_opt_roster_outputs_tracking_key
  ON rmc_opt_roster_outputs(tracking_key);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_roster_outputs_order_line
  ON rmc_opt_roster_outputs(order_id, line_id);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_roster_outputs_wo
  ON rmc_opt_roster_outputs(wo);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_roster_outputs_file_status
  ON rmc_opt_roster_outputs(file_status);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_roster_outputs_tracking_status
  ON rmc_opt_roster_outputs(tracking_status);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_roster_outputs_lookup
  ON rmc_opt_roster_outputs(roster, style_output, size, player_number);

CREATE TABLE IF NOT EXISTS rmc_opt_assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER,
  line_id INTEGER,
  output_id INTEGER,
  asset_type TEXT NOT NULL,
  path TEXT NOT NULL,
  asset_exists INTEGER NOT NULL DEFAULT 0,
  detected_at TEXT NOT NULL DEFAULT (datetime('now')),
  notes TEXT,
  raw_json TEXT,
  FOREIGN KEY (order_id) REFERENCES rmc_opt_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (line_id) REFERENCES rmc_opt_order_lines(id) ON DELETE CASCADE,
  FOREIGN KEY (output_id) REFERENCES rmc_opt_roster_outputs(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_rmc_opt_assets_type_path
  ON rmc_opt_assets(asset_type, path);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_assets_order
  ON rmc_opt_assets(order_id);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_assets_line
  ON rmc_opt_assets(line_id);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_assets_output
  ON rmc_opt_assets(output_id);

CREATE INDEX IF NOT EXISTS idx_rmc_opt_assets_type
  ON rmc_opt_assets(asset_type);

CREATE TABLE IF NOT EXISTS rmc_opt_schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO rmc_opt_schema_meta (key, value, updated_at)
VALUES ('schema_version', '2026-07-22-27rapid-v1', datetime('now'))
ON CONFLICT(key) DO UPDATE SET
  value = excluded.value,
  updated_at = excluded.updated_at;

COMMIT;
