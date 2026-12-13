import { db } from "@/lib/db";
import { bad, fail, loadBundle } from "@/lib/bundle";

export async function GET(_req: Request, ctx: RouteContext<"/api/novels/[id]">) {
  try {
    const { id } = await ctx.params;
    const b = await loadBundle(Number(id));
    return b ? Response.json(b) : bad("Novel tidak ditemukan", 404);
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/novels/[id]">) {
  try {
    const { id } = await ctx.params;
    const b = await req.json();
    const q = await db();
    await q`UPDATE novels SET
      title = COALESCE(${b.title ?? null}, title),
      idea = COALESCE(${b.idea ?? null}, idea),
      premise = COALESCE(${b.premise ?? null}, premise),
      world = COALESCE(${b.world ?? null}, world),
      style = COALESCE(${b.style ?? null}, style),
      synopsis = COALESCE(${b.synopsis ?? null}, synopsis),
      target_chapters = COALESCE(${b.target_chapters != null ? Number(b.target_chapters) : null}, target_chapters),
      words_per_chapter = COALESCE(${b.words_per_chapter != null ? Number(b.words_per_chapter) : null}, words_per_chapter),
      updated_at = now()
      WHERE id = ${Number(id)}`;
    return Response.json(await loadBundle(Number(id)));
  } catch (e) {
    return fail(e);
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/novels/[id]">) {
  try {
    const { id } = await ctx.params;
    const q = await db();
    await q`DELETE FROM novels WHERE id = ${Number(id)}`;
    return Response.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
