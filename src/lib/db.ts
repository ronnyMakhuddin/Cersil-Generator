import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;
let schemaReady: Promise<void> | null = null;

export function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diatur. Hubungkan database Neon di Vercel atau isi .env.local.");
  client ??= neon(url);
  return client;
}

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (
    id INT PRIMARY KEY DEFAULT 1,
    base_url TEXT NOT NULL DEFAULT 'https://openrouter.ai/api/v1',
    api_key TEXT,
    model TEXT NOT NULL DEFAULT 'openrouter/free',
    writer_model TEXT,
    temperature REAL NOT NULL DEFAULT 0.9,
    max_tokens INT NOT NULL DEFAULT 4096,
    style_note TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT settings_singleton CHECK (id = 1)
  )`,
  `CREATE TABLE IF NOT EXISTS novels (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL DEFAULT 'Tanpa Judul',
    idea TEXT NOT NULL DEFAULT '',
    genre TEXT NOT NULL DEFAULT 'Cerita Silat',
    premise TEXT NOT NULL DEFAULT '',
    world TEXT NOT NULL DEFAULT '',
    style TEXT NOT NULL DEFAULT '',
    synopsis TEXT NOT NULL DEFAULT '',
    target_chapters INT NOT NULL DEFAULT 20,
    words_per_chapter INT NOT NULL DEFAULT 2000,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS factions (
    id SERIAL PRIMARY KEY,
    novel_id INT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT '',
    alignment TEXT NOT NULL DEFAULT '',
    base TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    position INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS characters (
    id SERIAL PRIMARY KEY,
    novel_id INT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    alias TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT '',
    faction TEXT NOT NULL DEFAULT '',
    jurus TEXT NOT NULL DEFAULT '',
    weapon TEXT NOT NULL DEFAULT '',
    personality TEXT NOT NULL DEFAULT '',
    background TEXT NOT NULL DEFAULT '',
    goal TEXT NOT NULL DEFAULT '',
    position INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS chapters (
    id SERIAL PRIMARY KEY,
    novel_id INT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
    number INT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    plan TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    word_count INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (novel_id, number)
  )`,
  `INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`,
  `ALTER TABLE settings ADD COLUMN IF NOT EXISTS fallback_models TEXT`,
];

/** Creates the tables on first use, so a fresh Neon database works without a manual migration. */
export async function db() {
  const q = sql();
  schemaReady ??= (async () => {
    for (const stmt of SCHEMA) await q.query(stmt);
  })().catch((e) => {
    schemaReady = null;
    throw e;
  });
  await schemaReady;
  return q;
}

export function countWords(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
