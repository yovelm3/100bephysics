/**
 * Hebrew change log (strict RTL) -> docs/changelog-he.pdf and docs/changelog-he.md
 *   node scripts/generate-changelog-pdf.mjs [data.json] [out.pdf]
 * The Markdown file (next to the PDF, same name) renders directly on GitHub: math as $`...`$.
 *
 * Source: docs/changelog-data.json (one entry per changed question, grouped by batch).
 * Text is Hebrew with inline math as $...$ (rendered with KaTeX). Every formula, number, unit and Latin
 * identifier is wrapped in <bdi dir="ltr"> so mixed Hebrew/English/numbers keep their order in the PDF.
 * Uses the Playwright + Chromium that are already installed.
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import katex from "katex";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataFile = process.argv[2] || path.join(ROOT, "docs/changelog-data.json");
const outFile = process.argv[3] || path.join(ROOT, "docs/changelog-he.pdf");
const data = JSON.parse(readFileSync(dataFile, "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ltr = (html) => `<bdi dir="ltr">${html}</bdi>`;

// A run of Latin letters / digits (with the symbols that live inside them: 1.5, m/s, 4×10, B, D, F).
const LATIN_RUN = /[A-Za-z0-9][A-Za-z0-9.,:/^_+\-×=()°%' ]*[A-Za-z0-9)°%]|[A-Za-z0-9]/g;

/** Hebrew text with $math$ -> safe HTML: math via KaTeX, every non-Hebrew run isolated left-to-right. */
function rich(text) {
  return String(text)
    .split(/(\$[^$]+\$)/g)
    .map((seg) => {
      if (seg.startsWith("$") && seg.endsWith("$") && seg.length > 2) {
        return ltr(katex.renderToString(seg.slice(1, -1), { throwOnError: true, output: "html" }));
      }
      // Split the raw text first and escape each piece, so HTML entities (&quot;) are never mistaken for Latin words.
      let out = "", last = 0;
      for (const m of seg.matchAll(LATIN_RUN)) {
        out += esc(seg.slice(last, m.index)) + ltr(esc(m[0]));
        last = m.index + m[0].length;
      }
      return out + esc(seg.slice(last));
    })
    .join("");
}

const MATH = {
  ok: { text: "תקין: התשובות השמורות נכונות", cls: "ok" },
  "key-error": { text: "נמצאה טעות בדף התשובות ותוקנה", cls: "err" },
  "key-rounding": { text: "עיגול בדף התשובות", cls: "warn" },
  "saved-fix": { text: "תוקנה תשובה שמורה", cls: "err" },
  "owner-decision": { text: "הבדל: לפי החלטת הבעלים", cls: "warn" },
  "data-fix": { text: "תוקן נתון חסר בשאלה", cls: "err" },
};
const KIND = { "key-error": "תיקון מתמטי", structure: "מבנה הפתרון", owner: "החלטת הבעלים", answer: "בדיקת התשובה", data: "נתון בשאלה" };

const allQ = data.batches.flatMap((b) => b.questions.map((q) => ({ ...q, batch: b })));
const nErr = new Set(allQ.filter((q) => q.math === "key-error" || q.math === "saved-fix" || q.math === "data-fix").map((q) => q.id)).size;
const verifiedBatches = data.batches.filter((b) => b.verifies);
const nVerified = new Set(verifiedBatches.flatMap((b) => b.questions.map((q) => q.id))).size;
const lastDate = data.batches.map((b) => b.date).sort().at(-1);

const summaryRows = allQ
  .map(
    (q, i) => `<tr>
      <td class="num">${ltr(i + 1)}</td>
      <td>${rich(q.label)}</td>
      <td>${esc(q.topic)}</td>
      <td>${esc(q.batch.title)}</td>
      <td><span class="tag ${MATH[q.math].cls}">${esc(MATH[q.math].text)}</span></td>
      <td class="num">${ltr(q.changes.length)}</td>
    </tr>`,
  )
  .join("");

