"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, KeyRound, RefreshCw, Zap } from "lucide-react";
import { api, useGenerate } from "@/lib/client";
import { Strike } from "@/components/Strike";
import { ErrorBox, Field, SectionTitle } from "@/components/ui";

type S = {
  base_url: string; api_key: string | null; has_key: boolean; env_key: boolean; model: string; writer_model: string | null; fallback_models: string | null;
  temperature: number; max_tokens: number; style_note: string | null; locked: boolean;
};
type M = { id: string; name: string; context: number | null; free: boolean };

const PROVIDERS = [
  { name: "OpenRouter (ada model gratis)", url: "https://openrouter.ai/api/v1", model: "openrouter/free" },
  { name: "Groq", url: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
  { name: "Google Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.5-flash" },
  { name: "DeepSeek", url: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  { name: "OpenAI", url: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  { name: "Ollama lokal", url: "http://localhost:11434/v1", model: "llama3.1" },
];

export default function SettingsPage() {
  const [s, setS] = useState<S | null>(null);
  const [key, setKey] = useState("");
  const [adminPw, setAdminPw] = useState(() => (typeof window === "undefined" ? "" : sessionStorage.getItem("cersil-admin") || ""));
  const [models, setModels] = useState<M[]>([]);
  const [onlyFree, setOnlyFree] = useState(true);
  const [loadingModels, setLoadingModels] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const test = useGenerate();

  useEffect(() => { api<S>("/api/settings").then(setS).catch((e) => setError(e.message)); }, []);

  async function loadModels(base?: string) {
    setLoadingModels(true);
    try {
      const r = await api<{ models: M[] }>(`/api/models${base ? `?base=${encodeURIComponent(base)}` : ""}`);
      setModels(r.models);
    } catch (e) {
      setModels([]); setError((e as Error).message);
    } finally { setLoadingModels(false); }
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (s?.base_url) loadModels(s.base_url);
  }, [s?.base_url]);

  const shown = useMemo(() => (onlyFree && models.some((m) => m.free) ? models.filter((m) => m.free) : models), [models, onlyFree]);

  async function save() {
    if (!s) return;
    setSaving(true); setError(null); setSaved(false);
    try {
      const r = await api<S>("/api/settings", { method: "PUT", headers: { "x-admin-password": adminPw }, json: { ...s, api_key: key || undefined } });
      sessionStorage.setItem("cersil-admin", adminPw);
      setS(r); setKey(""); setSaved(true);
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  }

  async function clearKey() {
    if (!s) return;
    try {
      const r = await api<S>("/api/settings", { method: "PUT", headers: { "x-admin-password": adminPw }, json: { ...s, clear_key: true } });
      setS(r);
    } catch (e) { setError((e as Error).message); }
  }

  if (!s) return <div className="mx-auto max-w-3xl space-y-4"><ErrorBox message={error} />{!error && <div className="skeleton h-96" />}</div>;
  const up = (k: keyof S) => (e: { target: { value: string } }) => setS({ ...s, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <SectionTitle kicker="Pengaturan" title="Model AI" />

      <div className="card space-y-5 p-5 md:p-7">
        <div>
          <span className="label">Penyedia</span>
          <div className="flex flex-wrap gap-2">
            {PROVIDERS.map((p) => (
              <button
                key={p.url}
                onClick={() => setS({ ...s, base_url: p.url, model: p.model })}
                className={`rounded-full border-[1.5px] px-3 py-1.5 text-xs font-semibold ${s.base_url === p.url ? "border-ink bg-ink text-surface" : "border-line bg-surface hover:border-ink"}`}
              >{p.name}</button>
            ))}
          </div>
        </div>
        <Field label="Base URL (kompatibel OpenAI)"><input className="field font-mono text-[13px]" value={s.base_url} onChange={up("base_url")} /></Field>

        <Field
          label="API key"
          hint={s.has_key ? `Tersimpan: ${s.api_key}. Kosongkan kolom ini untuk tetap memakai key lama.` : s.env_key ? "Memakai key dari environment server (LLM_API_KEY / OPENROUTER_API_KEY)." : "Untuk OpenRouter, buat key gratis di openrouter.ai/keys. Model berakhiran :free tidak memotong saldo."}
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input type="password" autoComplete="off" className="field pl-9 font-mono text-[13px]" value={key} onChange={(e) => setKey(e.target.value)} placeholder={s.has_key ? "•••• (tersimpan)" : "sk-or-v1-…"} />
            </div>
            {s.has_key && <button className="btn-ghost text-seal" onClick={clearKey}>Hapus</button>}
          </div>
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="label !mb-0">Model utama</span>
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 font-semibold text-muted">
                <input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} className="accent-seal" /> Hanya gratis
              </label>
              <button className="btn-ghost !py-1" onClick={() => loadModels(s.base_url)}><RefreshCw size={13} className={loadingModels ? "animate-spin" : ""} /> Muat ulang</button>
            </div>
          </div>
          <input list="model-list" className="field font-mono text-[13px]" value={s.model} onChange={up("model")} placeholder="openrouter/free" />
          <p className="mt-1 text-xs text-muted">
            Bawaan: <code className="font-mono">openrouter/free</code>, router OpenRouter yang memilih model gratis yang sedang tersedia. Ketik nama model apa pun, atau pilih dari daftar ({shown.length} model).
          </p>
        </div>
        <Field label="Model khusus menulis naskah (opsional)" hint="Kosongkan untuk memakai model utama. Berguna bila ingin model lebih kuat khusus untuk prosa.">
          <input list="model-list" className="field font-mono text-[13px]" value={s.writer_model || ""} onChange={up("writer_model")} placeholder="sama dengan model utama" />
        </Field>
        <Field
          label="Model cadangan (estafet)"
          hint="Satu model per baris atau dipisah koma. Bila model utama kehabisan token atau error di tengah jalan, tulisan otomatis dilanjutkan oleh model berikutnya. Kosongkan untuk memakai openrouter/free sebagai cadangan."
        >
          <textarea className="field min-h-20 font-mono !text-[13px]" value={s.fallback_models || ""} onChange={up("fallback_models")} placeholder={"contoh:\nmeta-llama/llama-3.3-70b-instruct:free\nopenrouter/free"} />
        </Field>
        <datalist id="model-list">
          {shown.slice(0, 400).map((m) => <option key={m.id} value={m.id}>{m.free ? "GRATIS · " : ""}{m.name}</option>)}
        </datalist>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Temperatur: ${Number(s.temperature).toFixed(2)}`} hint="Lebih tinggi = lebih liar dan kreatif.">
            <input type="range" min={0} max={1.5} step={0.05} value={s.temperature} onChange={(e) => setS({ ...s, temperature: Number(e.target.value) })} className="w-full accent-seal" />
          </Field>
          <Field label="Maks token per jawaban"><input type="number" min={256} max={64000} step={256} className="field" value={s.max_tokens} onChange={(e) => setS({ ...s, max_tokens: Number(e.target.value) })} /></Field>
        </div>
        <Field label="Catatan gaya untuk semua naskah (opsional)" hint="Contoh: banyak dialog, sapaan Jawa kuno, hindari kata serapan modern.">
          <textarea className="field min-h-20" value={s.style_note || ""} onChange={up("style_note")} />
        </Field>

        {s.locked ? (
          <Field label="Password admin" hint="Pengaturan dikunci. Pengunjung tetap bisa menempa novel; hanya admin yang bisa mengubah pengaturan ini.">
            <input type="password" autoComplete="current-password" className="field" value={adminPw} onChange={(e) => setAdminPw(e.target.value)} placeholder="ADMIN_PASSWORD" />
          </Field>
        ) : (
          <p className="rounded-xl border-[1.5px] border-gold bg-[#f6ecd6] p-3 text-xs text-ink-soft">
            Pengaturan ini bisa diubah siapa saja. Tambahkan env <code className="font-mono">ADMIN_PASSWORD</code> di Vercel untuk menguncinya.
          </p>
        )}
        <ErrorBox message={error} onClose={() => setError(null)} />
        <div className="flex flex-wrap items-center gap-3">
          <Strike variant="save" onClick={save} busy={saving}>Simpan Pengaturan</Strike>
          <Strike variant="quiet" busy={test.busy} onClick={() => test.run({ task: "summary", title: "Uji", content: "Pendekar muda bernama Arya menangkis serangan tiga perampok di tepi Bengawan Solo dengan jurus Tapak Angin, lalu menyelamatkan seorang gadis putri saudagar." })}>
            <Zap size={15} /> Uji model tersimpan
          </Strike>
          {saved && <span className="flex items-center gap-1 text-sm font-semibold text-jade"><CheckCircle2 size={16} /> Tersimpan</span>}
        </div>
        {(test.text || test.error) && (
          <div className="rounded-xl border-[1.5px] border-line bg-surface p-3 text-sm">
            {test.error ? <ErrorBox message={test.error} /> : <p className="prose-silat !text-[15px]"><span className="chip mr-2 text-jade">Berhasil</span>{test.text}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
