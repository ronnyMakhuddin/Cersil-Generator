"use client";

import { BookDown, FileDown, FileText } from "lucide-react";
import type { NovelBundle } from "@/lib/types";

export function ExportTab({ b }: { b: NovelBundle }) {
  const done = b.chapters.filter((c) => c.content.trim());
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-3 p-5">
        <p className="mr-auto text-sm text-ink-soft">{done.length} bab siap dibaca. Unduh untuk diedit di pengolah kata atau diunggah ke platform baca.</p>
        <a href={`/api/novels/${b.novel.id}/pdf`} className="btn-ghost border-[1.5px] border-ink bg-seal !text-surface hover:!bg-seal-dark"><BookDown size={15} /> PDF (buku A5)</a>
        <a href={`/api/novels/${b.novel.id}/export?format=md`} className="btn-ghost border-[1.5px] border-ink"><FileDown size={15} /> Markdown</a>
        <a href={`/api/novels/${b.novel.id}/export?format=txt`} className="btn-ghost border-[1.5px] border-ink"><FileText size={15} /> Teks</a>
      </div>
      <article className="card mx-auto max-w-3xl px-6 py-10 md:px-14">
        <h1 className="text-center font-display text-5xl font-bold leading-tight">{b.novel.title}</h1>
        <div className="mx-auto my-6 h-px w-24 bg-seal" />
        {b.novel.synopsis && <p className="prose-silat text-center italic text-ink-soft">{b.novel.synopsis}</p>}
        {done.map((c) => (
          <section key={c.number} className="mt-14">
            <p className="text-center text-[11px] font-bold uppercase tracking-[.25em] text-seal">Bab {c.number}</p>
            <h2 className="mb-6 text-center font-display text-3xl font-bold">{c.title}</h2>
            <div className="prose-silat">{c.content.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
          </section>
        ))}
        {done.length === 0 && <p className="mt-10 text-center text-muted">Belum ada bab yang ditulis.</p>}
      </article>
    </div>
  );
}