const card = (q) => `
  <section class="card">
    <header>
      <h3>${rich(q.label)}</h3>
      <span class="meta">${esc(q.topic)} · מזהה ${ltr(esc(q.id))}</span>
      <span class="tag ${MATH[q.math].cls}">${esc(MATH[q.math].text)}</span>
    </header>
    ${q.verify ? `<p class="verify"><b>פתרון עצמאי מאפס:</b> ${rich(q.verify)}</p>` : ""}
    <table class="changes">
      <thead><tr><th class="c-part">סעיף</th><th class="c-kind">סוג</th><th class="c-txt">מה היה במקור</th><th class="c-txt">מה השתנה</th><th class="c-txt">למה</th></tr></thead>
      <tbody>${q.changes
        .map(
          (c) => `<tr><td class="c-part">${rich(c.part)}</td><td class="c-kind">${esc(KIND[c.kind] || c.kind)}</td>
          <td>${rich(c.before)}</td><td>${rich(c.after)}</td><td>${rich(c.why)}</td></tr>`,
        )
        .join("")}</tbody>
    </table>
  </section>`;

const sections = data.batches
  .map(
    (b) => `
  <h2>${esc(b.title)} <span class="date">${ltr(b.date)}</span></h2>
  <p class="lead">${rich(b.summary)}</p>
  ${b.questions.map(card).join("")}`,
  )
  .join("");

