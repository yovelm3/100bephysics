import { spec as base } from "../../animations/q/bagrut-2023-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, compact, exact, measure, tex } from "./_kit";

/**
 * 2023 q1 in 3D (batch 7), in a lab: a small body on a smooth incline at 30° on a bench (g·sinα = 5 m/s², the slope of
 * the question's graphs, as in the verified 2D model), K at the foot. Distances along the incline from K, positive up the
 * incline (the model's choice, which is the answer of א). The first experiment ("a" in the model): from A at 1 m/s up,
 * stops at the top and slides back to K at 0.5 s (א, ב, ג, ה). The second ("b"): from B at 0.5 m/s down, to K at
 * 0.62 s (ד). Every place is the model's (`base.formula()`): the body's middle sits over the model's point, half its
 * height off the incline.
 * Rule 2 (documented enlargement): the body is drawn 16 cm long (the question says only "a small body"), so it reads on a
 * phone in the picture of the whole 1.4 m incline.
 * א asks where the positive direction is, so א draws no positive-direction arrow; ב to ה draw one, up the incline (the
 * answer of א, only in the parts after it). ה is about friction, outside the model: a still picture of the start,
 * with the question's four option graphs in the panel.
 * Arrows: the velocity is the graphs' data (known in every part), so it is in proportion and grows and shrinks with the
 * motion. Text never moves: the arrow carries no label (the legend names it), K, A and B are pins, badges stand still.
 */
const k = 1, th = Math.PI / 6, c = Math.cos(th), sn = Math.sin(th);
const u: V3 = [c, sn, 0], n: V3 = [-sn, c, 0];
export const BENCH = 0.8;
const L = 1.4, FOOT: V3 = [0, BENCH, 0], TOP = add(FOOT, mul(u, L));
const W = 0.16, H = 0.08;
const sA = 0.125, T2 = 0.62, sB = 0.5 * T2 + 0.5 * 5 * T2 * T2;
/** The body's middle over the model's point (x, y) on the incline (the model's x, y from K). */
export const bodyAt = (x: number, y: number): V3 => add(add(FOOT, [x, y, 0]), mul(n, H / 2));
const onSlope = (s: number): V3 => add(FOOT, mul(u, s));
const RUN = ["a", "a", "a", "b", "a"];

