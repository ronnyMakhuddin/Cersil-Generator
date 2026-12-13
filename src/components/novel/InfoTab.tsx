"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import type { Novel, NovelBundle } from "@/lib/types";
import { Strike } from "@/components/Strike";
import { ErrorBox, Field } from "@/components/ui";

export function InfoTab({ b, setB, next }: { b: NovelBundle; setB: (b: NovelBundle) => void; next: () => void }) {
  const router = useRouter();
  const [n, setN] = useState<Novel>(b.novel);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(n) !== JSON.stringify(b.novel);
  const up = (k: keyof Novel) => (e: { target: { value: string } }) => setN({ ...n, [k]: e.target.value });

  async function save() {
    setSaving(true); setError(null);
    try { const r = await api<NovelBundle>(`/api/novels/${n.id}`, { method: "PATCH", json: n }); setB(r); setN(r.novel); }
    catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }
  async function remove() {
    if (!confirm(`Hapus "${n.title}" beserta semua tokoh dan naskahnya? Ini tidak bisa dibatalkan.`)) return;
    await api(`/api/novels/${n.id}`, { method: "DELETE" });
    router.push("/");
  }

  return (
    <div className="card space-y-4 p-5 md:p-7">
      <Field label="Judul"><input className="field font-display text-xl font-bold" value={n.title} onChange={up("title")} /></Field>
      <Field label="Ide awal"><textarea className="field min-h-16" value={n.idea} onChange={up("idea")} /></Field>
      <Field label="Premis"><textarea className="field min-h-20" value={n.premise} onChange={up("premise")} /></Field>
      <Field label="Dunia persilatan & latar"><textarea className="field min-h-32" value={n.world} onChange={up("world")} /></Field>
      <Field label="Gaya penulisan"><textarea className="field min-h-20" value={n.style} onChange={up("style")} /></Field>
      <Field label="Sinopsis"><textarea className="field min-h-40" value={n.synopsis} onChange={up("synopsis")} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Target jumlah bab"><input type="number" className="field" value={n.target_chapters} onChange={up("target_chapters")} /></Field>
        <Field label="Kata per bab"><input type="number" step={100} className="field" value={n.words_per_chapter} onChange={up("words_per_chapter")} /></Field>
      </div>
      <ErrorBox message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <Strike variant="save" onClick={save} busy={saving} disabled={!dirty}>Simpan Rancangan</Strike>
        <button className="btn-ghost" onClick={next}>Lanjut ke Tokoh <ArrowRight size={15} /></button>
        <button className="btn-ghost ml-auto text-seal" onClick={remove}><Trash2 size={15} /> Hapus novel</button>
      </div>
    </div>
  );
}