const katexCss = readFileSync(require.resolve("katex/dist/katex.min.css"), "utf8").replace(
  /url\(fonts\//g,
  `url(${pathToFileURL(path.dirname(require.resolve("katex/dist/katex.min.css"))).href}/fonts/`,
);

const html = `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<title>יומן שינויים – 100 בפיזיקה</title>
<style>
${katexCss}
:root { --ink:#133328; --dim:#48665a; --line:#cfe9dd; --accent:#0f766e; --bg:#f3fbf7; }
* { box-sizing: border-box; }
html, body { direction: rtl; text-align: right; }
body { margin: 0; font-family: "Heebo", "Noto Sans Hebrew", Arial, "Liberation Sans", "DejaVu Sans", sans-serif; color: var(--ink); font-size: 10.5pt; line-height: 1.55; }
bdi[dir="ltr"] { unicode-bidi: isolate; direction: ltr; white-space: nowrap; }
.katex { font-size: 1.02em; }
h1 { color: var(--accent); font-size: 21pt; margin: 0 0 2mm; }
h2 { color: var(--accent); font-size: 14.5pt; border-bottom: 2px solid var(--line); padding-bottom: 1.5mm; margin: 8mm 0 2mm; break-after: avoid; }
h2 .date { color: var(--dim); font-size: 10pt; font-weight: 400; margin-right: 3mm; }
h3 { margin: 0; font-size: 12pt; }
.sub { color: var(--dim); margin: 0 0 5mm; }
.lead { margin: 0 0 4mm; color: var(--dim); }
.stats { display: flex; gap: 4mm; margin: 4mm 0 6mm; }
.stat { flex: 1; background: var(--bg); border: 1px solid var(--line); border-radius: 3mm; padding: 3mm 4mm; }
.stat b { display: block; font-size: 16pt; color: var(--accent); }
table { width: 100%; border-collapse: collapse; }
th, td { border: 1px solid var(--line); padding: 1.6mm 2mm; vertical-align: top; text-align: right; }
th { background: var(--bg); font-weight: 700; }
td.num { text-align: center; width: 9mm; }
tr { break-inside: avoid; }
.tag { display: inline-block; border-radius: 10mm; padding: 0.3mm 2.5mm; font-size: 9pt; white-space: nowrap; }
.tag.ok { background: #e3f6ec; color: #145c36; }
.tag.err { background: #fde7e3; color: #8a2414; }
.tag.warn { background: #fff4d6; color: #6b4a00; }
.card { border: 1px solid var(--line); border-radius: 3mm; padding: 3mm 4mm; margin: 0 0 4mm; break-inside: avoid; }
.card header { display: flex; align-items: baseline; gap: 3mm; flex-wrap: wrap; margin-bottom: 2mm; }
.card .meta { color: var(--dim); font-size: 9.5pt; }
.card header .tag { margin-right: auto; }
.verify { background: var(--bg); border-radius: 2mm; padding: 2mm 3mm; margin: 0 0 2mm; }
.changes { font-size: 9.5pt; }
.changes { table-layout: fixed; }
.c-part { width: 15mm; } .c-kind { width: 19mm; } .c-txt { width: auto; }
</style>
</head>
<body>
  <h1>יומן שינויים במאגר השאלות</h1>
  <p class="sub">100 בפיזיקה · מכניקה לבגרות · עודכן ${ltr(lastDate)}</p>
  <div class="stats">
    <div class="stat"><b>${ltr(allQ.length)}</b>רשומות בטבלה</div>
    <div class="stat"><b>${ltr(nVerified)}</b>שאלות שנפתרו מחדש מאפס ואומתו (${esc(verifiedBatches.length)} סבבים)</div>
    <div class="stat"><b>${ltr(nErr)}</b>טעויות שתוקנו (בדף התשובות או בתשובה שמורה)</div>
  </div>
  <h2>טבלת סיכום</h2>
  <table>
    <thead><tr><th class="num">#</th><th>שאלה</th><th>נושא</th><th>סבב</th><th>בדיקה מתמטית</th><th class="num">שינויים</th></tr></thead>
    <tbody>${summaryRows}</tbody>
  </table>
  ${sections}
</body>
</html>`;

// ---------- Markdown (GitHub): same content, math as $`...`$, pipes escaped inside tables ----------
const mdText = (t) =>
  String(t)
    .split(/(\$[^$]+\$)/g)
    .map((seg) =>
      seg.startsWith("$") && seg.endsWith("$") && seg.length > 2
        ? "$`" + seg.slice(1, -1).replace(/\|/g, "\\vert ") + "`$"
        : seg.replace(/\|/g, "\\|").replace(/\n/g, " "),
    )
    .join("");
const md = [
  '<div dir="rtl">',
  "",
  "# יומן שינויים במאגר השאלות",
  "",
  `100 בפיזיקה · מכניקה לבגרות · עודכן ${lastDate}`,
  "",
  `- רשומות בטבלה: ${allQ.length}`,
  `- שאלות שנפתרו מחדש מאפס ואומתו: ${nVerified} (${verifiedBatches.length} סבבים)`,
  `- טעויות שתוקנו (בדף התשובות או בתשובה שמורה): ${nErr}`,
  "",
  "> קובץ זה נוצר אוטומטית מ-`docs/changelog-data.json` (הפקודה: `node scripts/generate-changelog-pdf.mjs`). גרסת הדפסה: `docs/changelog-he.pdf`.",
  "",
  "## טבלת סיכום",
  "",
  "| # | שאלה | נושא | סבב | בדיקה מתמטית | שינויים |",
  "|---|---|---|---|---|---|",
  ...allQ.map((q, i) => `| ${i + 1} | ${mdText(q.label)} | ${q.topic} | ${mdText(q.batch.title)} | ${MATH[q.math].text} | ${q.changes.length} |`),
  "",
  ...data.batches.flatMap((b) => [
    `## ${b.title} (${b.date})`,
    "",
    mdText(b.summary),
    "",
    ...b.questions.flatMap((q) => [
      `### ${mdText(q.label)} · ${q.topic}`,
      "",
      `מזהה: \`${q.id}\` · **${MATH[q.math].text}**`,
      "",
      ...(q.verify ? [`**פתרון עצמאי מאפס:** ${mdText(q.verify)}`, ""] : []),
      "| סעיף | סוג | מה היה במקור | מה השתנה | למה |",
      "|---|---|---|---|---|",
      ...q.changes.map((c) => `| ${mdText(c.part)} | ${KIND[c.kind] || c.kind} | ${mdText(c.before)} | ${mdText(c.after)} | ${mdText(c.why)} |`),
      "",
    ]),
  ]),
  "</div>",
  "",
].join("\n");
const mdFile = outFile.replace(/\.pdf$/, ".md");
writeFileSync(mdFile, md);
console.log(`wrote ${path.relative(ROOT, mdFile)}`);

const dir = mkdtempSync(path.join(tmpdir(), "changelog-"));
const htmlFile = path.join(dir, "changelog.html");
writeFileSync(htmlFile, html);
if (process.env.CHANGELOG_HTML) writeFileSync(process.env.CHANGELOG_HTML, html);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(htmlFile).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: outFile,
    format: "A4",
    printBackground: true,
    margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" },
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate:
      '<div dir="rtl" style="width:100%;font-size:8pt;color:#48665a;text-align:center;font-family:Arial,sans-serif">עמוד <span class="pageNumber"></span> מתוך <span class="totalPages"></span></div>',
  });
  console.log(`wrote ${path.relative(ROOT, outFile)} (${allQ.length} entries)`);
} finally {
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
}
