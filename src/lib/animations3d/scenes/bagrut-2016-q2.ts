import { spec as base } from "../../animations/q/bagrut-2016-q2";
import type { Graph3, Item, Panel3, Row3, Scene3D, Table3, V3 } from "../types";
import { ask, compact, exact, tex } from "./_kit";

/**
 * 2016 q2 in 3D (batch 4): the students' Atwood machines in a lab, three side by side, as in 2D: a pulley under a steel
 * beam at the ceiling, a string over it, basket A (the heavier) on the left and basket B on the right. Six verified
 * stories (`base.formula()`, as in 2D): experiment 1 releases A from h = 0.5, 1 and 1.5 m with the same baskets (א–ג);
 * experiment 2 keeps the total mass and moves weights from B to A, three mass differences (ד–ו). The model's y is each
 * basket's bottom (A hits the floor at y = 0); each machine stops when its A lands, as in 2D.
 * Documented enlargement (rule 2): the baskets are 18 cm cubes, the same size for A and B (the picture never gives the
 * masses), so the painted names read on a phone in the picture of the three 2.4 m stands.
 * Arrows: no speed is asked, the velocities are in exact proportion; ד asks to draw the forces on each basket, so no
 * arrow there; the acceleration is asked (ב, ה), never drawn. Text never moves: names painted on the baskets, the
 * heights under the machines and the badges stand still.
 */
const k = 1, S = 0.18, RP = 0.12, PY = 2.3, GAP = 1.1;
const OX = [-GAP, 0, GAP];
/** The baskets' middles: A on the left of machine i, B on the right; y is the model's bottom. */
export const basketA = (i: number, y: number): V3 => [OX[i] - RP, y + S / 2, 0];
export const basketB = (i: number, y: number): V3 => [OX[i] + RP, y + S / 2, 0];
const KEYS = [["h1", "h2", "h3"], ["d2", "d4", "d6"]];

