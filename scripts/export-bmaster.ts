/**
 * Export for B-Master, exchange format v1 (docs/exchange-format-v1.md).
 *   npm run export:bmaster                  content:check, then write export/v1/
 *   npm run export:bmaster -- --allow-dirty export even with uncommitted content changes (for trying things out only)
 *
 * Writes export/v1/{manifest.json, topics.json, questions/<id>.json, figures/<id>.svg}. Commit the folder:
 * B-Master pulls a specific commit. Fails (and writes nothing) if any rule of the format is broken.
 */
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadContent, checkSvg } from "../src/lib/content/load";
import {
  FORMAT_VERSION, SVG_CLASSES, SVG_VARS, UNITS, exchangeFigure, svgClassesOf, svgVarsOf, textProblems, texError, textsOf, toExchange, unitsOf,
  type ExchangeQuestion, type Manifest,
} from "../src/lib/content/exchange";
import { SPECS } from "../src/lib/animations/q";

/** Animations that are not built on the shared engine: number of parts they cover. */
const LEGACY_ANIMATIONS: Record<string, number> = { "bagrut-1987-q1": 3 };
/**
 * Whether question texts were rephrased from the source. v1 (owner's decision, 2026-12-08): false. The texts
 * follow the exam; a light rewording (physics, numbers and parts unchanged) may come in a later export.
 */
const REWORDED = false;
/**
 * Questions whose source cannot be confirmed as an official Ministry of Education Bagrut exam: origin "other".
 * B-Master does not publish them until the source is clarified in writing.
 */
const ORIGIN_OTHER: Record<string, string> = {
  "bagrut-1980r-q2": "marked \"Rehovot\" in the compilation: not confirmable as a national Ministry exam",
};

const repo = path.resolve(__dirname, "..");
const outDir = path.join(repo, "export/v1");
const allowDirty = process.argv.includes("--allow-dirty");

