"use client";

import { useState } from "react";
import { ArrowRight, Plus, Shield, Swords, Trash2, Wand2 } from "lucide-react";
import { api, parseJson, useGenerate } from "@/lib/client";
import type { Character, Faction, NovelBundle } from "@/lib/types";
import { Strike } from "@/components/Strike";
import { ErrorBox, Field, SectionTitle, StreamBox } from "@/components/ui";

const blankF: Faction = { name: "", kind: "perguruan", alignment: "aliran putih", base: "", description: "" };
const blankC: Character = { name: "", alias: "", role: "", faction: "", jurus: "", weapon: "", personality: "", background: "", goal: "" };
const str = (v: unknown) => (v == null ? "" : Array.isArray(v) ? v.join(", ") : String(v));
const normF = (f: Partial<Faction>): Faction => ({ ...blankF, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, str(v)])) });
const normC = (c: Partial<Character>): Character => ({ ...blankC, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, str(v)])) });

const tone = (a: string) => (/hitam|sesat/i.test(a) ? "text-seal" : /putih|lurus/i.test(a) ? "text-jade" : "text-gold");

export function CastTab({ b, setB, next }: { b: NovelBundle; setB: (b: NovelBundle) => void; next: () => void }) {
  const gen = useGenerate();
  const [factions, setFactions] = useState<Faction[]>(b.factions);
  const [chars, setChars] = useState<Character[]>(b.characters);
  const [hint, setHint] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(factions) !== JSON.stringify(b.factions) || JSON.stringify(chars) !== JSON.stringify(b.characters);

  async function generate() {
    setError(null);
    const out = await gen.run({ task: "cast", novelId: b.novel.id, hint });
    if (!out) return;
    const j = parseJson<{ factions?: Faction[]; characters?: Character[] }>(out);
    if (!j || (!j.factions && !j.characters)) return setError("Jawaban model bukan JSON yang rapi. Coba tempa ulang atau ganti model.");
    if (j.factions?.length) setFactions(j.factions.map(normF));
    if (j.characters?.length) setChars(j.characters.map(normC));
  }

  async function save() {
    setSaving(true); setError(null);
    try {
      await api(`/api/novels/${b.novel.id}/save`, { method: "PUT", json: { kind: "factions", items: factions } });
      const r = await api<NovelBundle>(`/api/novels/${b.novel.id}/save`, { method: "PUT", json: { kind: "characters", items: chars } });
      setB(r); setFactions(r.factions); setChars(r.characters);
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }

  const upF = (i: number, k: keyof Faction) => (e: { target: { value: string } }) => setFactions(factions.map((f, j) => (j === i ? { ...f, [k]: e.target.value } : f)));
  const upC = (i: number, k: keyof Character) => (e: { target: { value: string } }) => setChars(chars.map((c, j) => (j === i ? { ...c, [k]: e.target.value } : c)));

  return (
    <div className="space-y-6">
      <div className="card space-y-4 p-5 md:p-7">
        <Field label="Arahan untuk AI (opsional)" hint="Contoh: antagonis seorang adipati, ada perguruan perempuan dari pesisir utara, tokoh utama memakai cambuk.">
          <input className="field" value={hint} onChange={(e) => setHint(e.target.value)} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Strike onClick={generate} busy={gen.busy}><Wand2 size={16} /> {gen.busy ? "Memanggil para pendekar…" : chars.length ? "Tempa Ulang Tokoh" : "Tempa Tokoh & Perguruan"}</Strike>
          <Strike variant="save" onClick={save} busy={saving} disabled={!dirty}>Simpan Semua</Strike>
          {dirty && <span className="text-xs font-semibold text-seal">Ada perubahan yang belum disimpan</span>}
          <button className="btn-ghost ml-auto" onClick={next}>Lanjut ke Kerangka <ArrowRight size={15} /></button>
        </div>
        <StreamBox text={gen.text} busy={gen.busy} onStop={gen.stop} />
        <ErrorBox message={gen.error || error} />
      </div>

      <section>
        <SectionTitle kicker="Peta kekuatan" title="Perguruan & Golongan">
          <button className="btn-ghost border-[1.5px] border-ink" onClick={() => setFactions([...factions, { ...blankF }])}><Plus size={15} /> Tambah</button>
        </SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          {factions.map((f, i) => (
            <div key={i} className="card space-y-3 p-4">
              <div className="flex items-center gap-2">
                <Shield size={18} className={tone(f.alignment)} />
                <input className="field !border-transparent !bg-transparent !px-1 font-display text-xl font-bold" value={f.name} onChange={upF(i, "name")} placeholder="Nama perguruan" />
                <button aria-label="Hapus" className="btn-ghost !p-2 text-muted" onClick={() => setFactions(factions.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input className="field !text-xs" value={f.kind} onChange={upF(i, "kind")} placeholder="jenis" />
                <input className={`field !text-xs font-semibold ${tone(f.alignment)}`} value={f.alignment} onChange={upF(i, "alignment")} placeholder="aliran" />
                <input className="field !text-xs" value={f.base} onChange={upF(i, "base")} placeholder="markas" />
              </div>
              <textarea className="field min-h-20 !text-[13px]" value={f.description} onChange={upF(i, "description")} placeholder="Sejarah, ilmu andalan, tokoh kunci…" />
            </div>
          ))}
          {factions.length === 0 && <p className="text-sm text-muted">Belum ada perguruan.</p>}
        </div>
      </section>

      <section>
        <SectionTitle kicker="Para pendekar" title="Tokoh">
          <button className="btn-ghost border-[1.5px] border-ink" onClick={() => setChars([...chars, { ...blankC }])}><Plus size={15} /> Tambah</button>
        </SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          {chars.map((c, i) => (
            <div key={i} className="card space-y-3 p-4">
              <div className="flex items-start gap-2">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-sunk font-display text-xl font-bold">{c.name.trim()[0] || "?"}</div>
                <div className="min-w-0 flex-1">
                  <input className="field !border-transparent !bg-transparent !px-1 !py-0.5 font-display text-xl font-bold" value={c.name} onChange={upC(i, "name")} placeholder="Nama tokoh" />
                  <input className="field !border-transparent !bg-transparent !px-1 !py-0.5 !text-xs italic text-muted" value={c.alias} onChange={upC(i, "alias")} placeholder="julukan" />
                </div>
                <button aria-label="Hapus" className="btn-ghost !p-2 text-muted" onClick={() => setChars(chars.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className="field !text-xs font-semibold" value={c.role} onChange={upC(i, "role")} placeholder="peran" />
                <input className="field !text-xs" list="faction-names" value={c.faction} onChange={upC(i, "faction")} placeholder="perguruan" />
              </div>
              <div className="flex items-center gap-2"><Swords size={15} className="shrink-0 text-seal" /><input className="field !text-[13px]" value={c.jurus} onChange={upC(i, "jurus")} placeholder="jurus andalan" /></div>
              <input className="field !text-[13px]" value={c.weapon} onChange={upC(i, "weapon")} placeholder="senjata / pusaka" />
              <textarea className="field min-h-14 !text-[13px]" value={c.personality} onChange={upC(i, "personality")} placeholder="watak" />
              <textarea className="field min-h-16 !text-[13px]" value={c.background} onChange={upC(i, "background")} placeholder="latar belakang" />
              <input className="field !text-[13px]" value={c.goal} onChange={upC(i, "goal")} placeholder="tujuan" />
            </div>
          ))}
          {chars.length === 0 && <p className="text-sm text-muted">Belum ada tokoh.</p>}
        </div>
        <datalist id="faction-names">{factions.map((f) => <option key={f.name} value={f.name} />)}</datalist>
      </section>
    </div>
  );
}
