"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Wand2 } from "lucide-react";
import { api, useGenerate } from "@/lib/client";
import { Strike } from "@/components/Strike";
import { ErrorBox, Field, SectionTitle, StreamBox } from "@/components/ui";

type Info = { title: string; premise: string; world: string; style: string; synopsis: string; target_chapters: number };

const IDEAS = [
  "Pemuda penggembala kerbau di lereng Merapi menemukan kitab jurus terlarang milik pendekar yang dikhianati Majapahit.",
  "Seorang pendekar wanita buta dari Lembah Ular mencari pembunuh gurunya, yang ternyata ketua perguruan aliran putih paling dihormati.",
  "Pusaka Keris Nagasasra hilang dari keraton Demak; tiga perguruan saling tuduh sementara golongan hitam bangkit dari Alas Roban.",
];

export default function NewNovel() {
  const router = useRouter();
  const gen = useGenerate();
  const [idea, setIdea] = useState("");
  const [chapters, setChapters] = useState(20);
  const [words, setWords] = useState(2000);
  const [info, setInfo] = useState<Info | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setError(null);
    const j = await gen.runJson<Info>({ task: "info", idea, chapters }, (x) => !!(x.title || x.premise));
    if (!j) return;
    const str = (v: unknown) => (v == null ? "" : String(v));
    setInfo({ title: str(j.title), premise: str(j.premise), world: str(j.world), style: str(j.style), synopsis: str(j.synopsis), target_chapters: Number(j.target_chapters) || chapters });
  }

  async function save(blank = false) {
    setSaving(true); setError(null);
    try {
      const body = blank || !info ? { title: idea.slice(0, 60) || "Tanpa Judul", idea, target_chapters: chapters, words_per_chapter: words } : { ...info, idea, words_per_chapter: words };
      const r = await api<{ id: number }>("/api/novels", { method: "POST", json: body });
      router.push(`/novel/${r.id}`);
    } catch (e) {
      setError((e as Error).message); setSaving(false);
    }
  }

  const set = (k: keyof Info) => (e: { target: { value: string } }) => setInfo((i) => (i ? { ...i, [k]: e.target.value } : i));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <SectionTitle kicker="Langkah 1" title="Tanam benih cerita" />
      <div className="card space-y-5 p-5 md:p-7">
        <Field label="Ide cerita" hint="Siapa tokohnya, apa yang ia kejar, dan di mana dunia persilatannya. Satu-dua kalimat cukup.">
          <textarea className="field min-h-32" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Contoh: Pewaris terakhir Perguruan Gagak Rimang harus merebut kembali kitab pusaka dari Datuk Sesat Bukit Tengkorak…" />
        </Field>
        <div className="flex flex-wrap gap-2">
          {IDEAS.map((x) => (
            <button key={x} onClick={() => setIdea(x)} className="rounded-full border-[1.5px] border-line bg-surface px-3 py-1.5 text-left text-xs text-ink-soft hover:border-ink">
              {x.slice(0, 64)}…
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Jumlah bab"><input type="number" min={3} max={200} className="field" value={chapters} onChange={(e) => setChapters(Number(e.target.value))} /></Field>
          <Field label="Kata per bab"><input type="number" min={500} max={8000} step={100} className="field" value={words} onChange={(e) => setWords(Number(e.target.value))} /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Strike onClick={generate} busy={gen.busy} disabled={!idea.trim()}>
            <Wand2 size={16} /> {gen.busy ? "Menempa…" : info ? "Tempa Ulang" : "Tempa Rancangan"}
          </Strike>
          <button className="btn-ghost" disabled={!idea.trim() || saving} onClick={() => save(true)}>Lewati, isi sendiri</button>
        </div>
        <StreamBox note={gen.note} text={gen.text} busy={gen.busy} onStop={gen.stop} />
        <ErrorBox message={gen.error || error} />
      </div>

      {info && !gen.busy && (
        <div className="card space-y-4 p-5 md:p-7">
          <SectionTitle kicker="Tinjau" title="Rancangan novel" />
          <Field label="Judul"><input className="field font-display text-xl font-bold" value={info.title} onChange={set("title")} /></Field>
          <Field label="Premis"><textarea className="field min-h-20" value={info.premise} onChange={set("premise")} /></Field>
          <Field label="Dunia persilatan & latar"><textarea className="field min-h-32" value={info.world} onChange={set("world")} /></Field>
          <Field label="Gaya penulisan"><textarea className="field min-h-20" value={info.style} onChange={set("style")} /></Field>
          <Field label="Sinopsis"><textarea className="field min-h-40" value={info.synopsis} onChange={set("synopsis")} /></Field>
          <div className="flex justify-end">
            <Strike variant="save" onClick={() => save()} busy={saving}>Simpan & Lanjut</Strike>
          </div>
        </div>
      )}
    </div>
  );
}
