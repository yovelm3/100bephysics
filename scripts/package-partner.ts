/**
 * The partner's (B-Master) package of the mechanics Bagrut exams of a stretch of years: questions, solutions and drawings
 * in the exchange format v1 (a subset of export/v1), and the standalone 3D player. Writes out/<NAME>/ and out/<NAME>.zip.
 *   npm run package:partner -- 2010 2015     (after npm run export:bmaster; nothing is sent anywhere)
 * The first package (2016 2026) is already with the partner: each finished stage is a new package of its own.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { buildStyle, esbuild } from "./package-lib";

/** Lower-case letters, digits and hyphens only: safe in a web address, on every server and in every file system. */
const [FROM, TO] = process.argv.slice(2).map(Number);
if (!(FROM >= 1980 && TO >= FROM)) { console.error("which years? npm run package:partner -- 2010 2015"); process.exit(1); }
const NAME = `bagrut-mechanics-${FROM}-${TO}`;
const root = path.resolve(__dirname, ".."), src = path.join(root, "export/v1"), out = path.join(root, "out", NAME), player = path.join(out, "player");
const sha = (f: string) => createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const list = (d: string) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(d, path.join(e.parentPath, e.name)).split(path.sep).join("/")).sort();

async function main() {
  fs.rmSync(out, { recursive: true, force: true });
  for (const d of ["questions", "figures", "player/fonts"]) fs.mkdirSync(path.join(out, d), { recursive: true });

  // questions, solutions, drawings: exactly the exported files
  const manifest = JSON.parse(fs.readFileSync(path.join(src, "manifest.json"), "utf8"));
  const known = new Map<string, string>(manifest.files.map((f: { path: string; sha256: string }) => [f.path, f.sha256]));
  const copy = (f: string) => { if (known.get(f) !== sha(path.join(src, f))) throw new Error(`${f} differs from the manifest: run npm run export:bmaster`); fs.copyFileSync(path.join(src, f), path.join(out, f)); };
  const changed = execFileSync("git", ["diff", "--name-only", manifest.sourceCommit, "--", "content"], { cwd: root }).toString().trim();
  if (changed) throw new Error(`content changed since the export: run npm run export:bmaster\n${changed}`);
  type Q = { id: string; verification: unknown; figure: { file: string } | null; parts: { label: string; hasAnimation: boolean; finalAnswer: string | null; solution: { explain?: string }[] }[] };
  const questions: Q[] = fs.readdirSync(path.join(src, "questions")).filter((f) => { const y = Number(/^bagrut-(\d{4})-q\d+\.json$/.exec(f)?.[1]); return y >= FROM && y <= TO; })
    .map((f) => { copy(`questions/${f}`); return JSON.parse(fs.readFileSync(path.join(src, "questions", f), "utf8")); });
  for (const q of questions) {
    const none = q.parts.filter((p) => !p.hasAnimation); if (none.length) throw new Error(`${q.id}: no animation for ${none.map((p) => p.label)}`);
    // one form for every part: an opening explanation, the steps, a final answer with a number, and an animation
    const odd = q.parts.filter((p) => !p.solution[0]?.explain || p.solution.length < 2 || !/\d/.test(p.finalAnswer ?? "")); if (odd.length) throw new Error(`${q.id}: not in the common form: ${odd.map((p) => p.label)}`);
    if (!q.figure) throw new Error(`${q.id}: no drawing`);
    if (!q.verification) throw new Error(`${q.id} is not verified`);
    if (q.figure) copy(`figures/${q.figure.file}`);
  }
  copy("topics.json");

  // the player: one small file per question, loaded when it is shown
  const labels = Object.fromEntries(questions.map((q) => [q.id, q.parts.map((p) => p.label)]));
  await esbuild.build({
    entryPoints: { player: path.join(root, "scripts/package-partner/player.tsx") }, outdir: player, entryNames: "[name]", chunkNames: "chunks/[name]-[hash]", bundle: true, minify: true, splitting: true, format: "esm", target: "es2020",
    jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, tsconfig: path.join(root, "tsconfig.json"), legalComments: "none", charset: "utf8",
    plugins: [{ name: "scenes", setup(b: { onResolve: (o: object, f: () => object) => void; onLoad: (o: object, f: () => object) => void }) {
      b.onResolve({ filter: /^virtual:scenes$/ }, () => ({ path: "scenes", namespace: "scenes" }));
      b.onLoad({ filter: /.*/, namespace: "scenes" }, () => ({ resolveDir: root, loader: "ts",
        contents: `export const PARTS = ${JSON.stringify(labels)};\nexport const LOAD = {${questions.map((q) => `"${q.id}": () => import("@/lib/animations3d/scenes/${q.id}")`).join(",")}};` }));
    } }],
  });
  fs.writeFileSync(path.join(player, "player.css"), await buildStyle((f) => { fs.copyFileSync(f, path.join(player, "fonts", path.basename(f))); return `fonts/${path.basename(f)}`; }));
  fs.copyFileSync(path.join(root, "scripts/package-partner/colors.css"), path.join(player, "colors.css"));
  fs.writeFileSync(path.join(player, "parts.json"), JSON.stringify(labels, null, 1));
  fs.writeFileSync(path.join(player, "index.html"), `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>100 בפיזיקה: הנפשה</title>
<link rel="stylesheet" href="player.css"><link rel="stylesheet" href="colors.css"></head><body><div id="figure"></div><script type="module" src="player.js"></script></body></html>
`);

  // the people, the room and the Earth that these questions use
  const text = questions.map((q) => fs.readFileSync(path.join(root, `src/lib/animations3d/scenes/${q.id}.ts`), "utf8")).join("\n");
  const dirs = fs.readdirSync(path.join(root, "public/characters"), { withFileTypes: true }).filter((d) => d.isDirectory() && ((d.name === "siamese" && "bagrut-2016-q1" in labels) || new RegExp(`["']${d.name}["']`).test(text))).map((d) => `characters/${d.name}`);
  for (const d of [...dirs, ...("bagrut-2016-q1" in labels ? ["rooms"] : []), "textures", "ground"]) fs.cpSync(path.join(root, "public", d), path.join(player, d), { recursive: true });
  fs.copyFileSync(path.join(root, "public/characters/CREDITS.md"), path.join(player, "CREDITS.md"));
  fs.copyFileSync(path.join(root, "scripts/package-years/HEEBO-LICENSE.txt"), path.join(player, "fonts/HEEBO-LICENSE.txt"));

  for (const f of ["demo.html", "demo.js"]) fs.copyFileSync(path.join(root, "scripts/package-partner", f), path.join(out, f));
  const fill: Record<string, string> = { NAME, FROM: String(FROM), TO: String(TO), QUESTIONS: String(questions.length), PARTS: String(questions.flatMap((q) => q.parts).length), EXAMPLE: questions[0].id,
    CAT: labels["bagrut-2016-q1"] ? "שורת הקרדיט מתחת לחתול ב-2016 שאלה 1 היא תנאי של הרישיון, ואסור להסתיר אותה. " : "" };
  fs.writeFileSync(path.join(out, "README.md"), fs.readFileSync(path.join(root, "scripts/package-partner/README.md"), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k: string) => { if (!(k in fill)) throw new Error(`README: ${k}`); return fill[k]; }));
  fs.copyFileSync(path.join(root, "docs/exchange-format-v1.md"), path.join(out, "exchange-format-v1.md"));

  const files = list(out), odd = files.filter((f) => !/^[A-Za-z0-9._/-]+$/.test(f));
  if (odd.length) throw new Error(`file names that may break in a web address: ${odd.join(", ")}`);
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify({ ...manifest, package: NAME, questionCount: questions.length, removed: [], files: files.map((f) => ({ path: f, sha256: sha(path.join(out, f)) })) }, null, 2) + "\n");
  fs.rmSync(`${out}.zip`, { force: true });
  execFileSync("python3", ["-c", "import shutil,sys; shutil.make_archive(sys.argv[1],'zip',sys.argv[2],sys.argv[3])", out, path.dirname(out), NAME]);
  const parts = questions.flatMap((q) => q.parts);
  console.log(`${NAME}: ${questions.length} questions, ${parts.length} parts, ${files.length + 1} files, zip ${(fs.statSync(`${out}.zip`).size / 1e6).toFixed(1)} MB`);
}
main().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