const G = (title: string, segs: [number, number][][]): Graph3 => ({
  title, x: { label: "t", max: 0.42 }, y: { label: "v", min: -3.1, max: 1.2, ticks: [0] },
  lines: segs.map((pts) => ({ pts, tone: "data" as const })),
});
const GRAPH: Graph3 = {
  title: "תרשים 2 בשאלה: המהירות בשני הניסויים",
  x: { label: "t\\,(\\text{s})", max: 0.55, ticks: [0.1, 0.2, 0.3, 0.4, 0.5] },
  y: { label: "v\\,(\\text{m/s})", min: -3.2, max: 1.6, ticks: [-3, -1.5, -0.5, 0, 1] },
  lines: [{ pts: [[0, 1], [0.5, -1.5]], tone: "data", name: "א" }, { pts: [[0, -0.5], [0.5, -3]], tone: "vel", name: "ב" }],
};
const OPTIONS: Graph3[] = [
  G("תרשים א", [[[0, 1], [0.2, 0], [0.4, -0.5]], [[0, -0.5], [0.4, -2.5]]]),
  G("תרשים ב", [[[0, 1], [0.125, 0], [0.4, -0.5]], [[0, -0.5], [0.4, -1.25]]]),
  G("תרשים ג", [[[0, 1], [0.3, 0], [0.4, -1]], [[0, -0.5], [0.3, -3]]]),
  G("תרשים ד", [[[0, 1], [0.125, 0], [0.4, -0.5]], [[0, -0.5], [0.3, -3]]]),
];
const given: Row3[] = [
  { heb: "מישור משופע חלק. K היא התחתית שלו." },
  { heb: "הניסוי הראשון: מ-A, מהירות", tex: "v_1", then: "במעלה המישור." },
  { heb: "הניסוי השני: מ-B, מהירות", tex: "v_2", then: "במורד המישור." },
  { tex: "t = 0", then: "הוא רגע תחילת התנועה בכל ניסוי." },
];
const givenB: Row3[] = [...given, { heb: "בניסוי הראשון הגוף הגיע ל-K ברגע", tex: "t = 0.5\\,\\text{s}" }];
const givenD: Row3[] = [...givenB, { heb: "בניסוי השני הגוף הגיע ל-K ברגע", tex: "t = 0.62\\,\\text{s}" }];
const givenE: Row3[] = [...given, { heb: "חוזרים על שני הניסויים, הפעם עם חיכוך בין הגוף למישור." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מעליו)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG, extra: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend, graph: GRAPH, ...extra });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 3 m/s → 0.6 m: in proportion
  scale: { vel: 0.2 },
  // the bench only carries the incline: it stays out of the fixed picture, so the incline and the body fill it
  unframed: ["bench"],
  framed: ["slope", "roughSlope"],
  views: {
    flat: { target: [0.7, 1.2, 0], dir: [0, 0, 1], span: [2, 1.4] },
    persp: { target: [0.7, 1.2, 0], dir: [0.12, 0.08, 1], span: [2, 1.4] },
  },
  allowNumbers: ["0.1", "0.2", "0.3", "0.4", "0.5", "-3", "-1.5", "-0.5", "1", "0.125", "-2.5", "-1.25", "-1"],
  growing: ["v"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0.7, 0], size: [5, 4], rough: false },
    { kind: "box", id: "bench", at: [0.7, BENCH / 2, 0], size: [1.9, BENCH, 0.7], tone: "soft", look: "wood" },
    { kind: "pin", id: "K", at: add(FOOT, [0, 0, 0.14]), h: 0.08, tone: "data", label: tex("K", "data") },
  ],
  frame: (m, t, part) => {
    const s = m.state(t)[`${RUN[part]}.b`], C = bodyAt(s.x, s.y), v = Math.hypot(s.vx, s.vy);
    const items: Item[] = compact([
      // polished in the two experiments, rough in the part that adds friction
      { kind: "track", id: part === 4 ? "roughSlope" : "slope", pts: [FOOT, TOP], width: 0.24, smooth: part !== 4, floorY: BENCH },
      { kind: "box", id: "body", at: C, size: [W, H, 0.07], rotZ: th, tone: "body", look: "crate" },
      { kind: "pin", id: "A", at: add(onSlope(sA), [0, 0, 0.14]), h: 0.08, tone: "data", label: tex("A", "data") },
      part === 3 && { kind: "pin", id: "B", at: add(onSlope(sB), [0, 0, 0.14]), h: 0.08, tone: "data", label: tex("B", "data") },
      v > 1e-6 && exact(scene, "v", add(C, mul(n, H / 2 + 0.06)), [s.vx, s.vy, 0], "vel", "vel"),
      // the positive direction, up the incline: the answer of א, so only from ב on (one "+" in the scene)
      part > 0 && { kind: "arrow", id: "plus", from: add(onSlope(1.05), mul(n, 0.22)), vec: mul(u, 0.22), tone: "data", label: tex("+", "data") },
    ]);
    const BADGE: V3 = [0.15, 1.85, 0];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "הכיוון החיובי: במעלה או במורד?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1 && t >= m.events["a.top"] - 1e-9) items.push(...measure("dTop", add(onSlope(0.225), mul(n, -0.05)), add(FOOT, mul(n, -0.05)), "\\Delta s = ?", [24, 14]));
    if (part === 2) items.push(...measure("AK", add(onSlope(sA), mul(n, -0.05)), add(FOOT, mul(n, -0.05)), "AK = ?", [24, 14]));
    if (part === 3) items.push(...measure("AB", add(onSlope(sB), mul(n, -0.05)), add(onSlope(sA), mul(n, -0.05)), "AB = ?", [26, 14]));
    if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "עם חיכוך: איזה תרשים?", tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      caption: "שימו לב מה הגוף עושה בתחילת הניסוי הראשון, ומה הסימן של המהירות בגרף א באותו זמן. מה זה אומר על הכיוון החיובי?",
      panel: panel(given, [{ heb: "האם הכיוון החיובי נקבע במעלה המישור או במורדו?" }]),
    },
    {
      caption: "עצרו שנייה לפני שאתם מחשבים: איזה חלק בגרף מהירות-זמן שווה לדרך שהגוף עבר מהשיא ועד K?",
      panel: panel(givenB, [{ heb: "המרחק בין הנקודה הגבוהה ביותר לבין K:", tex: "\\Delta s = ?" }]),
    },
    {
      caption: "מ-A הגוף עלה עד השיא, ומשם ירד עד K. את הירידה כבר מצאתם; כמה מזה הייתה העלייה?",
      panel: panel(givenB, [{ heb: "המרחק מ-A עד K:", tex: "AK = ?" }]),
    },
    {
      caption: "בניסוי השני הגוף יוצא מ-B ומגיע ל-K. מצאו את המרחק BK מהגרף ב, והשתמשו במה שכבר מצאתם בסעיף הקודם.",
      panel: panel(givenD, [{ heb: "המרחק בין נקודות ההתחלה של שני הניסויים:", tex: "AB = ?" }]),
    },
    {
      stress: "חיכוך",
      still: 0,
      caption: "עם חיכוך: בעלייה החיכוך והכובד מושכים לאותו כיוון, ובירידה הם מושכים זה נגד זה. מה זה עושה לשיפוע של כל קו?",
      note: "בניסויים האלה יש חיכוך, והוא לא חלק מההנפשה. התרשימים א עד ד מהשאלה מופיעים בלוח שבצד.",
      panel: panel(givenE, [{ heb: "איזה מהתרשימים א עד ד מתאר נכון את המהירות בשני הניסויים עם החיכוך?" }], [], { graphs: OPTIONS, graph: undefined }),
    },
  ],
};
