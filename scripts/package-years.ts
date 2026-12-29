/**
 * Builds the folder of the last ten years (2016–2026), which opens from a disk with no server and no internet:
 *   out/bagrut-2016-2026/start.html, <year>.html, files/ (code, style, people), print/<year>.pdf   and the same as a .zip
 * Run: npm run package:years [-- 2016 2017]  (years: rebuild only these pages; needs Chromium for the PDFs)
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(__dirname, ".."), out = path.join(root, "out/bagrut-2016-2026"), files = path.join(out, "files");
const YEARS = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016];
const only = process.argv.slice(2).map(Number).filter(Boolean), years = only.length ? only : YEARS;
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
/** Resolves a package that another package brings (esbuild, Tailwind's compiler). */
const need = (name: string) => createRequire(fs.realpathSync(path.join(root, "node_modules/@tailwindcss/turbopack/package.json")))(name);

type Json = { id: string; source: { label: string }; stem: string; figure: { alt?: string } | null; parts: { label: string; intro?: string; question: string; answer: { type: string; choices?: string[] }; solution: unknown[]; finalAnswer?: string | null }[] };
const all = fs.readdirSync(path.join(root, "content/bagrut"), { recursive: true }).map(String)
  .filter((f) => /bagrut-20(1[6-9]|2[0-6])-q\d+\.json$/.test(f)).map((f) => ({ f, j: JSON.parse(read(`content/bagrut/${f}`)) as Json }));

const MIME: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".glb": "model/gltf-binary", ".fbx": "application/octet-stream" };
/** The files a year's scenes load, as one script of data URLs (a page opened from a disk may not read files by itself). */
function assetsOf(ids: string[]) {
  const text = ids.map((id) => read(`src/lib/animations3d/scenes/${id}.ts`)).join("\n"), dirs = new Set<string>();
  for (const d of fs.readdirSync(path.join(root, "public/characters"))) if (new RegExp(`["']${d}["']`).test(text)) dirs.add(`characters/${d}`);
  if (/look: "cat"/.test(text) || /room: "living"/.test(text)) { dirs.add("characters/siamese"); dirs.add("rooms/living"); }
  if (/"planet"/.test(text)) dirs.add("textures");
  const list = [...dirs].flatMap((d) => fs.readdirSync(path.join(root, "public", d)).filter((n) => MIME[path.extname(n)]).map((n) => `${d}/${n}`));
  return `window.__FIGURE_ASSETS__=${JSON.stringify(Object.fromEntries(list.map((p) => [`/${p}`, `data:${MIME[path.extname(p)]};base64,${fs.readFileSync(path.join(root, "public", p)).toString("base64")}`])))};`;
}

const html = (title: string, head: string, body: string) => `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<link rel="stylesheet" href="files/style.css">${head}</head><body>${body}</body></html>`;

