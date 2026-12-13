import { countWords, db } from "@/lib/db";
import { fail, loadBundle } from "@/lib/bundle";

export async function PATCH(req: Request, ctx: RouteContext<"/api/novels/[id]/chapters/[number]">) {
  try {
    const { id, number } = await ctx.params;
    const novelId = Number(id), n = Number(number);
    const b = await req.json();
    const q = await db();
    const content: string | null = typeof b.content === "string" ? b.content : null;
    await q`INSERT INTO chapters (novel_id, number, title, plan, content, summary, word_count)
      VALUES (${novelId}, ${n}, ${b.title ?? ""}, ${b.plan ?? ""}, ${content ?? ""}, ${b.summary ?? ""}, ${countWords(content ?? "")})
      ON CONFLICT (novel_id, number) DO UPDATE SET
        title = COALESCE(${b.title ?? null}, chapters.title),
        plan = COALESCE(${b.plan ?? null}, chapters.plan),
        content = COALESCE(${content}, chapters.content),
        summary = COALESCE(${b.summary ?? null}, chapters.summary),
        word_count = CASE WHEN ${content}::text IS NULL THEN chapters.word_count ELSE ${countWords(content ?? "")} END,
        updated_at = now()`;
    await q`UPDATE novels SET updated_at = now() WHERE id = ${novelId}`;
    return Response.json(await loadBundle(novelId));
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/novels/[id]/chapters/[number]">) {
  try {
    const { id, number } = await ctx.params;
    const q = await db();
    await q`DELETE FROM chapters WHERE novel_id = ${Number(id)} AND number = ${Number(number)}`;
    return Response.json(await loadBundle(Number(id)));
  } catch (e) {
    return fail(e);
  }
}
