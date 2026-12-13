-- Tabel dibuat otomatis saat aplikasi pertama kali dipakai. File ini untuk referensi / setup manual.

CREATE TABLE IF NOT EXISTS settings (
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
  );

CREATE TABLE IF NOT EXISTS novels (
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
  );

CREATE TABLE IF NOT EXISTS factions (
    id SERIAL PRIMARY KEY,
    novel_id INT NOT NULL REFERENCES novels(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT '',
    alignment TEXT NOT NULL DEFAULT '',
    base TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    position INT NOT NULL DEFAULT 0
  );

CREATE TABLE IF NOT EXISTS characters (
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
  );

CREATE TABLE IF NOT EXISTS chapters (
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
  );

INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