const TABLE: Table3 = {
  rows: [
    { head: "h\\,(\\text{m})", cells: ["0.5", "1", "1.5"] },
    { head: "t\\,(\\text{s})", cells: ["1.01", "1.40", "1.72"] },
    { head: "a\\,(\\text{m/s}^2)", cells: ["0.98", "1.02", "1.01"] },
  ],
};
/** The end of experiment 2's window (its slowest machine lands), from the verified model. */
const D_END = (() => { const m = base.formula(); return base.parts[4].to(m); })();
const total = 1.017441860465116;
const GRAPH: Graph3 = {
  title: "גרף ניסוי 2: התאוצה לפי הפרש המסות, וקו המגמה",
  // the marker stands at one machine's mass difference at a time, a third of the part each (owner, 2026-12-28)
  x: { label: "m_A-m_B\\,(\\text{kg})", max: 0.07, ticks: [0.02, 0.04, 0.06], at: (t) => [0.02, 0.04, 0.06][Math.min(2, Math.max(0, Math.floor((3 * t) / D_END)))] },
  y: { label: "a\\,(\\text{m/s}^2)", min: 0, max: 0.75, ticks: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7] },
  lines: [{ pts: [[0, 0], [0.066, (0.066 / total) * 10]], tone: "data" }],
};
const given: Row3[] = [
  { heb: "מכונת אטווד: גלגלת בתקרה, חוט, ובקצותיו סלים A ו-B עם משקולות. A הכבד יותר." },
  { heb: "A בגובה h מעל הרצפה. משחררים ממנוחה ומודדים את הזמן t עד ש-A פוגע ברצפה." },
  { heb: "מסת החוט והגלגלת והחיכוך זניחים." },
];
const given1: Row3[] = [...given, { heb: "ניסוי 1: משחררים מגבהים שונים, בלי לשנות את המסות. התוצאות:" }, { table: TABLE }];
const given2: Row3[] = [...given, { heb: "ניסוי 2: המסה הכוללת קבועה. מעבירים משקולות מ-B ל-A, ומודדים את התאוצה. הגרף:" }];
const panel = (gv: Row3[], q: Row3[], graph?: Graph3): Panel3 => ({ given: gv, asked: q, ...(graph ? { graph } : {}) });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 1.7 m/s → 0.34 m
  scale: { vel: 0.2 },
  allowNumbers: [...TABLE.rows.flatMap((r) => r.cells.map(String)), "0.02", "0.04", "0.06", "0.1", "0.2", "0.3", "0.4", "0.6", "0.7"],
  views: {
    flat: { target: [0, 1.3, 0], dir: [0, 0, 1], span: [3.4, 2.7] },
    persp: { target: [0, 1.3, 0], dir: [0.1, 0.05, 1], span: [3.4, 2.7] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [6, 4], rough: false },
    { kind: "box", id: "beam", at: [0, PY + 0.4, -0.05], size: [2 * GAP + 0.6, 0.08, 0.16], tone: "soft", look: "steel" },
    ...OX.map((x, i): Item => ({ kind: "box", id: `hanger${i}`, at: [x, PY + 0.2, 0], size: [0.03, 0.36, 0.03], tone: "soft", look: "steel" })),
  ],
  frame: (m, t, part) => {
    const keys = KEYS[part < 3 ? 0 : 1];
    const items: Item[] = [];
    keys.forEach((key, i) => {
      const s = m.state(Math.min(t, m.events[`${key}.floor`])), A = s[`${key}.A`], B = s[`${key}.B`];
      const moving = t < m.events[`${key}.floor`] - 1e-9;
      const cA = basketA(i, A.y), cB = basketB(i, B.y);
      const arc: V3[] = Array.from({ length: 17 }, (_, j) => { const a = Math.PI - (Math.PI * j) / 16; return [OX[i] + RP * Math.cos(a), PY + RP * Math.sin(a), 0]; });
      items.push(...compact([
        { kind: "pulley", id: `pulley${i}`, at: [OX[i], PY, 0], r: RP, angle: (m.state(0)[`${key}.A`].y - A.y) / RP },
        { kind: "line", id: `string${i}`, pts: [[cA[0], cA[1] + S / 2, 0], ...arc, [cB[0], cB[1] + S / 2, 0]], tone: "line", width: 3 },
        { kind: "box", id: `A${i}`, at: cA, size: [S, S, S], tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
        { kind: "box", id: `B${i}`, at: cB, size: [S, S, S], tone: "b2", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
        part !== 3 && moving && Math.abs(A.vy) > 1e-6 && exact(scene, `vA${i}`, [cA[0] - S / 2 - 0.05, cA[1], 0], [0, A.vy, 0], "vel", "vel"),
        part !== 3 && moving && Math.abs(B.vy) > 1e-6 && exact(scene, `vB${i}`, [cB[0] + S / 2 + 0.05, cB[1], 0], [0, B.vy, 0], "vel", "vel"),
        part >= 1 && part <= 2 && { kind: "label", id: `h${i}`, at: [OX[i], 0, 0.2], label: tex(`h = ${["0.5", "1", "1.5"][i]}\\,\\text{m}`, "data"), offsetPx: [0, 16] },
      ]));
    });
    // experiment 2: each machine's mass difference, the same numbers as on the graph's axis
    if (part >= 3) keys.forEach((_, i) => items.push({ kind: "label", id: `d${i}`, at: [OX[i], 0, 0.2], label: tex(`${["0.02", "0.04", "0.06"][i]}\\,\\text{kg}`, "data"), offsetPx: [0, 16] }));
    items.push(ask("ask", [-1.75, 1.95, 0], ["a = \\text{const}\\;?", "a = f(h,\\ t)\\;?", "a = \\text{const}\\;?", "\\Sigma \\vec F\\;?", "a(m_A - m_B)\\;?", "m_A + m_B = ?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "על כל סל פועלים הכובד והמתיחות בחוט. האם משהו מהם משתנה בזמן שהסלים נעים? אם הכוחות קבועים, מה עם התאוצה?",
      panel: panel(given, [{ heb: "למה, לפי חוקי ניוטון, A יורד בתאוצה קבועה? בלי להסתמך על המדידות." }]),
    },
    {
      continuous: true,
      caption: "השאלה היא איך מודדים תאוצה בלי מד-תאוצה. התלמידים מדדו רק את שתי השורות הראשונות בטבלה: את הגובה h בסרגל, ואת הזמן t בשעון עצר. את השורה השלישית, a, הם חישבו. הסל התחיל ממנוחה ועבר את הדרך h בזמן t: איזו נוסחה קושרת בין שלושת הגדלים האלה?",
      panel: panel(given1, [{ heb: "איך חישבו התלמידים את התאוצה מ-h ומ-t?" }]),
    },
    {
      continuous: true,
      caption: "שלושה גבהים, שלוש תאוצות מחושבות. אם התאוצה באמת קבועה, מה צריך לראות בעמודה האחרונה של הטבלה?",
      panel: panel(given1, [{ heb: "האם התוצאות מבססות את ההשערה שהתאוצה קבועה? נמקו." }]),
    },
    {
      continuous: true,
      caption: "כל סל לחוד: מה נוגע בו, ומה מושך אותו מרחוק? אותו חוט, ולכן אותה מתיחות בשני הצדדים.",
      panel: panel(given2, [{ heb: "תרשים הכוחות על כל אחד מהסלים, ושם ליד כל כוח" }], GRAPH),
    },
    {
      continuous: true,
      caption: "כתבו את החוק השני לכל סל, כל אחד בכיוון שבו הוא נע. חברו את שתי המשוואות: המתיחות מצטמצמת ונשאר הפרש המסות.",
      panel: panel(given2, [{ heb: "משוואה שמקשרת בין התאוצה להפרש המסות" }], GRAPH),
    },
    {
      continuous: true,
      caption: "במשוואה מסעיף ה, התאוצה כפונקציה של הפרש המסות היא קו ישר. מה מסתתר בשיפוע שלו? חשבו את השיפוע מנקודה על קו המגמה.",
      panel: panel(given2, [{ heb: "המסה הכוללת של הסלים:", tex: "m_A + m_B = ?" }], GRAPH),
    },
  ],
};
