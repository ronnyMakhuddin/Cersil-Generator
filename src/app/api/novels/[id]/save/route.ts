import { db } from "@/lib/db";
import { bad, fail, loadBundle } from "@/lib/bundle";
import type { Chapter, Character, Faction } from "@/lib/types";

const s = (v: unknown) => (v == null ? "" : Array.isArray(v) ? v.join(", ") : String(v));

/** Replaces a whole list (factions, characters or the chapter outline) in one transaction. */
export async function PUT(req: Request, ctx: RouteContext<"/api/novels/[id]/save">) {
  try {
    const { id } = await ctx.params;
    const novelId = Number(id);
    const { kind, items } = (await req.json()) as { kind: string; items: unknown[] };
    if (!Array.isArray(items)) return bad("items harus berupa daftar");
    const q = await db();

    if (kind === "factions") {
      const list = items as Faction[];
      await q.transaction([
        q`DELETE FROM factions WHERE novel_id = ${novelId}`,
        ...list.filter((f) => s(f.name).trim()).map((f, i) =>
          q`INSERT INTO factions (novel_id, name, kind, alignment, base, description, position)
            VALUES (${novelId}, ${s(f.name)}, ${s(f.kind)}, ${s(f.alignment)}, ${s(f.base)}, ${s(f.description)}, ${i})`),
      ]);
    } else if (kind === "characters") {
      const list = items as Character[];
      await q.transaction([
        q`DELETE FROM characters WHERE novel_id = ${novelId}`,
        ...list.filter((c) => s(c.name).trim()).map((c, i) =>
          q`INSERT INTO characters (novel_id, name, alias, role, faction, jurus, weapon, personality, background, goal, position)
            VALUES (${novelId}, ${s(c.name)}, ${s(c.alias)}, ${s(c.role)}, ${s(c.faction)}, ${s(c.jurus)}, ${s(c.weapon)},
                    ${s(c.personality)}, ${s(c.background)}, ${s(c.goal)}, ${i})`),
      ]);
    } else if (kind === "outline") {
      // Upserts by chapter number, so written prose is kept when the plan of a chapter is revised.
      const list = items as Chapter[];
      await q.transaction(
        list.filter((c) => Number(c.number) > 0).map((c) =>
          q`INSERT INTO chapters (novel_id, number, title, plan)
            VALUES (${novelId}, ${Number(c.number)}, ${s(c.title)}, ${s(c.plan)})
            ON CONFLICT (novel_id, number) DO UPDATE SET title = EXCLUDED.title, plan = EXCLUDED.plan, updated_at = now()`),
      );
    } else return bad("kind tidak dikenal");

    await q`UPDATE novels SET updated_at = now() WHERE id = ${novelId}`;
    return Response.json(await loadBundle(novelId));
  } catch (e) {
    return fail(e);
  }
}
