import type { NovelBundle } from "./types";

export const SYSTEM = `Kamu adalah pengarang cerita silat (cersil) Indonesia kawakan, setara Kho Ping Hoo, S.H. Mintardja, dan Asmaraman. Kamu menulis dalam Bahasa Indonesia yang indah, hidup, dan mengalir.
Ciri khas tulisanmu:
- Dunia persilatan Nusantara: perguruan, padepokan, aliran putih dan aliran hitam, pendekar, begawan, resi, kerajaan (Majapahit, Singasari, Mataram, Demak, atau kerajaan rekaan).
- Jurus-jurus bernama puitis (misalnya "Pukulan Bayangan Rembulan", "Ajian Lebur Saketi"), tenaga dalam, ilmu meringankan tubuh, senjata pusaka (keris, tombak, pedang, cambuk).
- Pertarungan digambarkan dengan detail gerak, ritme cepat, dan ketegangan; dialog tajam dengan sapaan khas (Kisanak, Nisanak, Ki, Nyai, Raden, Den Ayu).
- Nilai kesatriaan, dendam, cinta, kesetiaan, dan pencarian jati diri.
Jangan pernah menyebut dirimu AI. Jangan menulis catatan meta.`;

export const JSON_RULE = `Balas HANYA dengan JSON yang valid, tanpa penjelasan, tanpa markdown, tanpa komentar.`;

function cast(b: NovelBundle) {
  const f = b.factions.map((x) => `- ${x.name} (${x.kind}, ${x.alignment}) berpusat di ${x.base}: ${x.description}`).join("\n");
  const c = b.characters
    .map((x) => `- ${x.name}${x.alias ? ` "${x.alias}"` : ""} [${x.role}] dari ${x.faction || "tanpa perguruan"}. Jurus: ${x.jurus}. Senjata: ${x.weapon}. Watak: ${x.personality}. Tujuan: ${x.goal}`)
    .join("\n");
  return `PERGURUAN & GOLONGAN:\n${f || "(belum ada)"}\n\nTOKOH:\n${c || "(belum ada)"}`;
}

function novelInfo(b: NovelBundle) {
  const n = b.novel;
  return `JUDUL: ${n.title}\nPREMIS: ${n.premise}\nDUNIA & LATAR: ${n.world}\nGAYA PENULISAN: ${n.style}\nSINOPSIS: ${n.synopsis}`;
}

export function infoPrompt(idea: string, chapters: number) {
  return `Kembangkan ide berikut menjadi rancangan novel cerita silat Indonesia.

IDE: ${idea}

${JSON_RULE}
Format:
{
  "title": "judul novel yang menggugah",
  "premise": "premis 2-3 kalimat: siapa tokohnya, apa yang ia inginkan, apa yang menghalangi",
  "world": "dunia persilatan dan latar: zaman, wilayah, kerajaan, peta kekuatan, sistem ilmu silat dan tenaga dalam (1-2 paragraf)",
  "style": "gaya bahasa dan nada penceritaan (1 paragraf)",
  "synopsis": "sinopsis alur dari awal sampai akhir (2-3 paragraf)",
  "target_chapters": ${chapters}
}`;
}

export function castPrompt(b: NovelBundle, hint: string) {
  return `${novelInfo(b)}

Rancang perguruan/golongan dan tokoh untuk novel di atas. Buat 3-5 perguruan atau golongan (campur aliran putih, hitam, dan netral) serta 6-10 tokoh (protagonis, guru, kekasih, sahabat, antagonis utama, tangan kanan antagonis, tokoh misterius).
${hint ? `Arahan tambahan: ${hint}` : ""}

${JSON_RULE}
Format:
{
  "factions": [{"name": "", "kind": "perguruan|kerajaan|golongan|partai", "alignment": "aliran putih|aliran hitam|netral", "base": "markas/lokasi", "description": ""}],
  "characters": [{"name": "", "alias": "julukan di dunia persilatan", "role": "protagonis|antagonis|guru|pendamping|...", "faction": "nama perguruan", "jurus": "jurus andalan, dipisah koma", "weapon": "senjata/pusaka", "personality": "", "background": "", "goal": ""}]
}`;
}

