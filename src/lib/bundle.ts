import { db } from "./db";
import type { Chapter, Character, Faction, Novel, NovelBundle } from "./types";

export async function loadBundle(id: number): Promise<NovelBundle | null> {
  const q = await db();
  const [novels, factions, characters, chapters] = await Promise.all([
    q`SELECT * FROM novels WHERE id = ${id}`,
    q`SELECT id, name, kind, alignment, base, description FROM factions WHERE novel_id = ${id} ORDER BY position, id`,
    q`SELECT id, name, alias, role, faction, jurus, weapon, personality, background, goal FROM characters WHERE novel_id = ${id} ORDER BY position, id`,
    q`SELECT id, number, title, plan, content, summary, word_count FROM chapters WHERE novel_id = ${id} ORDER BY number`,
  ]);
  if (!novels[0]) return null;
  return {
    novel: novels[0] as Novel,
    factions: factions as Faction[],
    characters: characters as Character[],
    chapters: chapters as Chapter[],
  };
}

export function bad(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export function fail(e: unknown) {
  const message = e instanceof Error ? e.message : String(e);
  return Response.json({ error: message }, { status: 500 });
}
