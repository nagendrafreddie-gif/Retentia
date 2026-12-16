// Builds the styled PDF and Word editions of a Markdown manual in docs/.
//   cd docs/tools && npm install          (once: marked + docx; Playwright comes from the app)
//   node docs/tools/build-manual.mjs [docs/Retentia-Platform-Admin-Manual.md]
// Output: <name>.pdf and <name>.docx next to the .md. Every image path is verified first.
// Styling: Retentia executive palette (navy #0F172A, slate #334155, cyan-blue #0284C7).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { Marked } from "marked";
import * as D from "docx";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, "..", "..");
const require = createRequire(path.join(APP, "package.json"));
const { chromium } = require("playwright");

const SRC = path.resolve(process.argv[2] || path.join(APP, "docs", "Retentia-Platform-Admin-Manual.md"));
const DOCS = path.dirname(SRC);
const BASE = SRC.replace(/\.md$/i, "");
const NAVY = "0F172A", SLATE = "334155", ACCENT = "0284C7", LIGHT = "F1F5F9", BORDER = "CBD5E1";
const md = fs.readFileSync(SRC, "utf8");
// Optional per-document settings as HTML comments at the top of the .md, e.g. <!-- footer: My Guide -->
const setting = (key, dflt) => md.match(new RegExp(`<!--\\s*${key}:\\s*([^>]*?)\\s*-->`))?.[1] ?? dflt;
const FOOTER_TITLE = setting("footer", "Retentia Platform Administration & Tenant Onboarding Manual");
const KICKER = setting("kicker", "Retentia · Platform Owner Documentation");
const DESCRIPTION = setting("description", "Retentia platform administration and tenant onboarding manual");
const SECTION_RE = /^(Section|Appendix|Part)\b/;
// Retentia brand mark (R + ECG pulse), same vector as components/BrandLogo.tsx and app/icon.svg
const LOGO_SVG = fs.readFileSync(path.join(APP, "public", "brand-logo.svg"), "utf8").trim();
const logoSvg = (px, style = "") => LOGO_SVG.replace("<svg ", `<svg width="${px}" height="${px}" style="${style}" `);
const marked = new Marked({ gfm: true });
const tokens = marked.lexer(md);

