import { db } from "@/lib/db";
import { fail } from "@/lib/bundle";

export async function GET() {
  try {
    const q = await db();
    const rows = await q`
      SELECT n.id, n.title, n.premise, n.target_chapters, n.updated_at,
        COUNT(c.id) FILTER (WHERE c.content <> '')::int AS written,
        COALESCE(SUM(c.word_count), 0)::int AS words
      FROM novels n LEFT JOIN chapters c ON c.novel_id = n.id
      GROUP BY n.id ORDER BY n.updated_at DESC`;
    return Response.json({ novels: rows });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const q = await db();
    const rows = await q`
      INSERT INTO novels (title, idea, premise, world, style, synopsis, target_chapters, words_per_chapter)
      VALUES (${b.title || "Tanpa Judul"}, ${b.idea || ""}, ${b.premise || ""}, ${b.world || ""}, ${b.style || ""}, ${b.synopsis || ""},
              ${Number(b.target_chapters) || 20}, ${Number(b.words_per_chapter) || 2000})
      RETURNING id`;
    return Response.json({ id: rows[0].id });
  } catch (e) {
    return fail(e);
  }
}
