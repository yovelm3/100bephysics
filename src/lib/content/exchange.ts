import katex from "katex";
import type { Exercise, SolutionStep } from "./schema";
import { SKILLS } from "./schema";

/**
 * Exchange format v1 (docs/exchange-format-v1.md): what `npm run export:bmaster` writes to export/v1/ for B-Master.
 * The only contract with B-Master. Change it only with a new formatVersion, never in place.
 * Holds answers, solutions, rubrics: built in scripts only, never sent to a browser.
 */

export const FORMAT_VERSION = 1 as const;

/** Closed list of answer units. A new unit is added here; the export fails on any other. "" = no unit. */
export const UNITS = [
  "m/s", "m", "N", "s", "m/s^2", "kg", "J", "°", "N/m", "kg·m/s", "h", "Hz", "rad/s", "km/h", "km", "day", "cm",
  "N·s", "year", "s^2/m^3", "cm/s", "W", "R", "Hz^2", "%", "",
] as const;

/** Drawing colour variables B-Master maps to its own colours. A new one is added here and to globals.css. */
export const SVG_VARS = ["--d-line", "--d-body", "--d-label", "--d-dim", "--d-hatch", "--d-fill", "--d-ask", "--d-force", "--d-paper", "--d-on-body"] as const;
/** Text classes in drawings; B-Master styles them itself. */
export const SVG_CLASSES = ["label", "dim", "force", "heb"] as const;

export type Skill = (typeof SKILLS)[number];

export type ExchangeAnswer =
  | { type: "number"; value: number; unit: string; tolerancePct: number | null }
  | { type: "multi"; items: { label: string; value: number; unit: string; tolerancePct: number | null }[] }
  | { type: "choice"; choices: string[]; correct: number }
  | { type: "open" };

export type YesNoInteraction = {
  kind: "yesno";
  correct: "yes" | "no";
  ifYes: { input: "number" | "text"; unit?: string };
  ifNo: { input: "number" | "text"; unit?: string };
  maxWrong: number;
  afterMaxWrong: string;
  hint: string;
};

export type ExchangePart = {
  label: string;
  intro: string | null;
  prompt: string;
  skills: Skill[];
  answer: ExchangeAnswer;
  finalAnswer: string;
  solution: SolutionStep[];
  rubric: string[] | null;
  interaction: YesNoInteraction | null;
  hasAnimation: boolean;
};

export type ExchangeQuestion = {
  id: string;
  topic: string;
  subtopic: string;
  position: number;
  source: { year: number | null; label: string | null; origin: "ministry-bagrut" | "author" | "other"; reworded: boolean };
  level: "high-school" | "mechina";
  highSchoolChallenge: boolean;
  difficulty: 1 | 2 | 3 | 4 | 5;
  verification: { batch: string; date: string } | null;
  summary: string;
  concepts: string[];
  authorNote: string | null;
  stem: string;
  figure: { file: string; alt: string } | null;
  media3dUrl: string | null;
  parts: ExchangePart[];
};

export type Manifest = {
  formatVersion: typeof FORMAT_VERSION;
  subject: "physics";
  exportedAt: string;
  sourceCommit: string;
  questionCount: number;
  files: { path: string; sha256: string }[];
  svgVars: string[];
  svgClasses: string[];
  removed: string[];
};

/**
 * Gives every id defined in a drawing a prefix (and rewrites its references), so several drawings on one page
 * do not share ids like "f-hatch" (the browser would use the first definition for all of them).
 */
export function scopeSvgIds(svg: string, prefix: string): string {
  const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  if (!ids.size) return svg;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const alt = [...ids].sort((a, b) => b.length - a.length).map(esc).join("|");
  return svg
    .replace(new RegExp(`(\\sid=")(${alt})"`, "g"), `$1${prefix}$2"`)
    .replace(new RegExp(`url\\(#(${alt})\\)`, "g"), `url(#${prefix}$1)`)
    .replace(new RegExp(`((?:xlink:)?href=")#(${alt})"`, "g"), `$1#${prefix}$2"`);
}

