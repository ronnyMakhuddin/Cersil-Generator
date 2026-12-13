"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BookText, Download, ListTree, ScrollText, Users } from "lucide-react";
import { api } from "@/lib/client";
import type { NovelBundle } from "@/lib/types";
import { ErrorBox } from "@/components/ui";
import { InfoTab } from "@/components/novel/InfoTab";
import { CastTab } from "@/components/novel/CastTab";
import { OutlineTab } from "@/components/novel/OutlineTab";
import { WriteTab } from "@/components/novel/WriteTab";
import { ExportTab } from "@/components/novel/ExportTab";

const TABS = [
  { id: "info", label: "Rancangan", icon: ScrollText },
  { id: "cast", label: "Tokoh & Perguruan", icon: Users },
  { id: "outline", label: "Kerangka Bab", icon: ListTree },
  { id: "write", label: "Naskah", icon: BookText },
  { id: "export", label: "Baca & Ekspor", icon: Download },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function NovelPage() {
  const { id } = useParams<{ id: string }>();
  const [b, setB] = useState<NovelBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("info");

  useEffect(() => {
    api<NovelBundle>(`/api/novels/${id}`).then(setB).catch((e) => setError((e as Error).message));
  }, [id]);

  useEffect(() => {
    const h = window.location.hash.slice(1) as TabId;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);

  const go = (t: TabId) => { setTab(t); history.replaceState(null, "", `#${t}`); window.scrollTo({ top: 0, behavior: "smooth" }); };

  if (error) return <ErrorBox message={error} />;
  if (!b) return <div className="space-y-4"><div className="skeleton h-14 w-2/3" /><div className="skeleton h-96" /></div>;

  const written = b.chapters.filter((c) => c.content.trim()).length;
  const words = b.chapters.reduce((a, c) => a + c.word_count, 0);
  const steps: Record<TabId, boolean> = {
    info: !!b.novel.premise,
    cast: b.characters.length > 0,
    outline: b.chapters.length > 0,
    write: written > 0,
    export: written > 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[.2em] text-seal">Kitab #{b.novel.id}</p>
        <h1 className="font-display text-4xl font-bold leading-tight md:text-5xl">{b.novel.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {b.factions.length} perguruan · {b.characters.length} tokoh · {b.chapters.length}/{b.novel.target_chapters} bab direncanakan · {written} bab ditulis · {words.toLocaleString("id-ID")} kata
        </p>
      </div>

      <div className="-mx-4 overflow-x-auto px-4">
        <div role="tablist" className="flex min-w-max gap-2">
          {TABS.map((t, i) => {
            const Icon = t.icon;
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={on}
                onClick={() => go(t.id)}
                className={`flex items-center gap-2 rounded-xl border-[1.5px] px-3.5 py-2 text-sm font-semibold transition ${on ? "border-ink bg-ink text-surface shadow-[3px_3px_0_#b3261e]" : "border-line bg-surface text-ink-soft hover:border-ink"}`}
              >
                <span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${steps[t.id] ? "bg-jade text-surface" : on ? "bg-surface text-ink" : "bg-sunk"}`}>{steps[t.id] ? "✓" : i + 1}</span>
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "info" && <InfoTab b={b} setB={setB} next={() => go("cast")} />}
      {tab === "cast" && <CastTab b={b} setB={setB} next={() => go("outline")} />}
      {tab === "outline" && <OutlineTab b={b} setB={setB} next={() => go("write")} />}
      {tab === "write" && <WriteTab b={b} setB={setB} />}
      {tab === "export" && <ExportTab b={b} />}
    </div>
  );
}
