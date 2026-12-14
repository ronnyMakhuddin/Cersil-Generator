"use client";

import { AlertTriangle, Square } from "lucide-react";
import type { ReactNode } from "react";

export function ErrorBox({ message, onClose }: { message: string | null; onClose?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border-[1.5px] border-seal bg-[#fbe9e6] p-3 text-sm text-seal-dark">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
      <p className="flex-1 whitespace-pre-wrap break-words">{message}</p>
      {onClose && <button className="text-xs font-bold underline" onClick={onClose}>Tutup</button>}
    </div>
  );
}

/** Shows the raw stream while a structured step is generating, so a slow free model still feels alive. */
export function RelayNote({ note }: { note: string | null }) {
  if (!note) return null;
  return <p className="rounded-lg border-[1.5px] border-gold bg-[#f6ecd6] px-3 py-2 text-xs font-semibold text-ink-soft">↻ {note}</p>;
}

export function StreamBox({ text, busy, onStop, label = "Menempa jawaban", note = null }: { text: string; busy: boolean; onStop?: () => void; label?: string; note?: string | null }) {
  if (!busy && !text) return null;
  return (
    <div className="rounded-xl border-[1.5px] border-dashed border-ink-soft bg-sunk/60 p-3">
      <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted">
        <span>{busy ? `${label}…` : "Jawaban mentah model"}</span>
        {busy && onStop && (
          <button onClick={onStop} className="btn-ghost !py-1 text-seal"><Square size={12} /> Hentikan</button>
        )}
      </div>
      {note && <div className="mb-2"><RelayNote note={note} /></div>}
      <pre className={`max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-ink-soft ${busy ? "caret" : ""}`}>{text.slice(-3000)}</pre>
    </div>
  );
}

export function SectionTitle({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {kicker && <p className="text-[11px] font-bold uppercase tracking-[.2em] text-seal">{kicker}</p>}
        <h2 className="font-display text-3xl font-bold leading-tight md:text-4xl">{title}</h2>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
