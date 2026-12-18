import { bad, loadBundle } from "@/lib/bundle";
import { getSettings, modelChain, streamChat } from "@/lib/llm";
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
      maxTokens = 1500;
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
    const chain = await modelChain(s, model);
    const json = !writer && task !== "summary";
    const enc = new TextEncoder();
    const say = (c: ReadableStreamDefaultController, note: string) => c.enqueue(enc.encode(`\u0001${note}\u0001`));
    const stream = new ReadableStream({
      async start(controller) {
        let text = "";
        let idx = 0;
        let rounds = 0;
        let lastError = "";
        // Relay: when a model runs out of tokens it hands over to the next model in the chain, which continues
        // from the exact point the text stopped. An error (rate limit, model down) also moves to the next model.
        const started = Date.now();
        // stay inside Vercel's 300 s limit: stop relaying with time left to close the stream cleanly
        const timeLeft = () => 285_000 - (Date.now() - started);
        while (rounds < chain.length + 4 && timeLeft() > 20_000) {
          const current = chain[Math.min(idx, chain.length - 1)];
          const meta: { finish?: string; model?: string } = {};
          const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
            { role: "system", content: SYSTEM },
            { role: "user", content: prompt },
          ];
          if (text) {
            messages.push(
              { role: "assistant", content: text },
              { role: "user", content: json
                ? "Jawabanmu terpotong. Lanjutkan JSON tepat dari karakter terakhir di atas, tanpa mengulang apa pun dan tanpa pembuka. Tulis hanya sisa JSON-nya."
                : "Tulisanmu terpotong. Lanjutkan tepat dari kata terakhir di atas, tanpa mengulang kalimat dan tanpa pembuka atau komentar." },
            );
          }
          let got = "";
          let thinking = false;
          if (!text && rounds === 0) say(controller, `Menghubungi ${current}…`);
          try {
            for await (const t of streamChat(s, messages, {
              model: current,
              // structured steps get room to finish their JSON even when a free reasoning model spends tokens thinking
              maxTokens: maxTokens ?? Math.max(s.max_tokens, writer ? 4096 : 8192),
              temperature: writer ? s.temperature : Math.min(s.temperature, 0.8),
              signal: req.signal,
              meta,
              firstTextMs: Math.min(75_000, timeLeft() - 10_000),
              onThinking: () => { if (!thinking) { thinking = true; say(controller, `${current} sedang berpikir…`); } },
            })) {
              got += t;
              controller.enqueue(enc.encode(t));
            }
          } catch (e) {
            if (req.signal.aborted) break;
            lastError = e instanceof Error ? e.message : String(e);
            text += got;
            idx++;
            rounds++;
            if (idx >= chain.length) break;
            say(controller, `${current} gagal (${lastError.slice(0, 120)}). Dilanjutkan oleh ${chain[idx]}…`);
            continue;
          }
          text += got;
          if (!got.trim()) {
            // the model ended without writing anything (all of its budget went to hidden reasoning): try the next one
            lastError = meta.finish === "length" ? "kehabisan token saat berpikir, belum menulis apa pun" : "selesai tanpa menulis apa pun";
            idx++;
            rounds++;
            if (idx >= chain.length) break;
            say(controller, `${current} ${lastError}. Dilanjutkan oleh ${chain[idx]}…`);
            continue;
          }
          lastError = "";
          if (meta.finish !== "length" || task === "summary") break;
          rounds++;
          const next = chain.length > 1 ? chain[(idx + 1) % chain.length] : current;
          idx = chain.indexOf(next);
          say(controller, `${meta.model || current} kehabisan token. Dilanjutkan oleh ${next}…`);
        }
        // The marker lets the client tell a failure apart from prose.
        if (!lastError && !text.trim() && timeLeft() <= 20_000) lastError = "Waktu habis sebelum ada model yang menjawab";
        if (lastError && text.trim()) say(controller, `Semua model gagal (${lastError.slice(0, 120)}). Tulisan berhenti di sini; klik Lanjutkan untuk mencoba lagi.`);
        if (lastError && !text.trim()) controller.enqueue(enc.encode(`\n\u0000ERROR:${lastError}`));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Model": model, "Cache-Control": "no-store" },
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