// ---------- shared helpers ----------
const decode = (s) => String(s ?? "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isImagePara = (t) => t.type === "paragraph" && t.tokens?.length === 1 && t.tokens[0].type === "image";
const plain = (toks) => (toks ?? []).map((t) => (t.tokens ? plain(t.tokens) : decode(t.text ?? ""))).join("");

// split off the title block: first h1 + the blockquote right after it
const h1Idx = tokens.findIndex((t) => t.type === "heading" && t.depth === 1);
const title = plain(tokens[h1Idx].tokens);
let metaLines = [];
let bodyStart = h1Idx + 1;
while (tokens[bodyStart]?.type === "space") bodyStart++;
if (tokens[bodyStart]?.type === "blockquote") {
  const bq = tokens[bodyStart];
  metaLines = bq.tokens.flatMap((p) => (p.tokens ? splitLines(p.tokens) : []));
  bodyStart++;
}
const body = tokens.slice(bodyStart);
function splitLines(inline) {
  // a blockquote paragraph keeps its line breaks inside text tokens: split into one array per line
  const lines = [[]];
  for (const t of inline) {
    if (t.type === "br") { lines.push([]); continue; }
    if (t.type === "text" && !t.tokens && t.text.includes("\n")) {
      t.text.split("\n").forEach((part, i) => { if (i) lines.push([]); if (part) lines.at(-1).push({ ...t, text: part, raw: part }); });
      continue;
    }
    lines.at(-1).push(t);
  }
  return lines.filter((l) => l.length);
}
const sections = body.filter((t) => t.type === "heading" && t.depth === 2).map((t) => plain(t.tokens));

// verify every image exists before building anything
const images = [];
(function walk(ts) { for (const t of ts ?? []) { if (t.type === "image") images.push(t.href); walk(t.tokens); walk(t.items); if (t.type === "table") { t.header.forEach((c) => walk(c.tokens)); t.rows.forEach((r) => r.forEach((c) => walk(c.tokens))); } } })(tokens);
const missing = images.filter((h) => !fs.existsSync(path.resolve(DOCS, decodeURI(h))));
if (missing.length) { console.error("Missing images:\n" + missing.join("\n")); process.exit(1); }
console.log(`Images: ${images.length} referenced, all resolve.`);

// =====================================================================
// PDF (HTML + Chromium)
// =====================================================================
function buildHtml() {
  let fig = 0;
  marked.use({ renderer: {
    paragraph(t) {
      if (!isImagePara(t)) {
        // lead-in paragraphs ("...:" or a lone bold label) must not be stranded at a page bottom
        const lead = /:$/.test(plain(t.tokens).trim()) || (t.tokens.length === 1 && t.tokens[0].type === "strong");
        return lead ? `<p class="lead">${this.parser.parseInline(t.tokens)}</p>\n` : false;
      }
      const img = t.tokens[0];
      fig++;
      const src = pathToFileURL(path.resolve(DOCS, decodeURI(img.href))).href;
      return `<figure><img src="${src}" alt="${esc(decode(img.text))}"><figcaption><span class="fig">Figure ${fig}.</span> ${esc(decode(img.text))}</figcaption></figure>\n`;
    },
    heading({ tokens: tk, depth }) {
      const text = this.parser.parseInline(tk);
      const id = plain(tk).toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const cls = depth === 2 && SECTION_RE.test(plain(tk)) ? ' class="section"' : "";
      return `<h${depth} id="${id}"${cls}>${text}</h${depth}>\n`;
    },
    blockquote({ tokens: tk }) { return `<aside class="callout">${this.parser.parse(tk)}</aside>\n`; },
  } });
  const html = marked.parser(body);
  const meta = metaLines.map((l) => `<div class="meta-line">${marked.parseInline(l.map((t) => t.raw).join(""))}</div>`).join("");
  const toc = sections.map((s) => `<li>${esc(s)}</li>`).join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  @page { size: A4; margin: 16mm 15mm 20mm 15mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: "Segoe UI", "Inter", Arial, sans-serif; font-size: 10pt; line-height: 1.5; color: #${SLATE}; margin: 0; }
  .titleblock { background: #${NAVY}; color: #fff; border-radius: 6px; padding: 26px 30px 22px; margin-bottom: 18px; border-bottom: 5px solid #${ACCENT}; }
  .titleblock .brandrow { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
  .titleblock .brandname { font-size: 15pt; font-weight: 700; letter-spacing: .01em; color: #fff; }
  .titleblock .kicker { color: #7DD3FC; font-size: 9pt; letter-spacing: .14em; text-transform: uppercase; font-weight: 600; }
  .titleblock h1 { color: #fff; font-size: 23pt; line-height: 1.2; margin: 6px 0 14px; border: 0; padding: 0; }
  .titleblock .meta-line { font-size: 9.5pt; color: #CBD5E1; margin: 2px 0; }
  .titleblock .meta-line strong { color: #fff; }
  .titleblock code { background: rgba(255,255,255,.12); color: #E0F2FE; }
  .toc { border: 1px solid #${BORDER}; border-left: 4px solid #${ACCENT}; background: #F8FAFC; border-radius: 4px; padding: 10px 16px; margin: 0 0 16px; break-inside: avoid; }
  .toc h3 { margin: 0 0 4px; font-size: 10pt; color: #${NAVY}; text-transform: uppercase; letter-spacing: .08em; }
  .toc ol { margin: 0; padding-left: 20px; } .toc li { margin: 1px 0; }
  h1, h2, h3, h4 { color: #${NAVY}; line-height: 1.25; break-after: avoid; }
  h2 { font-size: 15pt; margin: 22px 0 8px; padding-bottom: 5px; border-bottom: 2px solid #${ACCENT}; }
  h2.section { break-before: page; margin-top: 0; }
  h3 { font-size: 12pt; margin: 18px 0 6px; color: #${NAVY}; }
  h4 { font-size: 10.5pt; margin: 14px 0 4px; color: #${ACCENT}; }
  p { margin: 5px 0 8px; } ul, ol { margin: 4px 0 8px; padding-left: 22px; } li { margin: 2px 0; }
  a { color: #${ACCENT}; text-decoration: none; }
  strong { color: #${NAVY}; }
  code { font-family: Consolas, "Cascadia Mono", monospace; font-size: 8.6pt; background: #${LIGHT}; color: #0C4A6E; padding: 1px 4px; border-radius: 3px; overflow-wrap: anywhere; }
  pre { background: #${NAVY}; color: #E2E8F0; border-radius: 5px; padding: 10px 12px; white-space: pre-wrap; word-break: break-all; break-inside: avoid; margin: 6px 0 12px; }
  pre code { background: none; color: inherit; padding: 0; font-size: 8.2pt; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 14px; font-size: 8.7pt; break-inside: avoid; }
  thead { display: table-header-group; }
  th { background: #${NAVY}; color: #fff; text-align: left; font-weight: 600; padding: 5px 7px; border: 1px solid #${NAVY}; }
  td { padding: 4px 7px; border: 1px solid #${BORDER}; vertical-align: top; overflow-wrap: break-word; }
  td code, th code { white-space: nowrap; overflow-wrap: normal; }
  /* a paragraph that is only a bold label ("**Quick reference**") stays with what follows */
  p.lead { break-after: avoid; margin-bottom: 4px; }
  tr { break-inside: avoid; } tbody tr:nth-child(even) td { background: #F8FAFC; }
  td strong { color: #${NAVY}; }
  figure { margin: 10px 0 16px; break-inside: avoid; page-break-inside: avoid; }
  figure img { display: block; width: 100%; max-width: 100%; height: auto; border: 1px solid #${BORDER}; border-radius: 4px; box-shadow: 0 1px 3px rgba(15,23,42,.12); }
  figcaption { font-size: 8.6pt; color: #64748B; margin-top: 5px; font-style: italic; }
  figcaption .fig { font-style: normal; font-weight: 600; color: #${ACCENT}; }
  aside.callout { border-left: 4px solid #${ACCENT}; background: #F0F9FF; padding: 6px 12px; margin: 8px 0 12px; border-radius: 0 4px 4px 0; break-inside: avoid; }
  aside.callout p { margin: 3px 0; }
  hr { border: 0; border-top: 1px solid #${BORDER}; margin: 16px 0; }
  </style></head><body>
  <header class="titleblock"><div class="brandrow">${logoSvg(44)}<span class="brandname">Retentia</span></div><div class="kicker">${esc(KICKER)}</div><h1>${esc(title)}</h1>${meta}</header>
  <nav class="toc"><h3>Contents</h3><ol>${toc}</ol></nav>
  ${html}
  </body></html>`;
}

let LOGO_PNG = null;
async function buildPdf() {
  const html = buildHtml();
  const tmp = path.join(DOCS, ".manual-build.html");
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(pathToFileURL(tmp).href, { waitUntil: "load" });
  // every <img> must have decoded with real pixels (no broken paths)
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src));
  if (broken.length) throw new Error("Images failed to load in PDF render:\n" + broken.join("\n"));
  const overflow = await page.evaluate(() => [...document.querySelectorAll("figure img")].filter((i) => i.getBoundingClientRect().right > document.body.getBoundingClientRect().right + 1).length);
  if (overflow) throw new Error(`${overflow} image(s) overflow the text column`);
  const out = BASE + ".pdf";
  await page.pdf({
    path: out, format: "A4", printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
    headerTemplate: "<div></div>",
    footerTemplate: `<div style="width:100%;font-family:Segoe UI,Arial,sans-serif;font-size:7.5pt;color:#64748B;padding:0 15mm;display:flex;justify-content:space-between;border-top:0.5pt solid #CBD5E1;padding-top:4px;margin:0 15mm;">
      <span style="display:flex;align-items:center;gap:4px;">${logoSvg(11)}<span style="color:#${ACCENT};font-weight:600;">Retentia</span> · ${esc(FOOTER_TITLE)}</span>
      <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
  });
  // the same mark as a crisp PNG for the Word edition (cover + footer)
  await page.setViewportSize({ width: 256, height: 256 });
  await page.setContent(`<body style="margin:0;background:transparent">${logoSvg(256, "display:block")}</body>`);
  LOGO_PNG = await page.locator("svg").screenshot({ omitBackground: true });
  await browser.close();
  fs.rmSync(tmp);
  const pages = (fs.readFileSync(out).toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  return { out, pages };
}

// =====================================================================
// DOCX
// =====================================================================
const FONT = "Segoe UI", MONO = "Consolas";
function runs(inline, base = {}) {
  const out = [];
  for (const t of inline ?? []) {
    switch (t.type) {
      case "strong": { const { strongColor, ...rest } = base; out.push(...runs(t.tokens, { ...rest, bold: true, color: strongColor ?? base.color ?? NAVY })); break; }
      case "em": out.push(...runs(t.tokens, { ...base, italics: true })); break;
      case "codespan": out.push(new D.TextRun({ ...base, text: decode(t.text), font: MONO, size: 17, color: "0C4A6E", shading: { type: D.ShadingType.CLEAR, fill: LIGHT, color: "auto" } })); break;
      case "link": out.push(new D.ExternalHyperlink({ link: t.href, children: runs(t.tokens, { ...base, color: ACCENT }) })); break;
      case "br": out.push(new D.TextRun({ text: "", break: 1 })); break;
      case "del": out.push(...runs(t.tokens, { ...base, strike: true })); break;
      case "escape": case "text": case "html":
        if (t.tokens) out.push(...runs(t.tokens, base));
        else out.push(new D.TextRun({ ...base, text: decode(t.text).replace(/\n/g, " ") }));
        break;
      default: if (t.text) out.push(new D.TextRun({ ...base, text: decode(t.text) }));
    }
  }
  return out;
}

const IMG_W = 624; // px at 96 dpi = 6.5 in, the full text width (A4, 0.87 in margins)
let docFig = 0;
function imageBlock(img) {
  const file = path.resolve(DOCS, decodeURI(img.href));
  const buf = fs.readFileSync(file);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20); // PNG IHDR
  docFig++;
  return [
    new D.Paragraph({ keepNext: true, keepLines: true, spacing: { before: 120, after: 60 }, alignment: D.AlignmentType.CENTER,
      border: { top: bd(), bottom: bd(), left: bd(), right: bd() },
      children: [new D.ImageRun({ type: "png", data: buf, transformation: { width: IMG_W, height: Math.round((IMG_W * h) / w) }, altText: { title: decode(img.text), description: decode(img.text), name: path.basename(file) } })] }),
    new D.Paragraph({ spacing: { after: 200 }, keepLines: true, children: [
      new D.TextRun({ text: `Figure ${docFig}. `, bold: true, color: ACCENT, size: 17 }),
      new D.TextRun({ text: decode(img.text), italics: true, color: "64748B", size: 17 })] }),
  ];
}
function bd(color = BORDER, size = 4) { return { style: D.BorderStyle.SINGLE, size, color }; }

function listBlocks(list, level = 0) {
  const out = [];
  list.items.forEach((item) => {
    let first = true;
    for (const t of item.tokens) {
      if (t.type === "list") { out.push(...listBlocks(t, level + 1)); continue; }
      const inline = t.tokens ?? [{ type: "text", text: t.text ?? "" }];
      out.push(new D.Paragraph({
        ...(list.ordered ? { numbering: { reference: "num", level, instance: list.__inst } } : { bullet: { level } }),
        spacing: { after: 60 }, children: first ? runs(inline) : runs(inline),
      }));
      first = false;
    }
  });
  return out;
}

function tableBlock(t) {
  const ncol = t.header.length;
  const totalTw = 9360; // 6.5 in in twips
  // weight columns by their longest cell text, with sane bounds
  const lens = t.header.map((h, i) => Math.max(plain(h.tokens).length, ...t.rows.map((r) => Math.min(plain(r[i].tokens).length, 60))));
  // floor: the longest single word in the column (codes and headers must not break mid-word)
  const longestWord = t.header.map((h, i) => Math.max(...[h, ...t.rows.map((r) => r[i])].flatMap((c) => plain(c.tokens).split(/\s+/)).map((w) => Math.min(w.length, 26))));
  const weights = lens.map((l, i) => Math.max(10, longestWord[i] + 3, Math.min(l, 60)));
  const sum = weights.reduce((a, b) => a + b, 0);
  let widths = weights.map((w) => (w / sum) * totalTw);
  // guarantee room for the longest word (~105 twips per character at 8.5 pt + cell padding)
  const floors = longestWord.map((n) => Math.min(n * 105 + 240, totalTw / ncol * 1.6));
  for (let pass = 0; pass < 4; pass++) {
    const fixed = widths.map((w, i) => w < floors[i]);
    const need = widths.reduce((a, w, i) => a + (fixed[i] ? floors[i] - w : 0), 0);
    if (need <= 0) break;
    const flexTotal = widths.reduce((a, w, i) => a + (fixed[i] ? 0 : w), 0);
    widths = widths.map((w, i) => (fixed[i] ? floors[i] : w - (need * w) / flexTotal));
  }
  widths = widths.map(Math.round);
  const cell = (c, header, i, even) => new D.TableCell({
    width: { size: widths[i], type: D.WidthType.DXA },
    shading: header ? { type: D.ShadingType.CLEAR, fill: NAVY, color: "auto" } : even ? { type: D.ShadingType.CLEAR, fill: "F8FAFC", color: "auto" } : undefined,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: [new D.Paragraph({ children: runs(c.tokens, header ? { bold: true, color: "FFFFFF", size: 17 } : { size: 17 }) })],
  });
  return new D.Table({
    width: { size: totalTw, type: D.WidthType.DXA }, columnWidths: widths, layout: D.TableLayoutType.FIXED,
    borders: { top: bd(), bottom: bd(), left: bd(), right: bd(), insideHorizontal: bd(), insideVertical: bd() },
    rows: [
      new D.TableRow({ tableHeader: true, cantSplit: true, children: t.header.map((c, i) => cell(c, true, i)) }),
      ...t.rows.map((r, ri) => new D.TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, false, i, ri % 2 === 1)) })),
    ],
  });
}

let numInstance = 0;
function blocks(ts) {
  const out = [];
  for (const t of ts) {
    switch (t.type) {
      case "heading": {
        const lvl = [null, D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_2, D.HeadingLevel.HEADING_3][t.depth] ?? D.HeadingLevel.HEADING_3;
        const section = t.depth === 2 && SECTION_RE.test(plain(t.tokens));
        out.push(new D.Paragraph({ heading: lvl, pageBreakBefore: section, keepNext: true, children: runs(t.tokens) }));
        break;
      }
      case "paragraph":
        if (isImagePara(t)) out.push(...imageBlock(t.tokens[0]));
        else {
          const label = t.tokens.length === 1 && t.tokens[0].type === "strong"; // "**Quick reference**" keeps with next
          out.push(new D.Paragraph({ spacing: { after: label ? 60 : 120, before: label ? 120 : 0 }, keepNext: label || /:$/.test(plain(t.tokens).trim()), children: runs(t.tokens) }));
        }
        break;
      case "list": t.__inst = ++numInstance; out.push(...listBlocks(t)); break;
      case "table": out.push(tableBlock(t), new D.Paragraph({ spacing: { after: 80 }, children: [] })); break;
      case "code":
        out.push(new D.Paragraph({
          shading: { type: D.ShadingType.CLEAR, fill: NAVY, color: "auto" }, spacing: { before: 80, after: 160 }, keepLines: true,
          border: { left: bd(ACCENT, 18) },
          children: t.text.split("\n").flatMap((line, i) => [new D.TextRun({ text: line, font: MONO, size: 16, color: "E2E8F0", break: i ? 1 : 0 })]),
        }));
        break;
      case "blockquote":
        for (const p of t.tokens) {
          if (p.type !== "paragraph") continue;
          out.push(new D.Paragraph({
            shading: { type: D.ShadingType.CLEAR, fill: "F0F9FF", color: "auto" }, border: { left: bd(ACCENT, 24) },
            indent: { left: 120 }, spacing: { before: 60, after: 140 }, keepLines: true, children: runs(p.tokens),
          }));
        }
        break;
      case "hr": out.push(new D.Paragraph({ border: { bottom: bd() }, spacing: { after: 160 }, children: [] })); break;
      default: break;
    }
  }
  return out;
}

function titleBlock() {
  const children = [];
  children.push(
    new D.Paragraph({ spacing: { after: 160 }, children: [
      new D.ImageRun({ type: "png", data: LOGO_PNG, transformation: { width: 44, height: 44 }, altText: { title: "Retentia", description: "Retentia logo", name: "retentia-logo" } }),
      new D.TextRun({ text: "  Retentia", color: "FFFFFF", bold: true, size: 30, position: "8pt" })] }),
    new D.Paragraph({ children: [new D.TextRun({ text: KICKER.toUpperCase(), color: "7DD3FC", bold: true, size: 17, characterSpacing: 30 })] }),
    new D.Paragraph({ spacing: { before: 80, after: 200 }, children: [new D.TextRun({ text: title, color: "FFFFFF", bold: true, size: 44 })] }),
    ...metaLines.map((l) => new D.Paragraph({ spacing: { after: 40 }, children: runs(l, { color: "CBD5E1", size: 18, strongColor: "FFFFFF" }) })),
  );
  return new D.Table({
    width: { size: 9360, type: D.WidthType.DXA }, columnWidths: [9360],
    borders: { top: bd(NAVY), left: bd(NAVY), right: bd(NAVY), bottom: bd(ACCENT, 36), insideHorizontal: bd(NAVY), insideVertical: bd(NAVY) },
    rows: [new D.TableRow({ children: [new D.TableCell({ shading: { type: D.ShadingType.CLEAR, fill: NAVY, color: "auto" }, margins: { top: 360, bottom: 300, left: 400, right: 400 }, children })] })],
  });
}

async function buildDocx() {
  const tocBlock = [
    new D.Paragraph({ spacing: { before: 280, after: 80 }, children: [new D.TextRun({ text: "CONTENTS", bold: true, color: NAVY, size: 20, characterSpacing: 20 })] }),
    ...sections.map((s, i) => new D.Paragraph({ numbering: { reference: "num", level: 0, instance: 0 }, spacing: { after: 40 }, children: [new D.TextRun({ text: s, color: SLATE })] })),
  ];
  const doc = new D.Document({
    creator: "Retentia", title, description: DESCRIPTION,
    styles: {
      default: { document: { run: { font: FONT, size: 19, color: SLATE }, paragraph: { spacing: { line: 276 } } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 30, bold: true, color: NAVY }, paragraph: { spacing: { before: 240, after: 140 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: ACCENT, space: 4 } } } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 24, bold: true, color: NAVY }, paragraph: { spacing: { before: 280, after: 100 } } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 21, bold: true, color: ACCENT }, paragraph: { spacing: { before: 220, after: 80 } } },
      ],
    },
    numbering: { config: [{ reference: "num", levels: [0, 1, 2].map((level) => ({ level, format: D.LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: D.AlignmentType.START, style: { paragraph: { indent: { left: 360 * (level + 1), hanging: 260 } } } })) }] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1100, left: 1270, right: 1270, footer: 500 } } },
      footers: { default: new D.Footer({ children: [new D.Paragraph({
        border: { top: bd() }, tabStops: [{ type: D.TabStopType.RIGHT, position: 9360 }],
        children: [
          new D.ImageRun({ type: "png", data: LOGO_PNG, transformation: { width: 11, height: 11 }, altText: { title: "Retentia", description: "Retentia logo", name: "retentia-logo-footer" } }),
          new D.TextRun({ text: " Retentia", bold: true, color: ACCENT, size: 15 }),
          new D.TextRun({ text: ` · ${FOOTER_TITLE}`, color: "64748B", size: 15 }),
          new D.TextRun({ children: ["\tPage ", D.PageNumber.CURRENT, " of ", D.PageNumber.TOTAL_PAGES], color: "64748B", size: 15 }),
        ] })] }) },
      children: [titleBlock(), ...tocBlock, ...blocks(body)],
    }],
  });
  const out = BASE + ".docx";
  fs.writeFileSync(out, await D.Packer.toBuffer(doc));
  return { out };
}

const pdf = await buildPdf();
const docx = await buildDocx();
console.log(`PDF : ${pdf.out} (${pdf.pages} pages)`);
console.log(`DOCX: ${docx.out} (${docFig} figures, ${(fs.statSync(docx.out).size / 1024 / 1024).toFixed(1)} MB)`);
