import fs from "node:fs";
import path from "node:path";

/**
 * Minimal typed surface for Node.js built-in `node:sqlite` (`DatabaseSync`).
 * Loaded via `process.getBuiltinModule("node:sqlite")` so Next.js webpack /
 * Turbopack bundlers never try to bundle or rewrite the `node:` scheme, and so
 * zero native C++ addons (`better-sqlite3` / `node-gyp`) are required across
 * macOS, Ubuntu CI, and `node:22-alpine` Docker images.
 */
export type SqlParam = string | number | bigint | Uint8Array | null;

export interface SqlRunResult {
  changes: number | bigint;
  lastInsertRowid: number | bigint;
}

export interface SqlStatement {
  get(...params: SqlParam[]): Record<string, unknown> | undefined;
  all(...params: SqlParam[]): Record<string, unknown>[];
  run(...params: SqlParam[]): SqlRunResult;
}

export interface SqlDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqlStatement;
  close(): void;
}

interface NodeSqliteModule {
  DatabaseSync: new (location: string) => SqlDatabase;
}

interface GlobalDbState {
  db: SqlDatabase;
  dbPath: string;
  migrated: boolean;
}

const globalForDb = globalThis as typeof globalThis & {
  __sharansuriDbState?: GlobalDbState;
};

function loadNodeSqlite(): NodeSqliteModule {
  const getBuiltinModule = (
    process as NodeJS.Process & {
      getBuiltinModule?: (id: string) => unknown;
    }
  ).getBuiltinModule;

  if (typeof getBuiltinModule === "function") {
    const mod = getBuiltinModule("node:sqlite") as NodeSqliteModule | undefined;
    if (mod && typeof mod.DatabaseSync === "function") {
      return mod;
    }
  }

  throw new Error(
    "Built-in `node:sqlite` module is unavailable. Node.js >= 22.13 is required."
  );
}

export function getDatabasePath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) {
    if (configured === ":memory:") {
      return ":memory:";
    }
    return path.isAbsolute(configured)
      ? configured
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
  }
  return path.join(process.cwd(), "data", "portfolio.db");
}

interface Migration {
  id: string;
  sql: string;
}

const MIGRATIONS: Migration[] = [
  {
    id: "001_initial_schema",
    sql: `
      CREATE TABLE IF NOT EXISTS demos (
        slug TEXT PRIMARY KEY,
        source TEXT NOT NULL CHECK (source IN ('code', 'db')) DEFAULT 'db',
        kind TEXT NOT NULL CHECK (kind IN ('react', 'static', 'html', 'redirect')),
        title TEXT NOT NULL,
        client TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'archived')) DEFAULT 'active',
        visibility TEXT NOT NULL CHECK (visibility IN ('unlisted', 'public')) DEFAULT 'unlisted',
        indexable INTEGER,
        internal_notes TEXT NOT NULL DEFAULT '',
        bundle_path TEXT,
        html_content TEXT,
        target_url TEXT,
        og_image TEXT,
        favicon TEXT,
        theme_color TEXT,
        color_scheme TEXT,
        tags_json TEXT NOT NULL DEFAULT '[]',
        expires_at TEXT,
        passcode_hash TEXT,
        passcode_version INTEGER NOT NULL DEFAULT 0,
        visit_count INTEGER NOT NULL DEFAULT 0,
        last_viewed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        code_synced_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_demos_status_visibility
        ON demos (status, visibility);

      CREATE INDEX IF NOT EXISTS idx_demos_updated_at
        ON demos (updated_at DESC);

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        ip_address TEXT,
        user_agent TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
        ON sessions (expires_at);

      CREATE TABLE IF NOT EXISTS demo_visits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL REFERENCES demos(slug) ON DELETE CASCADE,
        visited_at TEXT NOT NULL,
        ip_hash TEXT,
        user_agent TEXT,
        referer TEXT,
        path TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_demo_visits_slug_time
        ON demo_visits (slug, visited_at DESC);

      CREATE TABLE IF NOT EXISTS login_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip_key TEXT NOT NULL,
        attempted_at INTEGER NOT NULL,
        succeeded INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_login_attempts_ip_time
        ON login_attempts (ip_key, attempted_at DESC);
    `,
  },
  {
    id: "002_admin_settings",
    sql: `
      CREATE TABLE IF NOT EXISTS admin_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
];

function runMigrations(db: SqlDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare("SELECT id FROM schema_migrations")
    .all() as Array<{ id: string }>;
  const applied = new Set(appliedRows.map((row) => String(row.id)));

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.id)) continue;

    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(migration.sql);
      db.prepare(
        "INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)"
      ).run(migration.id, new Date().toISOString());
      db.exec("COMMIT");
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // Ignore rollback failure if no transaction is active.
      }
      throw error;
    }
  }
}

export function getDb(): SqlDatabase {
  const dbPath = getDatabasePath();
  const existing = globalForDb.__sharansuriDbState;

  if (existing && existing.dbPath === dbPath && existing.migrated) {
    return existing.db;
  }

  if (existing) {
    try {
      existing.db.close();
    } catch {
      // Ignore close error on reopen.
    }
    globalForDb.__sharansuriDbState = undefined;
  }

  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const { DatabaseSync } = loadNodeSqlite();
  const db = new DatabaseSync(dbPath);

  if (dbPath !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
  }
  db.exec("PRAGMA synchronous = NORMAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA temp_store = MEMORY;");

  runMigrations(db);

  globalForDb.__sharansuriDbState = {
    db,
    dbPath,
    migrated: true,
  };

  return db;
}

export function withTransaction<T>(fn: (db: SqlDatabase) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback failure if already rolled back.
    }
    throw error;
  }
}

export function closeDb(): void {
  const existing = globalForDb.__sharansuriDbState;
  if (!existing) return;
  try {
    existing.db.close();
  } finally {
    globalForDb.__sharansuriDbState = undefined;
  }
}
