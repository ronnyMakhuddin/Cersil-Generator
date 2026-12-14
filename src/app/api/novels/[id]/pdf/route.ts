import path from "node:path";
import PDFDocument from "pdfkit";
import { bad, fail, loadBundle } from "@/lib/bundle";

export const maxDuration = 60;

const FONTS = path.join(process.cwd(), "src", "fonts");
const SERIF = path.join(FONTS, "CrimsonText-Regular.ttf");
const BOLD = path.join(FONTS, "CrimsonText-Bold.ttf");
const ITALIC = path.join(FONTS, "CrimsonText-Italic.ttf");
const INK = "#1c1917", SEAL = "#b3261e", MUTED = "#6b6259";

/** Renders the novel as an A5 book: title page, contents, one chapter per new page, page numbers. */
export async function GET(_req: Request, ctx: RouteContext<"/api/novels/[id]/pdf">) {
  try {
    const { id } = await ctx.params;
    const b = await loadBundle(Number(id));
    if (!b) return bad("Novel tidak ditemukan", 404);
    const chapters = b.chapters.filter((c) => c.content.trim());

    const doc = new PDFDocument({
      size: "A5",
      margins: { top: 56, bottom: 60, left: 50, right: 50 },
      bufferPages: true,
      font: SERIF,
      info: { Title: b.novel.title, Creator: "Cersil Generator" },
    });
    doc.registerFont("serif", SERIF).registerFont("bold", BOLD).registerFont("italic", ITALIC);
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    const done = new Promise<Buffer>((r) => doc.on("end", () => r(Buffer.concat(chunks))));
    const W = doc.page.width - 100;

    // title page
    doc.moveDown(7);
    doc.font("bold").fontSize(28).fillColor(INK).text(b.novel.title, { align: "center", width: W });
    doc.moveDown(0.6);
    const y = doc.y;
    doc.moveTo(doc.page.width / 2 - 30, y).lineTo(doc.page.width / 2 + 30, y).lineWidth(1.2).strokeColor(SEAL).stroke();
    doc.moveDown(1);
    doc.font("italic").fontSize(11).fillColor(MUTED).text("Sebuah cerita silat", { align: "center", width: W });
    if (b.novel.premise) {
      doc.moveDown(3);
      doc.font("italic").fontSize(10.5).fillColor(INK).text(b.novel.premise, { align: "center", width: W, lineGap: 2 });
    }

    // contents
    if (chapters.length > 1) {
      doc.addPage();
      doc.font("bold").fontSize(18).fillColor(INK).text("Daftar Isi", { align: "center", width: W });
      doc.moveDown(1.2);
      for (const c of chapters) {
        doc.font("bold").fontSize(10.5).fillColor(SEAL).text(`Bab ${c.number}`, { continued: true })
          .font("serif").fillColor(INK).text(c.title ? `   ${c.title}` : "", { width: W });
        doc.moveDown(0.25);
      }
    }

    // chapters
    for (const c of chapters) {
      doc.addPage();
      doc.moveDown(3);
      doc.font("bold").fontSize(9).fillColor(SEAL).text(`BAB ${c.number}`, { align: "center", width: W, characterSpacing: 2 });
      doc.moveDown(0.4);
      if (c.title) doc.font("bold").fontSize(19).fillColor(INK).text(c.title, { align: "center", width: W });
      doc.moveDown(1.6);
      doc.font("serif").fontSize(11).fillColor(INK);
      const paras = c.content.replace(/\r/g, "").split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);
      paras.forEach((p, i) => {
        doc.text(p, { align: "justify", width: W, lineGap: 2.2, indent: i === 0 ? 0 : 16, paragraphGap: 4 });
      });
    }

    // page numbers, skipping the title page
    const range = doc.bufferedPageRange();
    for (let i = 1; i < range.count; i++) {
      doc.switchToPage(range.start + i);
      const bottom = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc.font("serif").fontSize(9).fillColor(MUTED).text(String(i + 1), 0, doc.page.height - 36, { align: "center", width: doc.page.width });
      doc.page.margins.bottom = bottom;
    }

    doc.end();
    const pdf = await done;
    const name = b.novel.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "novel";
    return new Response(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}.pdf"` },
    });
  } catch (e) {
    return fail(e);
  }
}
