import { bad, loadBundle } from "@/lib/bundle";
import { getSettings, streamChat } from "@/lib/llm";
import { castPrompt, chapterPrompt, continuePrompt, infoPrompt, outlinePrompt, summaryPrompt, SYSTEM } from "@/lib/prompts";
import type { Task } from "@/lib/types";

// Long chapters on free models can take minutes; Vercel allows up to 300 s on the Hobby plan.
export const maxDuration = 300;

/**
 * One endpoint for every AI step. It streams plain text back; for the structured steps
 * (info, cast, outline) the client parses the JSON once the stream ends.
 */
export async function POST(req: Request) {
  let body: { task: Task; novelId?: number; idea?: string; chapters?: number; number?: number; from?: number; to?: number; hint?: string; content?: string; title?: string };
  try {
    body = await req.json();
  } catch {
    return bad("Body tidak valid");
  }
  const { task, hint = "" } = body;

  let prompt = "";
  let writer = false;
  let maxTokens: number | undefined;
  try {
    const s = await getSettings();
    if (task === "info") {
      if (!body.idea?.trim()) return bad("Tulis dulu ide ceritanya.");
      prompt = infoPrompt(body.idea, body.chapters || 20);
    } else if (task === "summary") {
      prompt = summaryPrompt(body.title || "", body.content || "");
      maxTokens = 600;
    } else {
      const b = body.novelId ? await loadBundle(body.novelId) : null;
      if (!b) return bad("Novel tidak ditemukan", 404);
      if (task === "cast") prompt = castPrompt(b, hint);
      else if (task === "outline") {
        const from = body.from || 1;
        const to = Math.min(body.to || from + 9, from + 14);
        prompt = outlinePrompt(b, from, to, hint);
      } else if (task === "chapter") {
        prompt = chapterPrompt(b, body.number || 1, hint, s.style_note);
        writer = true;
      } else if (task === "continue") {
        prompt = continuePrompt(b, body.number || 1, body.content || "", hint);
        writer = true;
      } else return bad("Tugas tidak dikenal");
    }

    const model = writer && s.writer_model ? s.writer_model : s.model;
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const t of streamChat(s, [{ role: "system", content: SYSTEM }, { role: "user", content: prompt }], {
            model,
            // structured steps get room to finish their JSON even when a free reasoning model spends tokens thinking
            maxTokens: maxTokens ?? Math.max(s.max_tokens, writer ? 4096 : 8192),
            temperature: writer ? s.temperature : Math.min(s.temperature, 0.8),
            signal: req.signal,
          })) controller.enqueue(enc.encode(t));
        } catch (e) {
          // The marker lets the client tell a mid-stream failure apart from prose.
          controller.enqueue(enc.encode(`\n\u0000ERROR:${e instanceof Error ? e.message : String(e)}`));
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Model": model, "Cache-Control": "no-store" },
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
