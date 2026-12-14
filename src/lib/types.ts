export type Settings = {
  base_url: string;
  api_key: string | null;
  model: string;
  writer_model: string | null;
  fallback_models: string | null;
  temperature: number;
  max_tokens: number;
  style_note: string | null;
};

export type Novel = {
  id: number;
  title: string;
  idea: string;
  genre: string;
  premise: string;
  world: string;
  style: string;
  synopsis: string;
  target_chapters: number;
  words_per_chapter: number;
  created_at: string;
  updated_at: string;
};

export type Faction = {
  id?: number;
  name: string;
  kind: string;
  alignment: string;
  base: string;
  description: string;
};

export type Character = {
  id?: number;
  name: string;
  alias: string;
  role: string;
  faction: string;
  jurus: string;
  weapon: string;
  personality: string;
  background: string;
  goal: string;
};

export type Chapter = {
  id?: number;
  number: number;
  title: string;
  plan: string;
  content: string;
  summary: string;
  word_count: number;
};

export type NovelBundle = {
  novel: Novel;
  factions: Faction[];
  characters: Character[];
  chapters: Chapter[];
};

export type Task = "info" | "cast" | "outline" | "chapter" | "continue" | "summary";
