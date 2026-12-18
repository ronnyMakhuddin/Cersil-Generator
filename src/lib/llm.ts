import { db } from "./db";
import type { Settings } from "./types";

export const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";
export const DEFAULT_MODEL = "openrouter/free";

export async function getSettings(): Promise<Settings> {
  const q = await db();
  const rows = (await q`SELECT base_url, api_key, model, writer_model, fallback_models, temperature, max_tokens, style_note FROM settings WHERE id = 1`) as Settings[];
  return rows[0];
}

/** The key saved in Settings wins; otherwise the server environment's key is used. */
export function resolveKey(s: Pick<Settings, "api_key" | "base_url">, base = s.base_url) {
  if (s.api_key) return s.api_key;
  if (process.env.LLM_API_KEY) return process.env.LLM_API_KEY;
  // The server's OpenRouter key is only ever sent to OpenRouter, so changing the base URL in Settings can't leak it.
  let host = "";
  try { host = new URL(base || DEFAULT_BASE_URL).hostname; } catch {}
  return host === "openrouter.ai" ? process.env.OPENROUTER_API_KEY || "" : "";
}

type Msg = { role: "system" | "user" | "assistant"; content: string };

function headers(key: string) {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (key) h.Authorization = `Bearer ${key}`;
  // OpenRouter uses these to show the app name on its dashboard; other providers ignore them.
  h["HTTP-Referer"] = process.env.APP_URL || "https://cersil-generator.vercel.app";
  h["X-Title"] = "Cersil Generator";
  return h;
}

async function errorText(res: Response) {
  const raw = await res.text();
  try {
    const j = JSON.parse(raw);
    return j?.error?.message || j?.message || raw;
  } catch {
    return raw;
  }
}

/**
 * Streams an OpenAI-compatible chat completion and yields text deltas.
 * Works with OpenRouter, Groq, Together, DeepSeek, OpenAI, a local Ollama, and anything else that speaks /chat/completions.
 */
