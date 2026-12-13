"use client";

import { useState } from "react";
import { ArrowRight, Plus, Trash2, Wand2 } from "lucide-react";
import { api, parseJson, useGenerate } from "@/lib/client";
import type { Chapter, NovelBundle } from "@/lib/types";
import { Strike } from "@/components/Strike";
import { ErrorBox, Field, StreamBox } from "@/components/ui";

type Row = Pick<Chapter, "number" | "title" | "plan"> & { written?: boolean };
const toRows = (b: NovelBundle): Row[] => b.chapters.map((c) => ({ number: c.number, title: c.title, plan: c.plan, written: !!c.content.trim() }));

export function OutlineTab({ b, setB, next }: { b: NovelBundle; setB: (b: NovelBundle) => void; next: () => void }) {
  const gen = useGenerate();
  const [rows, setRows] = useState<Row[]>(toRows(b));
  const [hint, setHint] = useState("");
  const [batch, setBatch] = useState(10);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = b.novel.target_chapters;
  const last = rows.reduce((m, r) => Math.max(m, r.number), 0);
  const from = last + 1;
  const to = Math.min(target, from + batch - 1);
  const dirty = JSON.stringify(rows.map(({ number, title, plan }) => ({ number, title, plan }))) !== JSON.stringify(b.chapters.map(({ number, title, plan }) => ({ number, title, plan })));

  async function persist(list: Row[]) {
    const r = await api<NovelBundle>(`/api/novels/${b.novel.id}/save`, { method: "PUT", json: { kind: "outline", items: list } });
    setB(r); setRows(toRows(r));
  }

  async function generate() {
    setError(null);
    // save edits first, so the model plans on top of what is on screen
    if (dirty) await persist(rows).catch(() => {});
    const out = await gen.run({ task: "outline", novelId: b.novel.id, from, to, hint });
    if (!out) return;
    const j = parseJson<{ chapters?: Row[] } | Row[]>(out);
    const list = Array.isArray(j) ? j : j?.chapters;
    if (!list?.length) return setError("Jawaban model bukan JSON yang rapi. Coba tempa ulang atau ganti model.");
    const fresh = list.map((c, i) => ({ number: Number(c.number) || from + i, title: String(c.title || ""), plan: String(c.plan || (c as { summary?: string }).summary || "") }));
    const merged = [...rows.filter((r) => !fresh.some((f) => f.number === r.number)), ...fresh].sort((a, z) => a.number - z.number);
    setSaving(true);
    try { await persist(merged); } catch (e) { setRows(merged); setError((e as Error).message); } finally { setSaving(false); }
  }

  async function save() {
    setSaving(true); setError(null);
    try { await persist(rows); } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }

  async function removeRow(n: number) {
    const r = rows.find((x) => x.number === n);
    if (r?.written && !confirm(`Bab ${n} sudah punya naskah. Hapus bab beserta naskahnya?`)) return;
    if (b.chapters.some((c) => c.number === n)) {
      const nb = await api<NovelBundle>(`/api/novels/${b.novel.id}/chapters/${n}`, { method: "DELETE" });
      setB(nb);
    }
    setRows(rows.filter((x) => x.number !== n));
  }

  const up = (n: number, k: "title" | "plan") => (e: { target: { value: string } }) => setRows(rows.map((r) => (r.number === n ? { ...r, [k]: e.target.value } : r)));

  return (
    <div className="space-y-6">
      <div className="card space-y-4 p-5 md:p-7">
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field label="Arahan untuk AI (opsional)" hint="Contoh: bab-bab ini fokus pada turnamen di Gunung Lawu, tokoh utama kalah dulu sebelum bangkit.">
            <input className="field" value={hint} onChange={(e) => setHint(e.target.value)} />
          </Field>
          <Field label="Bab per tempa"><input type="number" min={1} max={15} className="field" value={batch} onChange={(e) => setBatch(Math.min(15, Math.max(1, Number(e.target.value))))} /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Strike onClick={generate} busy={gen.busy || saving} disabled={from > target}>
            <Wand2 size={16} /> {from > target ? "Kerangka lengkap" : gen.busy ? "Menyusun kerangka…" : `Tempa Bab ${from}${to > from ? `–${to}` : ""}`}
          </Strike>
          <Strike variant="save" onClick={save} busy={saving} disabled={!dirty}>Simpan Kerangka</Strike>
          <span className="text-xs font-semibold text-muted">{rows.length}/{target} bab</span>
          <button className="btn-ghost ml-auto" onClick={next}>Lanjut ke Naskah <ArrowRight size={15} /></button>
        </div>
        <StreamBox text={gen.text} busy={gen.busy} onStop={gen.stop} label="Menyusun kerangka" />
        <ErrorBox message={gen.error || error} />
      </div>

      <ol className="relative space-y-3 border-l-2 border-ink pl-6">
        {rows.map((r) => (
          <li key={r.number} className="card relative p-4">
            <span className={`absolute -left-[38px] top-4 grid h-7 w-7 place-items-center rounded-full border-[1.5px] border-ink text-xs font-bold ${r.written ? "bg-jade text-surface" : "bg-surface"}`}>{r.number}</span>
            <div className="flex items-center gap-2">
              <input className="field !border-transparent !bg-transparent !px-1 font-display text-lg font-bold" value={r.title} onChange={up(r.number, "title")} placeholder={`Judul bab ${r.number}`} />
              {r.written && <span className="chip text-jade">ditulis</span>}
              <button aria-label="Hapus bab" className="btn-ghost !p-2 text-muted" onClick={() => removeRow(r.number)}><Trash2 size={15} /></button>
            </div>
            <textarea className="field mt-2 min-h-20 !text-[13px]" value={r.plan} onChange={up(r.number, "plan")} placeholder="Rencana adegan bab ini…" />
          </li>
        ))}
        <li>
          <button className="btn-ghost border-[1.5px] border-dashed border-ink" onClick={() => setRows([...rows, { number: last + 1, title: "", plan: "" }])}><Plus size={15} /> Tambah bab manual</button>
        </li>
      </ol>
    </div>
  );
}
