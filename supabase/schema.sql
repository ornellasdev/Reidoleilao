-- Rei do Leilão — Schema declarativo para Supabase Postgres
-- Pode ser executado no SQL Editor do Supabase ou automaticamente no boot do servidor.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  club_id TEXT NOT NULL DEFAULT 'br-fla',
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS ranked_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  mmr INTEGER NOT NULL DEFAULT 1000,
  tier TEXT NOT NULL DEFAULT 'aspirante',
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  titles INTEGER NOT NULL DEFAULT 0,
  matches_played INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS match_history (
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
);

-- Índices para chaves estrangeiras e consultas frequentes
CREATE UNIQUE INDEX IF NOT EXISTS users_lower_username_idx ON users (LOWER(username));
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);
CREATE INDEX IF NOT EXISTS ranked_profiles_leaderboard_idx ON ranked_profiles (mmr DESC, titles DESC, wins DESC);
CREATE INDEX IF NOT EXISTS match_history_user_created_idx ON match_history (user_id, created_at DESC);

-- Segurança Supabase: bloqueia leitura/escrita direta pela API pública (anon/authenticated)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranked_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_history ENABLE ROW LEVEL SECURITY;