export function outlinePrompt(b: NovelBundle, from: number, to: number, hint: string) {
  const existing = b.chapters
    .filter((c) => c.number < from)
    .slice(-8)
    .map((c) => `Bab ${c.number} - ${c.title}: ${c.summary || c.plan}`)
    .join("\n");
  return `${novelInfo(b)}

${cast(b)}

TOTAL BAB DIRENCANAKAN: ${b.novel.target_chapters}
${existing ? `BAB SEBELUMNYA:\n${existing}\n` : ""}
Susun rencana Bab ${from} sampai Bab ${to}. Tiap bab harus punya konflik, kemajuan alur, dan setidaknya satu momen silat atau ketegangan. Jaga ritme: pembukaan, pendakian konflik, titik balik, klimaks, penyelesaian sesuai posisi bab dalam keseluruhan novel.
${hint ? `Arahan tambahan: ${hint}` : ""}

${JSON_RULE}
Format:
{"chapters": [{"number": ${from}, "title": "judul bab", "plan": "rencana adegan bab ini 3-5 kalimat: kejadian, tokoh yang terlibat, pertarungan, kait di akhir bab"}]}`;
}

export function chapterPrompt(b: NovelBundle, number: number, hint: string, styleNote: string | null) {
  const ch = b.chapters.find((c) => c.number === number);
  const prev = b.chapters.filter((c) => c.number < number);
  const recap = prev.slice(-6).map((c) => `Bab ${c.number} - ${c.title}: ${c.summary || c.plan}`).join("\n");
  const last = prev.at(-1)?.content?.slice(-1500) || "";
  const next = b.chapters.find((c) => c.number === number + 1);
  return `${novelInfo(b)}

${cast(b)}

${recap ? `RINGKASAN BAB-BAB SEBELUMNYA:\n${recap}\n` : ""}${last ? `AKHIR BAB SEBELUMNYA (lanjutkan secara mulus):\n...${last}\n` : ""}
TULIS SEKARANG: Bab ${number} - ${ch?.title || ""}
RENCANA BAB: ${ch?.plan || "(bebas, lanjutkan alur)"}
${next ? `Bab berikutnya akan membahas: ${next.plan}. Jangan mendahuluinya.` : ""}
${hint ? `Arahan tambahan: ${hint}` : ""}
${styleNote ? `Catatan gaya dari penulis: ${styleNote}` : ""}

Tulis naskah bab lengkap sekitar ${b.novel.words_per_chapter} kata dalam Bahasa Indonesia. Gunakan narasi, deskripsi suasana, dialog, dan adegan silat yang hidup. Jangan menulis judul bab, jangan menulis ringkasan, langsung mulai dengan prosa.`;
}

export function continuePrompt(b: NovelBundle, number: number, current: string, hint: string) {
  const ch = b.chapters.find((c) => c.number === number);
  return `${novelInfo(b)}

${cast(b)}

Bab ${number} - ${ch?.title || ""}
RENCANA BAB: ${ch?.plan || ""}

NASKAH SEJAUH INI (bagian akhir):
...${current.slice(-3000)}

Lanjutkan naskah di atas secara mulus, sekitar 600-900 kata. ${hint ? `Arahan: ${hint}.` : ""} Jangan mengulang kalimat terakhir, langsung sambung prosa.`;
}

export function summaryPrompt(title: string, content: string) {
  return `Ringkas bab cerita silat berikut dalam 3-5 kalimat untuk catatan kesinambungan: kejadian penting, siapa bertarung dengan siapa dan hasilnya, jurus/pusaka baru, luka atau kematian, perubahan hubungan antartokoh, dan kait di akhir bab. Tulis ringkasannya saja.

BAB: ${title}
${content.slice(0, 24000)}`;
}