async function main() {
  const { topics, exercises, errors } = loadContent(path.join(repo, "content"));
  if (errors.length) fail(errors);

  const dirty = execSync("git status --porcelain -- content src/lib/content", { cwd: repo }).toString().trim();
  if (dirty && !allowDirty) fail(["uncommitted content changes. Commit first, so sourceCommit points at what was exported:", dirty]);
  const sourceCommit = execSync("git rev-parse HEAD", { cwd: repo }).toString().trim() + (dirty ? "-dirty" : "");

  const problems: string[] = [];
  const warnings: string[] = [];
  const questions: { q: ExchangeQuestion; figure: string | null }[] = [];
  const vars = new Set<string>(), classes = new Set<string>();

  const checkDrawing = (svg: string, where: string, prefix: string) => {
    const bad = checkSvg(svg);
    if (bad) problems.push(`${where}: ${bad}`);
    // Every internal id carries the "<questionId>-<figIndex>-" prefix, and every reference points at an id of the same drawing.
    const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const id of ids) if (!id.startsWith(prefix)) problems.push(`${where}: id "${id}" is not scoped with "${prefix}"`);
    for (const m of svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)) {
      const ref = m[1] ?? m[2];
      if (!ids.has(ref)) problems.push(`${where}: reference #${ref} has no matching id in the drawing`);
    }
    for (const v of svgVarsOf(svg)) {
      if ((SVG_VARS as readonly string[]).includes(v)) vars.add(v);
      else problems.push(`${where}: colour variable ${v} not in SVG_VARS`);
    }
    for (const c of svgClassesOf(svg)) {
      if ((SVG_CLASSES as readonly string[]).includes(c)) classes.add(c);
      else problems.push(`${where}: class "${c}" not in SVG_CLASSES`);
    }
  };

  for (const id of Object.keys(ORIGIN_OTHER)) if (!exercises.some((x) => x.exercise.id === id)) problems.push(`ORIGIN_OTHER: no question "${id}"`);
  for (const { exercise: e, svg } of exercises) {
    if (e.status !== "published" || e.needsReview) continue;
    let animatedParts = LEGACY_ANIMATIONS[e.id] ?? 0;
    if (SPECS[e.id]) animatedParts = (await SPECS[e.id]()).spec.parts.length;
    const q = toExchange(e, { animatedParts, reworded: REWORDED, originOther: e.id in ORIGIN_OTHER });
    const W = e.id;

    let figure: string | null = null;
    if (e.figure) {
      if (e.figure.type !== "svg" || !svg) problems.push(`${W}: figure must be SVG`);
      else {
        figure = exchangeFigure(e.id, svg);
        checkDrawing(figure, `${W} figure`, `${W}-1-`);
      }
      if (!e.figure.alt.trim()) problems.push(`${W}: figure needs alt text`);
    }
    let figIndex = e.figure ? 1 : 0;
    q.parts.forEach((p) => p.solution.forEach((s, i) => "draw" in s && checkDrawing(s.draw, `${W} part ${p.label} solution ${i}`, `${W}-${++figIndex}-`)));

    for (const u of unitsOf(q)) if (!(UNITS as readonly string[]).includes(u)) problems.push(`${W}: unit "${u}" not in UNITS`);
    let digitTexts = 0;
    for (const t of textsOf(q)) {
      if (t.tex) {
        const err = texError(t.text);
        if (err) problems.push(`${W} ${t.where}: ${err}`);
        continue;
      }
      for (const p of textProblems(t.text)) problems.push(`${W} ${t.where}: ${p}`);
      // Soft rule: numbers in Hebrew text go inside $...$ so they keep their direction. Alt text is plain text
      // for screen readers and a cell or choice that is only a number cannot flip, so those are not counted.
      const outside = t.text.split("$").filter((_, i) => i % 2 === 0).join("");
      if (t.where !== "figure.alt" && /\d/.test(outside) && !/^\s*[-−]?[\d.,]+\s*$/.test(t.text)) digitTexts++;
    }
    if (digitTexts) warnings.push(`${W}: ${digitTexts} text(s) with digits outside $...$`);
    questions.push({ q, figure });
  }

  // Stability against the previous export: ids never vanish silently, part labels never change.
  const ids = new Set(questions.map((x) => x.q.id));
  let removed: string[] = [];
  const prevManifest = path.join(outDir, "manifest.json");
  if (existsSync(prevManifest)) {
    const prev = JSON.parse(readFileSync(prevManifest, "utf8")) as Manifest;
    const prevIds = prev.files.map((f) => f.path.match(/^questions\/(.+)\.json$/)?.[1]).filter((x): x is string => !!x);
    removed = [...new Set([...(prev.removed ?? []), ...prevIds.filter((id) => !ids.has(id))])].filter((id) => !ids.has(id)).sort();
    for (const id of prevIds) {
      const now = questions.find((x) => x.q.id === id)?.q;
      if (!now) continue;
      const before = JSON.parse(readFileSync(path.join(outDir, "questions", `${id}.json`), "utf8")) as ExchangeQuestion;
      const lost = before.parts.map((p) => p.label).filter((l) => !now.parts.some((p) => p.label === l));
      if (lost.length) problems.push(`${id}: part label(s) ${lost.join(", ")} were published and are gone. Coordinate with B-Master first`);
    }
    const prevTopics = JSON.parse(readFileSync(path.join(outDir, "topics.json"), "utf8")) as typeof topics;
    const topicIds = new Set(topics.topics.flatMap((t) => [t.id, ...t.subtopics.map((s) => s.id)]));
    for (const t of prevTopics.topics) for (const id of [t.id, ...t.subtopics.map((s) => s.id)]) if (!topicIds.has(id)) problems.push(`topic id "${id}" was exported before and is gone`);
  }

  if (problems.length) fail(problems);

  // Write.
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(path.join(outDir, "questions"), { recursive: true });
  mkdirSync(path.join(outDir, "figures"), { recursive: true });
  const files: Manifest["files"] = [];
  const put = (rel: string, content: string) => {
    writeFileSync(path.join(outDir, rel), content);
    files.push({ path: rel, sha256: createHash("sha256").update(content).digest("hex") });
  };
  put("topics.json", json({ topics: topics.topics }));
  for (const { q, figure } of questions.sort((a, b) => a.q.id.localeCompare(b.q.id))) {
    put(`questions/${q.id}.json`, json(q));
    if (figure) put(`figures/${q.id}.svg`, figure.endsWith("\n") ? figure : figure + "\n");
  }
  const manifest: Manifest = {
    formatVersion: FORMAT_VERSION,
    subject: "physics",
    exportedAt: new Date().toISOString(),
    sourceCommit,
    questionCount: questions.length,
    files: files.sort((a, b) => a.path.localeCompare(b.path)),
    svgVars: [...vars].sort(),
    svgClasses: [...classes].sort(),
    removed,
  };
  writeFileSync(prevManifest, json(manifest));

  const onDisk = readdirSync(path.join(outDir, "questions")).length;
  console.log(`✓ export/v1: ${questions.length} questions (${onDisk} files), ${manifest.files.filter((f) => f.path.startsWith("figures/")).length} figures, ${removed.length} removed · source ${sourceCommit.slice(0, 12)}`);
  console.log(`  svgVars: ${manifest.svgVars.join(" ")} · svgClasses: ${manifest.svgClasses.join(" ")}`);
  console.log(`  reworded: ${REWORDED} · origin "other": ${Object.keys(ORIGIN_OTHER).join(", ") || "none"}`);
  if (warnings.length) console.log(`  ⚠ ${warnings.length} question(s) have digits outside $...$ in text (not blocking):\n    ` + warnings.slice(0, 5).join("\n    ") + (warnings.length > 5 ? "\n    ..." : ""));
}

const json = (x: unknown) => JSON.stringify(x, null, 2) + "\n";
function fail(lines: string[]): never {
  console.error(`✗ export failed, nothing written (${lines.length} problem(s)):`);
  for (const l of lines.slice(0, 60)) console.error("  - " + l);
  if (lines.length > 60) console.error(`  ... and ${lines.length - 60} more`);
  process.exit(1);
}

main();
