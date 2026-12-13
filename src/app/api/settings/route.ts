import { db } from "@/lib/db";
import { fail } from "@/lib/bundle";
import { getSettings } from "@/lib/llm";

function mask(key: string | null) {
  if (!key) return null;
  return key.length <= 8 ? "••••" : `${key.slice(0, 5)}••••${key.slice(-4)}`;
}

export async function GET() {
  try {
    const s = await getSettings();
    return Response.json({
      ...s,
      api_key: mask(s.api_key),
      has_key: !!s.api_key,
      env_key: !!(process.env.LLM_API_KEY || process.env.OPENROUTER_API_KEY),
    });
  } catch (e) {
    return fail(e);
  }
}

export async function PUT(req: Request) {
  try {
    const b = await req.json();
    const q = await db();
    const temperature = Math.min(2, Math.max(0, Number(b.temperature ?? 0.9)));
    const maxTokens = Math.min(64000, Math.max(256, Math.round(Number(b.max_tokens ?? 4096))));
    await q`UPDATE settings SET
      base_url = ${String(b.base_url || "https://openrouter.ai/api/v1").trim()},
      model = ${String(b.model || "openrouter/free").trim()},
      writer_model = ${b.writer_model ? String(b.writer_model).trim() : null},
      temperature = ${temperature},
      max_tokens = ${maxTokens},
      style_note = ${b.style_note ? String(b.style_note) : null},
      updated_at = now()
      WHERE id = 1`;
    // The key is only touched when a new one is typed, or when it is cleared on purpose.
    if (typeof b.api_key === "string" && b.api_key && !b.api_key.includes("••")) {
      await q`UPDATE settings SET api_key = ${b.api_key.trim()} WHERE id = 1`;
    }
    if (b.clear_key) await q`UPDATE settings SET api_key = NULL WHERE id = 1`;
    return GET();
  } catch (e) {
    return fail(e);
  }
}
