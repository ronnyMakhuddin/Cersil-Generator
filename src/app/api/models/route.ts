import { fail } from "@/lib/bundle";
import { getSettings, resolveKey } from "@/lib/llm";

type Model = { id: string; name?: string; context_length?: number; pricing?: { prompt?: string; completion?: string } };

/** Lists the provider's models; for OpenRouter it marks the free ones so they can be picked first. */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const s = await getSettings();
    const base = (url.searchParams.get("base") || s.base_url).replace(/\/+$/, "");
    const key = resolveKey(s, base);
    const res = await fetch(`${base}/models`, { headers: key ? { Authorization: `Bearer ${key}` } : {} });
    if (!res.ok) return Response.json({ error: `Gagal memuat daftar model (${res.status})`, models: [] }, { status: 502 });
    const j = await res.json();
    const list: Model[] = Array.isArray(j) ? j : j.data || [];
    const models = list.map((m) => {
      const free = m.id.endsWith(":free") || m.id === "openrouter/free" || (m.pricing?.prompt === "0" && m.pricing?.completion === "0");
      return { id: m.id, name: m.name || m.id, context: m.context_length || null, free };
    });
    models.sort((a, b) => Number(b.free) - Number(a.free) || a.id.localeCompare(b.id));
    return Response.json({ models });
  } catch (e) {
    return fail(e);
  }
}
