"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookMarked, Feather, ScrollText } from "lucide-react";
import { api } from "@/lib/client";
import { ErrorBox, SectionTitle } from "@/components/ui";

type Row = { id: number; title: string; premise: string; target_chapters: number; updated_at: string; written: number; words: number };

export default function Library() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ novels: Row[] }>("/api/novels").then((r) => setRows(r.novels)).catch((e) => { setError(e.message); setRows([]); });
  }, []);

  return (
    <div className="space-y-8">
      <section className="card relative overflow-hidden p-6 md:p-10">
        <div aria-hidden className="pointer-events-none absolute right-6 top-10 hidden select-none whitespace-nowrap font-jawa text-[120px] font-bold leading-none text-sunk lg:block">ꦱꦶꦭꦠ꧀</div>
        <div className="relative max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[.2em] text-seal">Dunia persilatan menanti</p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-[1.05] md:text-6xl">Dari satu ide, tempa sebuah kitab cerita silat.</h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
            Tulis gagasanmu, lalu biarkan AI merancang dunia, perguruan, para pendekar beserta jurusnya, kerangka bab, hingga naskah lengkap. Kamu tetap memegang kuas: tinjau, ubah, lalu simpan.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/baru" className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-seal px-5 font-semibold text-surface shadow-[3px_3px_0_#1c1917] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none">
              <Feather size={18} /> Mulai Novel Baru
            </Link>
            <Link href="/pengaturan" className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-surface px-5 font-semibold shadow-[3px_3px_0_#1c1917] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none">
              Atur Model AI
            </Link>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle kicker="Pustaka" title="Kitab-kitabmu" />
        <ErrorBox message={error} />
        {rows === null ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-40" />)}
          </div>
        ) : rows.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 p-10 text-center">
            <ScrollText size={36} className="text-muted" />
            <p className="font-display text-2xl font-semibold">Belum ada kitab.</p>
            <p className="text-sm text-muted">Mulailah dengan satu ide: seorang pemuda desa, sebuah pusaka yang hilang, dendam tujuh turunan…</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((n) => {
              const pct = Math.min(100, Math.round((n.written / Math.max(1, n.target_chapters)) * 100));
              return (
                <Link key={n.id} href={`/novel/${n.id}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#1c1917]">
                  <div className="flex items-start gap-3">
                    <BookMarked className="mt-1 shrink-0 text-seal" size={20} />
                    <h3 className="font-display text-2xl font-bold leading-tight group-hover:text-seal">{n.title}</h3>
                  </div>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-ink-soft">{n.premise || "Belum ada premis."}</p>
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs font-semibold text-muted">
                      <span>{n.written}/{n.target_chapters} bab</span>
                      <span>{n.words.toLocaleString("id-ID")} kata</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full border border-ink bg-sunk">
                      <div className="h-full bg-seal" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
