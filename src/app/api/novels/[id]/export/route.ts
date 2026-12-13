import { bad, fail, loadBundle } from "@/lib/bundle";

export async function GET(req: Request, ctx: RouteContext<"/api/novels/[id]/export">) {
  try {
    const { id } = await ctx.params;
    const b = await loadBundle(Number(id));
    if (!b) return bad("Novel tidak ditemukan", 404);
    const fmt = new URL(req.url).searchParams.get("format") === "txt" ? "txt" : "md";
    const h = (t: string, lvl: number) => (fmt === "md" ? `${"#".repeat(lvl)} ${t}` : t.toUpperCase());
    const parts = [h(b.novel.title, 1), "", b.novel.synopsis, ""];
    for (const c of b.chapters.filter((c) => c.content.trim())) {
      parts.push(h(`Bab ${c.number}${c.title ? ` - ${c.title}` : ""}`, 2), "", c.content.trim(), "");
    }
    const name = b.novel.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "novel";
    return new Response(parts.join("\n"), {
      headers: {
        "Content-Type": fmt === "md" ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}.${fmt}"`,
      },
    });
  } catch (e) {
    return fail(e);
  }
}
