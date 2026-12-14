"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FastForward, NotebookPen, Wand2 } from "lucide-react";
import { api, useGenerate } from "@/lib/client";
import type { NovelBundle } from "@/lib/types";
import { Strike } from "@/components/Strike";
import { ErrorBox, Field, RelayNote } from "@/components/ui";
import { AutoWrite } from "./AutoWrite";

const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const draftKey = (id: number, n: number) => `cersil-draft-${id}-${n}`;

export function WriteTab({ b, setB }: { b: NovelBundle; setB: (b: NovelBundle) => void }) {
  const gen = useGenerate();
  const firstOpen = b.chapters.find((c) => !c.content.trim())?.number ?? b.chapters[0]?.number ?? 1;
  const [num, setNum] = useState(firstOpen);
  const ch = useMemo(() => b.chapters.find((c) => c.number === num), [b.chapters, num]);
  const [content, setContent] = useState(ch?.content || "");
  const [summary, setSummary] = useState(ch?.summary || "");
  const [hint, setHint] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const lastSaved = useRef(ch?.content || "");
  const dirty = content !== (ch?.content || "") || summary !== (ch?.summary || "");

  // switch chapter: load saved text, or an unsaved local draft if one exists
  useEffect(() => {
    const saved = b.chapters.find((c) => c.number === num);
    const draft = localStorage.getItem(draftKey(b.novel.id, num));
    setContent(draft && draft !== saved?.content ? draft : saved?.content || ""); // eslint-disable-line react-hooks/set-state-in-effect
    setSummary(saved?.summary || "");
    lastSaved.current = saved?.content || "";
    setStatus(draft && draft !== saved?.content ? "Memulihkan draf yang belum disimpan dari peramban ini." : null);
  }, [num]); // eslint-disable-line react-hooks/exhaustive-deps

  // when the autopilot writes the chapter that is open here, show it, unless it was edited by hand
  useEffect(() => {
    const saved = ch?.content || "";
    const ref = lastSaved;
    if (saved === ref.current) return;
    if (content === ref.current) setContent(saved);
    ref.current = saved;
  }, [ch?.content]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!summary.trim() && ch?.summary) setSummary(ch.summary);
  }, [ch?.summary]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (content && content !== ch?.content) localStorage.setItem(draftKey(b.novel.id, num), content);
  }, [content]); // eslint-disable-line react-hooks/exhaustive-deps

  async function write() {
    if (content.trim() && !confirm("Naskah bab ini akan diganti dengan tulisan baru. Lanjutkan?")) return;
    setError(null); setStatus(null);
    const out = await gen.run({ task: "chapter", novelId: b.novel.id, number: num, hint }, (t) => {
      setContent(t);
      const el = area.current; if (el) el.scrollTop = el.scrollHeight;
    });
    if (out) setContent(out.trim());
  }

  async function cont() {
    setError(null);
    const base = content.replace(/\s+$/, "");
    const out = await gen.run({ task: "continue", novelId: b.novel.id, number: num, content: base, hint }, (t) => {
      setContent(`${base}\n\n${t}`);
      const el = area.current; if (el) el.scrollTop = el.scrollHeight;
    });
    if (out) setContent(`${base}\n\n${out.trim()}`);
  }

  async function save() {
    setSaving(true); setError(null); setStatus(null);
    try {
      let r = await api<NovelBundle>(`/api/novels/${b.novel.id}/chapters/${num}`, { method: "PATCH", json: { content, summary } });
      localStorage.removeItem(draftKey(b.novel.id, num));
      setB(r);
      // refresh the continuity summary after a save, so the next chapter knows what happened
      if (content.trim() && (!summary.trim() || content !== ch?.content)) {
        setStatus("Tersimpan. Membuat ringkasan untuk kesinambungan bab berikutnya…");
        const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task: "summary", title: ch?.title, content }) });
        const t = (await res.text()).replace(/\u0001[^\u0001]*\u0001/g, "").trim();
        if (res.ok && t && !t.includes("\u0000ERROR:")) {
          setSummary(t);
          r = await api<NovelBundle>(`/api/novels/${b.novel.id}/chapters/${num}`, { method: "PATCH", json: { summary: t } });
          setB(r);
          setStatus("Tersimpan, ringkasan diperbarui.");
        } else setStatus("Tersimpan. Ringkasan otomatis gagal; isi manual bila perlu.");
      } else setStatus("Tersimpan.");
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }

  if (!b.chapters.length) {
    return (
      <div className="space-y-6">
      <AutoWrite b={b} setB={setB} />
      <div className="card flex flex-col items-center gap-3 p-10 text-center">
        <NotebookPen size={36} className="text-muted" />
        <p className="font-display text-2xl font-semibold">Susun kerangka bab dulu.</p>
        <p className="text-sm text-muted">Naskah ditulis per bab mengikuti rencana di Kerangka Bab, atau pakai Tulis Otomatis di atas.</p>
      </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
    <AutoWrite b={b} setB={setB} />
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <aside className="card h-max p-3 lg:sticky lg:top-24">
        <p className="label px-2 pt-1">Daftar bab</p>
        <ul className="max-h-[60vh] space-y-1 overflow-y-auto">
          {b.chapters.map((c) => (
            <li key={c.number}>
              <button
                onClick={() => { if (!dirty || confirm("Ada perubahan belum disimpan (tetap tersimpan sebagai draf di peramban). Pindah bab?")) setNum(c.number); }}
                disabled={gen.busy}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] ${c.number === num ? "bg-ink text-surface" : "hover:bg-sunk"}`}
              >
                <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${c.content.trim() ? "bg-jade text-surface" : "border border-current"}`}>{c.number}</span>
                <span className="truncate">{c.title || `Bab ${c.number}`}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="space-y-4">
        <div className="card space-y-3 p-5">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-seal">Bab {num}</p>
          <h2 className="font-display text-3xl font-bold leading-tight">{ch?.title || `Bab ${num}`}</h2>
          <p className="text-sm text-ink-soft">{ch?.plan || "Belum ada rencana untuk bab ini."}</p>
          <Field label="Arahan tambahan (opsional)">
            <input className="field" value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Contoh: perpanjang duel di jembatan, akhiri dengan kemunculan sosok bertopeng" />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Strike onClick={write} busy={gen.busy}><Wand2 size={16} /> {gen.busy ? "Menulis…" : content.trim() ? "Tulis Ulang Bab" : "Tulis Bab Ini"}</Strike>
            <Strike variant="quiet" onClick={cont} busy={gen.busy} disabled={!content.trim()}><FastForward size={15} /> Lanjutkan</Strike>
            {gen.busy && <button className="btn-ghost text-seal" onClick={gen.stop}>Hentikan</button>}
            <Strike variant="save" onClick={save} busy={saving} disabled={!dirty || gen.busy}>Simpan Bab</Strike>
          </div>
          <RelayNote note={gen.note} />
          <ErrorBox message={gen.error || error} />
          {status && <p className="text-xs font-semibold text-jade">{status}</p>}
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b-[1.5px] border-line bg-sunk/50 px-4 py-2 text-xs font-semibold text-muted">
            <span>{words(content).toLocaleString("id-ID")} kata · target {b.novel.words_per_chapter.toLocaleString("id-ID")}</span>
            {dirty && !gen.busy && <span className="text-seal">belum disimpan</span>}
          </div>
          <textarea
            ref={area}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            readOnly={gen.busy}
            className="prose-silat block min-h-[60vh] w-full resize-y bg-[#fffdf8] px-5 py-5 focus:outline-none md:px-10"
            placeholder="Naskah bab akan muncul di sini. Kamu juga bisa menulis sendiri."
          />
        </div>

        <div className="card p-5">
          <Field label="Ringkasan bab (dipakai AI untuk menjaga kesinambungan)">
            <textarea className="field min-h-24 !text-[13px]" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Terisi otomatis setelah bab disimpan." />
          </Field>
        </div>
      </section>
    </div>
    </div>
  );
}