/** CSS variables a drawing uses. */
export const svgVarsOf = (svg: string) => [...new Set([...svg.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))];
/** Classes a drawing uses. */
export const svgClassesOf = (svg: string) => [...new Set([...svg.matchAll(/\sclass="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)))];

/** Problems in one text field: $$, odd $, HTML, Markdown, formulas KaTeX cannot render. */
export function textProblems(s: string): string[] {
  const out: string[] = [];
  if (s.includes("$$")) out.push("uses $$ (inline $...$ only)");
  const pieces = s.split("$");
  if (pieces.length % 2 === 0) return [...out, "odd number of $"];
  const outside = pieces.filter((_, i) => i % 2 === 0).join(" ");
  if (/<\/?[a-zA-Z][^>]*>/.test(outside)) out.push("contains HTML");
  if (/\*\*|__|`|^\s*#{1,6}\s|\[[^\]]+\]\([^)]+\)/m.test(outside)) out.push("contains Markdown");
  for (let i = 1; i < pieces.length; i += 2) {
    const e = texError(pieces[i]);
    if (e) out.push(e);
  }
  return out;
}

/** A KaTeX error for a bare formula (no $), or null. */
export function texError(tex: string): string | null {
  try {
    katex.renderToString(tex, { throwOnError: true, strict: "ignore" });
    return null;
  } catch (e) {
    return `KaTeX: ${String((e as Error).message).slice(0, 100)} :: ${tex.slice(0, 60)}`;
  }
}

/** Every text field of a question, with a path for messages. `tex` = bare LaTeX (no $). */
export function textsOf(q: ExchangeQuestion): { where: string; text: string; tex?: boolean }[] {
  const t: { where: string; text: string; tex?: boolean }[] = [
    { where: "stem", text: q.stem },
    { where: "summary", text: q.summary },
    ...(q.authorNote ? [{ where: "authorNote", text: q.authorNote }] : []),
    ...q.concepts.map((c, i) => ({ where: `concepts[${i}]`, text: c })),
    ...(q.figure ? [{ where: "figure.alt", text: q.figure.alt }] : []),
  ];
  for (const p of q.parts) {
    const w = `part ${p.label}`;
    t.push({ where: `${w} prompt`, text: p.prompt }, { where: `${w} finalAnswer`, text: p.finalAnswer });
    if (p.intro) t.push({ where: `${w} intro`, text: p.intro });
    if (p.answer.type === "choice") p.answer.choices.forEach((c, i) => t.push({ where: `${w} choice ${i}`, text: c }));
    if (p.answer.type === "multi") p.answer.items.forEach((it, i) => t.push({ where: `${w} item ${i} label`, text: it.label }));
    (p.rubric ?? []).forEach((r, i) => t.push({ where: `${w} rubric ${i}`, text: r }));
    if (p.interaction) t.push({ where: `${w} interaction.hint`, text: p.interaction.hint }, { where: `${w} interaction.afterMaxWrong`, text: p.interaction.afterMaxWrong });
    p.solution.forEach((s, i) => {
      const sw = `${w} solution ${i}`;
      if ("explain" in s) t.push({ where: sw, text: s.explain });
      if ("what" in s) {
        t.push({ where: `${sw} what`, text: s.what }, { where: `${sw} why`, text: s.why }, { where: `${sw} tex`, text: s.tex, tex: true });
        if (s.eq) t.push({ where: `${sw} eq`, text: s.eq, tex: true });
      }
      if ("head" in s) {
        t.push({ where: `${sw} caption`, text: s.caption });
        [...s.head, ...s.rows.flat()].forEach((c, j) => t.push({ where: `${sw} cell ${j}`, text: c }));
      }
      if ("draw" in s) t.push({ where: `${sw} caption`, text: s.caption });
    });
  }
  return t;
}

/** Units the question uses (answers and yes/no follow-ups). */
export function unitsOf(q: ExchangeQuestion): string[] {
  const u: string[] = [];
  for (const p of q.parts) {
    if (p.answer.type === "number") u.push(p.answer.unit);
    if (p.answer.type === "multi") u.push(...p.answer.items.map((i) => i.unit));
    for (const b of [p.interaction?.ifYes, p.interaction?.ifNo]) if (b?.unit !== undefined) u.push(b.unit);
  }
  return u;
}

/**
 * One content file → one exchange question. `animatedParts`: how many parts (from א) have their own animation.
 * Every drawing gets its internal ids scoped with "<id>-<figIndex>-": the figure is 1, drawn answers 2, 3, ...
 * (or 1, 2, ... when the question has no figure).
 */
export function toExchange(e: Exercise, opts: { animatedParts: number; reworded: boolean; originOther?: boolean }): ExchangeQuestion {
  // Drawings are numbered in order: the question figure is 1, drawn answers in the solution follow it.
  let figN = e.figure ? 1 : 0;
  const origin = opts.originOther ? "other" : e.pool === "bagrut" ? "ministry-bagrut" : "author";
  return {
    id: e.id,
    topic: e.topic,
    subtopic: e.subtopic,
    position: e.position,
    source: { year: e.source.year, label: e.source.label, origin, reworded: opts.reworded },
    level: e.level,
    highSchoolChallenge: e.highSchoolChallenge,
    difficulty: e.difficulty as ExchangeQuestion["difficulty"],
    verification: e.verification ? { batch: e.verification.batch, date: e.verification.date } : null,
    summary: e.summary,
    concepts: e.concepts,
    authorNote: e.authorNote,
    stem: e.stem,
    figure: e.figure ? { file: `${e.id}.svg`, alt: e.figure.alt } : null,
    media3dUrl: e.media3dUrl,
    parts: e.parts.map((p, i) => ({
      label: p.label,
      intro: p.intro ?? null,
      prompt: p.question,
      skills: p.skills,
      answer:
        p.answer.type === "number"
          ? { type: "number", value: p.answer.value, unit: p.answer.unit, tolerancePct: p.answer.tolerancePct ?? null }
          : p.answer.type === "multi"
            ? { type: "multi", items: p.answer.items.map((it) => ({ label: it.label, value: it.value, unit: it.unit, tolerancePct: it.tolerancePct ?? null })) }
            : p.answer.type === "choice"
              ? { type: "choice", choices: p.answer.choices, correct: p.answer.correct }
              : { type: "open" },
      finalAnswer: p.finalAnswer,
      solution: p.solution.map((s) => ("draw" in s ? { draw: scopeSvgIds(s.draw, `${e.id}-${++figN}-`), caption: s.caption } : s)),
      rubric: p.rubric ?? null,
      interaction: p.interaction ?? null,
      hasAnimation: i < opts.animatedParts,
    })),
  };
}

/** Figure file for a question: ids scoped with "<id>-1-" (drawing number 1). */
export const exchangeFigure = (id: string, svg: string) => scopeSvgIds(svg, `${id}-1-`);
