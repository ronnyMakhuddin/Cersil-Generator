"use client";

import { useRef, useState } from "react";
import { Pause, Play, Rocket } from "lucide-react";
import { api, useGenerate } from "@/lib/client";
import type { Chapter, NovelBundle } from "@/lib/types";
import { Strike } from "@/components/Strike";
import { ErrorBox, RelayNote } from "@/components/ui";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const stripNotes = (t: string) => t.replace(/\u0001[^\u0001]*\u0001/g, "").trim();

/**
 * Autopilot: completes the outline, then writes, saves and summarises every unwritten chapter in order until the
 * novel is done. Each chapter is its own request (so no server time limit is hit), and each request relays across
 * models on the server when one runs out of tokens or fails. The browser tab has to stay open while it runs.
 */
export function AutoWrite({ b, setB }: { b: NovelBundle; setB: (b: NovelBundle) => void }) {
  const gen = useGenerate();
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef(false);

  const target = b.novel.target_chapters;
  const written = b.chapters.filter((c) => c.content.trim()).length;
  const pct = Math.round((written / Math.max(1, target)) * 100);

  async function withRetry<T>(label: string, fn: () => Promise<T | null>): Promise<T | null> {
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (stopRef.current) return null;
      const r = await fn();
      if (r) return r;
      if (attempt < 3) {
        setStep(`${label} gagal, mencoba lagi dalam ${attempt * 20} detik (percobaan ${attempt + 1}/3)…`);
        await sleep(attempt * 20_000);
      }
    }
    return null;
  }

  function fail() {
    setStep(null);
    setError("Berhenti setelah 3 percobaan: semua model sedang gagal. Biasanya kuota harian model gratis habis atau server model sibuk. Klik Lanjutkan Otomatis nanti untuk meneruskan dari bab terakhir, atau tambah model cadangan di Pengaturan.");
  }

  async function run() {
    stopRef.current = false;
    gen.setError(null);
    setRunning(true); setError(null);
    let bundle = await api<NovelBundle>(`/api/novels/${b.novel.id}`);
    try {
      for (;;) {
        if (stopRef.current) { setStep("Dijeda. Klik Lanjutkan Otomatis untuk meneruskan."); break; }
        const nums = bundle.chapters.map((c) => c.number);
        const last = nums.length ? Math.max(...nums) : 0;

        // 0) a cast, if there is none yet, so the chapters have people to write about
        if (!bundle.characters.length) {
          setStep("Memanggil tokoh dan perguruan…");
          type Cast = { factions?: Record<string, unknown>[]; characters?: Record<string, unknown>[] };
          const j = await withRetry("Tokoh", () => gen.runJson<Cast>({ task: "cast", novelId: b.novel.id }, (x) => !!x.characters?.length));
          if (!j) { if (!stopRef.current) fail(); break; }
          if (j.factions?.length) await api(`/api/novels/${b.novel.id}/save`, { method: "PUT", json: { kind: "factions", items: j.factions.filter((f) => f?.name) } });
          bundle = await api<NovelBundle>(`/api/novels/${b.novel.id}/save`, { method: "PUT", json: { kind: "characters", items: (j.characters || []).filter((c) => c?.name) } });
          setB(bundle);
          continue;
        }

        // 1) the outline first, ten chapters at a time
        if (last < target) {
          const from = last + 1, to = Math.min(target, from + 9);
          setStep(`Menyusun kerangka Bab ${from}–${to}…`);
          type Row = Pick<Chapter, "number" | "title" | "plan">;
          const pick = (x: { chapters?: Row[] } | Row[]) => (Array.isArray(x) ? x : x?.chapters || []).filter((c) => c && (c.title || c.plan));
          const j = await withRetry("Kerangka", () => gen.runJson<{ chapters?: Row[] } | Row[]>({ task: "outline", novelId: b.novel.id, from, to }, (x) => pick(x).length > 0));
          if (!j) { if (!stopRef.current) fail(); break; }
          const items = pick(j).map((c, i) => ({ number: Number(c.number) || from + i, title: String(c.title || ""), plan: String(c.plan || "") }))
            .filter((c) => c.number >= from && c.number <= to);
          bundle = await api<NovelBundle>(`/api/novels/${b.novel.id}/save`, { method: "PUT", json: { kind: "outline", items } });
          setB(bundle);
          continue;
        }

        // 2) the next chapter without prose
        const next = bundle.chapters.find((c) => !c.content.trim());
        if (!next) { setStep(`Selesai! ${bundle.chapters.length} bab sudah ditulis.`); break; }
        setStep(`Menulis Bab ${next.number}${next.title ? ` – ${next.title}` : ""}…`);
        const text = await withRetry(`Bab ${next.number}`, async () => {
          const out = await gen.run({ task: "chapter", novelId: b.novel.id, number: next.number });
          return out && out.trim().split(/\s+/).length > 150 ? out.trim() : null;
        });
        if (!text) { if (!stopRef.current) fail(); break; }
        bundle = await api<NovelBundle>(`/api/novels/${b.novel.id}/chapters/${next.number}`, { method: "PATCH", json: { content: text } });
        setB(bundle);

        // 3) a continuity summary, so the next chapter knows what happened
        setStep(`Meringkas Bab ${next.number}…`);
        try {
          const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task: "summary", title: next.title, content: text }) });
          const sum = stripNotes(await res.text());
          if (res.ok && sum && !sum.includes("\u0000ERROR:")) {
            bundle = await api<NovelBundle>(`/api/novels/${b.novel.id}/chapters/${next.number}`, { method: "PATCH", json: { summary: sum } });
            setB(bundle);
          }
        } catch { /* the plan stands in for a missing summary */ }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  function stop() {
    stopRef.current = true;
    gen.stop();
  }

  const done = written >= target && b.chapters.length >= target;
  return (
    <div className="card space-y-3 border-seal p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Rocket className="text-seal" size={20} />
        <div className="mr-auto">
          <p className="font-display text-xl font-bold leading-tight">Tulis Otomatis sampai Selesai</p>
          <p className="text-xs text-muted">Tokoh dan kerangka dilengkapi bila belum ada, lalu setiap bab ditulis, disimpan, dan diringkas berurutan. Bila model kehabisan token atau gagal, tulisan dilanjutkan model lain. Biarkan tab ini terbuka.</p>
        </div>
        {running ? (
          <button className="btn-ghost border-[1.5px] border-ink" onClick={stop}><Pause size={15} /> Jeda</button>
        ) : (
          <Strike onClick={run} disabled={done}><Play size={15} /> {done ? "Novel selesai" : written ? "Lanjutkan Otomatis" : "Mulai Otomatis"}</Strike>
        )}
      </div>
      <div>
        <div className="mb-1 flex justify-between text-xs font-semibold text-muted"><span>{written}/{target} bab ditulis</span><span>{pct}%</span></div>
        <div className="h-2.5 overflow-hidden rounded-full border border-ink bg-sunk"><div className="h-full bg-seal transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      {step && <p className={`text-sm font-semibold ${running ? "text-ink-soft" : "text-jade"}`}>{step}</p>}
      <RelayNote note={gen.note} />
      {running && gen.text && (
        <pre className="caret max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-sunk/60 p-3 font-prose text-[13px] leading-relaxed text-ink-soft">{gen.text.slice(-1200)}</pre>
      )}
      <ErrorBox message={error} onClose={() => setError(null)} />
    </div>
  );
}