export async function* streamChat(
  s: Settings,
  messages: Msg[],
  opts: {
    model?: string; temperature?: number; maxTokens?: number; signal?: AbortSignal;
    meta?: { finish?: string; model?: string };
    /** called while the model streams hidden reasoning instead of text */
    onThinking?: () => void;
    /** give up when no visible text has arrived after this many ms (default 75 s) */
    firstTextMs?: number;
  } = {},
): AsyncGenerator<string> {
  const base = (s.base_url || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const key = resolveKey(s, base);
  if (!key && base.includes("openrouter.ai")) {
    throw new Error("API key OpenRouter belum diisi. Buat key gratis di openrouter.ai/keys lalu simpan di Pengaturan.");
  }
  // A stuck free model must not hold the whole request: abort when nothing arrives for a while,
  // or when no visible text has come after firstTextMs, so the relay can move to the next model.
  const ctrl = new AbortController();
  const onOuterAbort = () => ctrl.abort(new Error("dibatalkan"));
  opts.signal?.addEventListener("abort", onOuterAbort);
  let why = "";
  const kill = (reason: string) => { why = reason; ctrl.abort(new Error(reason)); };
  const IDLE_MS = 40_000;
  let idle = setTimeout(() => kill(`tidak ada respons selama ${IDLE_MS / 1000} detik`), IDLE_MS);
  const bump = () => { clearTimeout(idle); idle = setTimeout(() => kill(`tidak ada respons selama ${IDLE_MS / 1000} detik`), IDLE_MS); };
  const firstMs = opts.firstTextMs ?? 75_000;
  const firstText = setTimeout(() => kill(`belum menulis apa pun setelah ${Math.round(firstMs / 1000)} detik`), firstMs);
  const cleanup = () => { clearTimeout(idle); clearTimeout(firstText); opts.signal?.removeEventListener("abort", onOuterAbort); };
  try {
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: headers(key),
    signal: ctrl.signal,
    body: JSON.stringify({
      model: opts.model || s.model || DEFAULT_MODEL,
      messages,
      temperature: opts.temperature ?? s.temperature,
      max_tokens: opts.maxTokens ?? s.max_tokens,
      stream: true,
      // Free routers often land on reasoning models that spend the whole budget thinking and never write.
      // OpenRouter's low effort caps thinking at about a fifth of max_tokens; other providers don't get the field.
      ...(base.includes("openrouter.ai") ? { reasoning: { effort: "low" } } : {}),
    }),
  });
  if (!res.ok || !res.body) throw new Error(`Model menolak permintaan (${res.status}): ${await errorText(res)}`);

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  // Some free reasoning models put their thinking inline as <think>…</think>; the tags can be split across chunks.
  let inThink = false;
  let pending = "";
  const drainThink = () => {
    let out = "";
    for (;;) {
      if (inThink) {
        const e = pending.indexOf("</think>");
        if (e < 0) { pending = pending.slice(-7); return out; }
        pending = pending.slice(e + 8); inThink = false;
      } else {
        const b = pending.indexOf("<think>");
        if (b >= 0) { out += pending.slice(0, b); pending = pending.slice(b + 7); inThink = true; continue; }
        // hold back a tail that could be the start of a split "<think>" tag
        const lt = pending.lastIndexOf("<");
        const hold = lt >= 0 && pending.length - lt < 7 && "<think>".startsWith(pending.slice(lt)) ? pending.length - lt : 0;
        out += pending.slice(0, pending.length - hold);
        pending = pending.slice(pending.length - hold);
        return out;
      }
    }
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bump();
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") { if (!inThink && pending) yield pending; return; }
      let j;
      try { j = JSON.parse(data); } catch { continue; }
      if (j.error) throw new Error(j.error.message || "Model mengirim galat.");
      if (opts.meta) {
        const fr = j.choices?.[0]?.finish_reason;
        if (fr) opts.meta.finish = fr;
        if (j.model) opts.meta.model = j.model;
      }
      const delta = j.choices?.[0]?.delta || {};
      if (delta.reasoning || delta.reasoning_content) opts.onThinking?.();
      const t: string = delta.content ?? "";
      if (!t) continue;
      clearTimeout(firstText);
      pending += t;
      const out = drainThink();
      if (out) yield out;
    }
  }
  if (!inThink && pending) yield pending;
  } catch (e) {
    if (why) throw new Error(`Model ${why}`);
    throw e;
  } finally {
    cleanup();
  }
}

let freeCache: { at: number; ids: string[] } | null = null;

/** Free OpenRouter models, newest list cached for an hour. Used as automatic relay partners. */
async function freeOpenRouterModels(): Promise<string[]> {
  if (freeCache && Date.now() - freeCache.at < 3600_000) return freeCache.ids;
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(5000) });
    const j = await res.json();
    type M = { id: string; context_length?: number; pricing?: { prompt?: string; completion?: string } };
    const ids = ((j.data || []) as M[])
      .filter((m) => m.id.endsWith(":free") && (m.context_length || 0) >= 16000)
      .sort((x, y) => (y.context_length || 0) - (x.context_length || 0))
      .map((m) => m.id);
    freeCache = { at: Date.now(), ids };
    return ids;
  } catch {
    return freeCache?.ids || [];
  }
}

/**
 * The models to try in order: the chosen one, then the fallbacks from Settings (comma or newline separated).
 * With no fallbacks set on OpenRouter, the free router and up to six free models are used, so writing keeps going.
 */
export async function modelChain(s: Settings, primary: string) {
  const extra = (s.fallback_models || "").split(/[\n,]+/).map((m) => m.trim()).filter(Boolean);
  const isOpenRouter = (s.base_url || DEFAULT_BASE_URL).includes("openrouter.ai");
  if (!extra.length && isOpenRouter) {
    extra.push(DEFAULT_MODEL, ...(await freeOpenRouterModels()).slice(0, 6));
  }
  return [...new Set([primary, ...extra])];
}

export async function completeChat(s: Settings, messages: Msg[], opts: Parameters<typeof streamChat>[2] = {}) {
  let out = "";
  for await (const t of streamChat(s, messages, opts)) out += t;
  return out;
}
