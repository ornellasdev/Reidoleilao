import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, '../../data/rei_do_leilao.db');

export interface DbAdapter {
  dialect: 'sqlite' | 'postgres';
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  run(sql: string, params?: unknown[]): Promise<void>;
  close(): Promise<void>;
}

/**
 * Converte placeholders posicional `?` (SQLite) para `$1, $2, ...` (Postgres)
 * ignorando eventuais `?` dentro de literais de string com aspas simples.
 */
export function convertPlaceholdersToPg(sql: string): string {
  let out = '';
  let index = 1;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      out += `$${index++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function shouldUseSsl(connectionString: string): boolean {
  try {
    const url = new URL(connectionString);
    const host = url.hostname.toLowerCase();
    const sslMode = url.searchParams.get('sslmode');
    if (sslMode === 'disable') return false;
    return host !== 'localhost' && host !== '127.0.0.1' && host !== '::1';
  } catch {
    return true;
  }
}

const POSTGRES_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    club_id TEXT NOT NULL DEFAULT 'br-fla',
    created_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL,
    created_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS ranked_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    mmr INTEGER NOT NULL DEFAULT 1000,
    tier TEXT NOT NULL DEFAULT 'aspirante',
    wins INTEGER NOT NULL DEFAULT 0,
    losses INTEGER NOT NULL DEFAULT 0,
    titles INTEGER NOT NULL DEFAULT 0,
    matches_played INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS match_history (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    room_code TEXT NOT NULL,
    mode TEXT NOT NULL,
    is_ranked INTEGER NOT NULL DEFAULT 0,
    placement INTEGER NOT NULL,
    total_managers INTEGER NOT NULL,
    mmr_delta INTEGER NOT NULL DEFAULT 0,
    champion_name TEXT NOT NULL,
    team_ovr DOUBLE PRECISION NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_lower_username_idx ON users (LOWER(username))`,
  `CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id)`,
  `CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at)`,
  `CREATE INDEX IF NOT EXISTS ranked_profiles_leaderboard_idx ON ranked_profiles (mmr DESC, titles DESC, wins DESC)`,
  `CREATE INDEX IF NOT EXISTS match_history_user_created_idx ON match_history (user_id, created_at DESC)`,
  `ALTER TABLE users ENABLE ROW LEVEL SECURITY`,
  `ALTER TABLE sessions ENABLE ROW LEVEL SECURITY`,
  `ALTER TABLE ranked_profiles ENABLE ROW LEVEL SECURITY`,
  `ALTER TABLE match_history ENABLE ROW LEVEL SECURITY`,
];

const SQLITE_SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    club_id TEXT NOT NULL DEFAULT 'br-fla',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ranked_profiles (
    user_id TEXT PRIMARY KEY,
    mmr INTEGER NOT NULL DEFAULT 1000,
    tier TEXT NOT NULL DEFAULT 'aspirante',
    wins INTEGER NOT NULL DEFAULT 0,
    losses INTEGER NOT NULL DEFAULT 0,
    titles INTEGER NOT NULL DEFAULT 0,
    matches_played INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS match_history (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    room_code TEXT NOT NULL,
    mode TEXT NOT NULL,
    is_ranked INTEGER NOT NULL DEFAULT 0,
    placement INTEGER NOT NULL,
    total_managers INTEGER NOT NULL,
    mmr_delta INTEGER NOT NULL DEFAULT 0,
    champion_name TEXT NOT NULL,
    team_ovr REAL NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
  CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);
  CREATE INDEX IF NOT EXISTS ranked_profiles_leaderboard_idx ON ranked_profiles (mmr DESC, titles DESC, wins DESC);
  CREATE INDEX IF NOT EXISTS match_history_user_created_idx ON match_history (user_id, created_at DESC);
`;

export async function initDatabase(options?: {
  databaseUrl?: string;
  sqlitePath?: string;
}): Promise<DbAdapter> {
  const databaseUrl = options?.databaseUrl ?? process.env.DATABASE_URL;

  if (databaseUrl && databaseUrl.trim().length > 0) {
    const pool = new Pool({
      connectionString: databaseUrl.trim(),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: shouldUseSsl(databaseUrl.trim()) ? { rejectUnauthorized: false } : undefined,
    });

    for (const stmt of POSTGRES_SCHEMA_STATEMENTS) {
      await pool.query(stmt);
    }

    return {
      dialect: 'postgres',
      async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
        const res = await pool.query(convertPlaceholdersToPg(sql), params);
        return res.rows[0] as T | undefined;
      },
      async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
        const res = await pool.query(convertPlaceholdersToPg(sql), params);
        return res.rows as T[];
      },
      async run(sql: string, params: unknown[] = []): Promise<void> {
        await pool.query(convertPlaceholdersToPg(sql), params);
      },
      async close(): Promise<void> {
        await pool.end();
      },
    };
  }

  const dbPath = options?.sqlitePath || process.env.REI_DB_PATH || DEFAULT_DB_PATH;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec(SQLITE_SCHEMA);

  return {
    dialect: 'sqlite',
    async get<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
      return sqlite.prepare(sql).get(...(params as SQLInputValue[])) as T | undefined;
    },
    async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      return sqlite.prepare(sql).all(...(params as SQLInputValue[])) as T[];
    },
    async run(sql: string, params: unknown[] = []): Promise<void> {
      sqlite.prepare(sql).run(...(params as SQLInputValue[]));
    },
    async close(): Promise<void> {
      sqlite.close();
    },
  };
}
