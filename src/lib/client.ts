"use client";

import { useCallback, useRef, useState } from "react";
import { extractJson } from "./json";

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Galat ${res.status}`);
  return j as T;
}

/** Streams one AI step from /api/generate, exposing the text as it arrives. */
export function useGenerate() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  const run = useCallback(async (body: Record<string, unknown>, onChunk?: (all: string) => void) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setBusy(true); setError(null); setText(""); setNote(null);
    let all = "";
    let raw = "";
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: c.signal });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Galat ${res.status}`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        raw += dec.decode(value, { stream: true });
        const cut = raw.indexOf("\u0000ERROR:");
        if (cut >= 0) throw new Error(raw.slice(cut + 7));
        // \u0001…\u0001 segments are relay notes from the server (model switched), not story text
        const notes = [...raw.matchAll(/\u0001([^\u0001]*)\u0001/g)];
        if (notes.length) setNote(notes[notes.length - 1][1]);
        all = raw.replace(/\u0001[^\u0001]*(\u0001|$)/g, "");
        setText(all);
        onChunk?.(all);
      }
      if (!all.trim()) throw new Error("Model tidak mengirim jawaban. Coba lagi atau ganti model di Pengaturan.");
      return all;
    } catch (e) {
      if ((e as Error).name === "AbortError") return all || null;
      setError((e as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  /** Runs a structured step and parses its JSON; asks the model a second time if the first reply has none. */
  const runJson = useCallback(async <T,>(body: Record<string, unknown>, ok: (j: T) => boolean = () => true): Promise<T | null> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const out = await run(body);
      if (out === null) return null;
      const j = parseJson<T>(out);
      if (j && ok(j)) return j;
      if (ctrl.current?.signal.aborted) return null;
    }
    setError("Model dua kali tidak mengirim JSON yang rapi. Coba lagi, atau pilih model lain di Pengaturan.");
    return null;
  }, [run]);

  const stop = useCallback(() => ctrl.current?.abort(), []);
  return { text, busy, error, note, run, runJson, stop, setError };
}

export function parseJson<T>(text: string): T | null {
  try { return extractJson<T>(text); } catch { return null; }
}