async function main() {
  fs.mkdirSync(files, { recursive: true }); fs.mkdirSync(path.join(out, "print"), { recursive: true });

  // the code: the site's own player and solution components, with only these years' scenes
  const esbuild = createRequire(fs.realpathSync(path.join(root, "node_modules/tsx/package.json")))("esbuild");
  await esbuild.build({
    entryPoints: [path.join(root, "scripts/package-years/page.tsx")], outfile: path.join(files, "player.js"), bundle: true, minify: true, format: "iife", target: "es2020",
    jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, tsconfig: path.join(root, "tsconfig.json"), legalComments: "none", charset: "utf8",
    plugins: [{ name: "scenes", setup(b: { onResolve: (o: object, f: () => object) => void; onLoad: (o: object, f: () => object) => void }) {
      b.onResolve({ filter: /^virtual:scenes$/ }, () => ({ path: "scenes", namespace: "scenes" }));
      b.onLoad({ filter: /.*/, namespace: "scenes" }, () => ({ resolveDir: root, loader: "ts",
        contents: all.map(({ j }, i) => `import { scene as s${i} } from "@/lib/animations3d/scenes/${j.id}";`).join("\n") + `\nexport const SCENES = {${all.map(({ j }, i) => `"${j.id}": s${i}`).join(",")}};` }));
    } }],
  });

  // the style: Tailwind over the same components, the fonts inside the file
  const { compile } = need("@tailwindcss/node"), { Scanner } = need("@tailwindcss/oxide");
  const css = await compile(read("src/app/globals.css"), { base: path.join(root, "src/app"), onDependency() {} });
  const used = new Scanner({ sources: [{ base: path.join(root, "src/components"), pattern: "**/*", negated: false }, { base: path.join(root, "scripts/package-years"), pattern: "**/*", negated: false }] }).scan();
  const woff = (p: string) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, p)).toString("base64")}) format("woff2")`;
  const katex = read("node_modules/katex/dist/katex.min.css").replace(/src:url\((fonts\/[^)]+\.woff2)\)[^;}]*/g, (_, f) => `src:${woff(`node_modules/katex/dist/${f}`)}`);
  const face = (f: string, range: string) => `@font-face{font-family:Heebo;font-weight:100 900;src:${woff(`scripts/package-years/${f}`)};unicode-range:${range}}`;
  fs.writeFileSync(path.join(files, "style.css"), [
    face("heebo-hebrew-wght-normal.woff2", "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F"), face("heebo-latin-wght-normal.woff2", "U+0000-00FF,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2122,U+2212"),
    ":root{--font-hebrew:Heebo}", katex, css.build(used), "@page{size:A4;margin:14mm 12mm}@media print{body{background:#fff;font-size:12px}article{border:0!important;padding:0!important}figure,h2,h3,h4{break-inside:avoid;break-after:auto}h2,h3,h4{break-after:avoid}.sol-tex{overflow:visible!important}div:has(>.sol-tex),li,p{break-inside:avoid}div:has(>div>.sol-tex){overflow:visible!important}figure .max-w-sm{max-width:62mm!important}figure .max-w-xl{max-width:110mm!important}button span[aria-hidden]{display:none!important}}",
  ].join("\n"));

  for (const year of years) {
    const qs = all.filter(({ j }) => j.id.includes(`-${year}-`)).sort((a, b) => Number(a.j.id.split("-q")[1]) - Number(b.j.id.split("-q")[1]));
    const exam = { year, years: YEARS, questions: qs.map(({ f, j }) => {
      const svg = path.join(root, "content/bagrut", f.replace(/\.json$/, ".svg"));
      return { id: j.id, n: Number(j.id.split("-q")[1]), stem: j.stem, svg: fs.existsSync(svg) ? fs.readFileSync(svg, "utf8") : null, alt: j.figure?.alt ?? "ציור השאלה",
        parts: j.parts.map((p) => ({ label: p.label, intro: p.intro, question: p.question, choices: p.answer.choices, steps: p.solution, final: p.finalAnswer })) };
    }) };
    fs.writeFileSync(path.join(files, `${year}.js`), `${assetsOf(qs.map((q) => q.j.id))}\nwindow.__EXAM__=${JSON.stringify(exam)};`);
    fs.writeFileSync(path.join(out, `${year}.html`), html(`בגרות במכניקה ${year}`, "", `<div id="root"></div><script src="files/${year}.js"></script><script src="files/player.js"></script>`));
  }
  const count = (y: number) => all.filter(({ j }) => j.id.includes(`-${y}-`)).length;
  fs.writeFileSync(path.join(out, "start.html"), html("בגרויות במכניקה 2016 עד 2026", "", `<main class="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6"><h1 class="text-3xl font-bold">בגרויות במכניקה, 2016 עד 2026</h1>
<p>${all.length} שאלות עם ציורים, פתרון מלא לכל סעיף והנפשה בתלת-ממד לכל סעיף. הכול עובד בלי אינטרנט.</p>
<table class="w-full border-collapse bg-surface"><thead><tr class="bg-accent-soft"><th class="border border-line p-3 text-start">שנה</th><th class="border border-line p-3 text-start">שאלות</th><th class="border border-line p-3 text-start">צפייה עם הנפשות</th><th class="border border-line p-3 text-start">להדפסה</th></tr></thead><tbody>
${YEARS.map((y) => `<tr><td class="border border-line p-3 font-bold">${y}</td><td class="border border-line p-3">${count(y)}</td><td class="border border-line p-3"><a class="font-bold text-accent underline" href="${y}.html">פתיחת בגרות ${y}</a></td><td class="border border-line p-3"><a class="text-accent underline" href="print/${y}.pdf">קובץ PDF</a></td></tr>`).join("\n")}
</tbody></table></main>`));
  fs.copyFileSync(path.join(root, "public/characters/CREDITS.md"), path.join(files, "CREDITS.md"));
  fs.copyFileSync(path.join(root, "scripts/package-years/HEEBO-LICENSE.txt"), path.join(files, "HEEBO-LICENSE.txt"));

  execFileSync("node", [path.join(root, "scripts/package-years/pdf.cjs"), out, ...years.map(String)], { stdio: "inherit" });
  fs.rmSync(`${out}.zip`, { force: true });
  execFileSync("python3", ["-c", "import shutil,sys; shutil.make_archive(sys.argv[1],'zip',sys.argv[2],sys.argv[3])", out, path.dirname(out), path.basename(out)]);
  console.log(`${years.length} exams, ${all.length} questions: ${out}.zip (${(fs.statSync(`${out}.zip`).size / 1e6).toFixed(1)} MB)`);
}
main();
