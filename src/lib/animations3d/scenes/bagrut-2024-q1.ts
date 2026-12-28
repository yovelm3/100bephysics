import { spec as base } from "../../animations/q/bagrut-2024-q1";
import type { Graph3, Item, Legend3, Panel3, Pick3, Row3, Scene3D, V3 } from "../types";
import { vehicleBox } from "../types";
import { ask, asked, compact, exact, forestRoad, heb, roadIds, sceneryIds, tex } from "./_kit";

/**
 * 2024 q1 in 3D (batch 5): two cars leave x = 0 at t = 0 on a straight country road, to the right. Car א' (yellow) starts
 * at 12 m/s and slows evenly (−0.4 m/s²) until it stops at the bus stop; car ב' (green) starts from rest, speeds up
 * (0.8 m/s²) until t = 10 s, then brakes evenly and stops at the same bus stop. Every place is the verified model's
 * (`base.formula()`): at t = 10 s א' is at 100 m and ב' at 40 m, both at 8 m/s; א' stops at the stop (180 m) at
 * t = 30 s, ב' at t = 45 s.
 * Rule 2 (documented enlargement): on a 200 m road the cars are drawn 20 m long (about 4.5 times life size) so they show
 * on a phone; the point that moves is the middle of each car, exactly the model's x, in two lanes side by side.
 * Arrows: the velocities are data (the question's graph, and from there the model), in proportion, growing or shrinking
 * with the car (`growing`); no speed is asked. The accelerations are asked in א: exact direction, fixed length, only in
 * א. Text never moves: the arrows carry no labels (the legend names them), the names are painted on the cars, and every
 * badge stands at a fixed place.
 * ה asks which trace picture the paint drops make: the drops are the answer, so the picture never keeps a trace. Each
 * drop shows under the car only for a moment, and the four pictures of the question sit in the side panel.
 */
const k = 1 / 12, CAR = 20, ZA = -8, ZB = 8, XS = 180, DROP = 3, DROP_SHOW = 0.35;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
export const carA = (x: number): V3 => P(x, 0, ZA);
export const carB = (x: number): V3 => P(x, 0, ZB);

const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [95 * k, -30 * k], size: [520 * k, 340 * k], rough: true },
  ...forestRoad("road", -20 * k, 215 * k, -18 * k, 18 * k, 1.2 * k),
  { kind: "pin", id: "x0", at: P(0, 0, 18), h: 7 * k, tone: "data", label: tex("x = 0", "data") },
];
/** The bus stop: a shelter on the far side of the road, at the place where both cars stop (from ג1 on). */
const STOP: Item[] = [
  { kind: "box", id: "stopPole", at: P(XS, 4, -21), size: [0.5 * k, 8 * k, 0.5 * k], tone: "soft", look: "steel" },
  { kind: "box", id: "stopSign", at: P(XS, 8.6, -21), size: [3.2 * k, 2 * k, 0.4 * k], tone: "data", look: "road" },
  { kind: "box", id: "stopRoof", at: P(XS + 5, 5.2, -24), size: [8 * k, 0.4 * k, 4 * k], tone: "soft", look: "steel" },
  { kind: "box", id: "stopBack", at: P(XS + 5, 2.6, -25.8), size: [8 * k, 5 * k, 0.3 * k], tone: "soft", look: "steel" },
  { kind: "pin", id: "stop", at: P(XS, 0, 18), h: 7 * k, tone: "data", label: { heb: "תחנה", tone: "data" } },
];

/** The question's graph: the speeds of the two cars from 0 to 10 s (data). */
const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 11, ticks: [2, 4, 6, 8, 10] },
  y: { label: "v\\,(\\text{m/s})", min: 0, max: 13, ticks: [4, 8, 12] },
  lines: [
    { pts: [[0, 12], [10, 8]], tone: "paint", name: "א'" },
    { pts: [[0, 0], [10, 8]], tone: "paint2", name: "ב'" },
  ],
  title: "הגרף בשאלה:",
};
/** The four trace pictures of ה, from the question's figure (its dots, mapped from x = 0 to the bus stop onto 5..95). */
const SVG_X0 = 44, SVG_X1 = 466;
const toBox = (x: number) => 5 + ((x - SVG_X0) / (SVG_X1 - SVG_X0)) * 90;
const ROWS: number[][] = [
  [52.4, 94.6, 145.3, 187.5, 221.2, 242.3, 255, 267.7, 288.8, 322.5, 364.7, 415.4, 457.6],
  [44, 82.4, 120.7, 159.1, 197.5, 235.8, 274.2, 312.5, 350.9, 389.3, 427.6, 466],
  [44, 149.5, 255, 360.5, 466],
  [44, 50.3, 65.1, 86.2, 128.4, 183.3, 242.3, 297.2, 343.6, 381.6, 411.1, 432.2, 449.1, 459.7, 466],
];
const PICKS: Pick3[] = ROWS.map((xs, i) => ({ title: `איור ${i + 1}`, wide: true, guides: [[5, 10, 95, 10]], dots: xs.map((x) => ({ at: [toBox(x), 10] as [number, number] })) }));

const given: Row3[] = [
  { heb: "שתי המכוניות יוצאות ברגע", tex: "t = 0", then: "מהנקודה x = 0. הכיוון ימינה חיובי." },
];
const givenC: Row3[] = [...given, { heb: "אחרי", tex: "t = 10\\,\\text{s}", then: "א' ממשיכה באותה תאוצה עד שהיא נעצרת בתחנה." }];
const givenD: Row3[] = [...givenC, { heb: "מהרגע", tex: "t = 10\\,\\text{s}", then: "ב' מאטה בתאוצה קבועה ונעצרת באותה תחנה." }];
const givenE: Row3[] = [...givenD, { heb: "מתקן מתחת ל-ב' משחרר טיפת צבע על הכביש בהפרשי זמן קבועים." }];
const LEG: Legend3[] = [
  { tone: "vel", tex: "\\vec v", heb: "המהירות של כל מכונית, מעליה" },
];
const LEG_A: Legend3[] = [...LEG, { tone: "ask", tex: "\\vec a", heb: "התאוצה של כל מכונית (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, graph: GRAPH, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 12 m/s → 1.8 units (21.6 m): arrows in proportion
  scale: { vel: 0.15 },
  axis: { dir: [1, 0, 0] },
  growing: ["vA", "vB"],
  unframed: [...roadIds(SETTING, "road"), ...sceneryIds(SETTING)],
  views: {
    flat: { target: P(95, 12), dir: [0, 0, 1], span: [230 * k, 50 * k] },
    persp: { target: P(95, 12), dir: [0.12, 0.08, 1], span: [230 * k, 50 * k] },
  },
  // the question's graph prints 2, 4, 6, 8, 10 on its time axis and 4, 8, 12 on its speed axis
  allowNumbers: ["2", "4", "6", "8", "10", "12"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), a = s.a, b = s.b, top = vehicleBox("sportscar", CAR)[1];
    const items: Item[] = compact([
      ...(part >= 3 ? STOP : []),
      { kind: "vehicle", id: "carA", at: carA(a.x), len: CAR * k, look: "sportscar", tone: "paint", facing: 1, label: { heb: "א'", tone: "text", onBody: "only" } },
      { kind: "vehicle", id: "carB", at: carB(b.x), len: CAR * k, look: "sportscar", tone: "paint2", facing: 1, label: { heb: "ב'", tone: "text", onBody: "only" } },
      a.vx > 1e-6 && exact(scene, "vA", P(a.x, top + 3, ZA), [a.vx, 0, 0], "vel", "vel"),
      b.vx > 1e-6 && exact(scene, "vB", P(b.x, top + 3, ZB), [b.vx, 0, 0], "vel", "vel"),
      part === 0 && asked("aA", P(a.x, top + 9, ZA), [-1, 0, 0], 1.1),
      part === 0 && asked("aB", P(b.x, top + 9, ZB), [1, 0, 0], 1.1),
    ]);
    // ה: each drop shows under the car only for a moment after it falls (never a trace: the trace is the answer)
    if (part === 6) {
      const n = Math.floor(t / DROP + 1e-9), tn = n * DROP;
      if (t - tn <= DROP_SHOW && tn <= m.events.stopB + 1e-9) items.push({ kind: "sphere", id: "drop", at: P(m.state(tn).b.x, 0.4, ZB), r: 0.7 * k, tone: "text" });
    }
    // the badges stand still: math in KaTeX, Hebrew words in their own label (never in one string)
    const Q: [string, V3, boolean][] = [
      ["a = ?", P(50, 30), false],
      ["באותו כיוון?", P(50, 30), true],
      ["מי רחוקה יותר?", P(50, 30), true],
      ["x = ?", P(XS, 30), false],
      ["t = ?", P(XS, 30), false],
      ["\\Delta t = ?", P(XS, 30), false],
      ["איזה איור?", P(95, 30), true],
    ];
    const [q, at, hebrew] = Q[part];
    const show = part === 1 || part === 2 ? t >= 10 - 1e-9 : part === 4 ? t >= m.events.stopA - 1e-9 : part === 5 ? t >= m.events.stopB - 1e-9 : true;
    if (show) items.push(hebrew ? { kind: "label", id: "ask", at, label: heb(q, "ask"), offsetPx: [0, -12] } : ask("ask", at, q, [0, -12]));
    return items;
  },
  parts: [
    {
      caption: "בגרף רואים כמה מהירות כל מכונית מוסיפה או מאבדת בכל שנייה. א' מאבדת, ב' מוסיפה. לאיזה כיוון מצביעה התאוצה של כל אחת?",
      panel: panel(given, [{ heb: "התאוצה של כל מכונית (גודל וכיוון), מ-0 עד 10 שניות:", tex: "a = ?" }], LEG_A),
    },
    {
      caption: "ברגע עשר שניות שני חצי המהירות באותו אורך. האם הם מצביעים לאותו צד? בגרף, מה אומר הסימן של המהירות?",
      panel: panel(given, [{ heb: "ברגע", tex: "t = 10\\,\\text{s}", then: ": באותו כיוון או בכיוונים מנוגדים?" }]),
    },
    {
      caption: "שתיהן יצאו מאותה נקודה. המרחק שכל אחת עברה הוא השטח מתחת לקו שלה בגרף. מי צברה יותר שטח עד עשר שניות?",
      panel: panel(given, [{ heb: "ברגע", tex: "t = 10\\,\\text{s}", then: ": המרחק של א' מ-x = 0 גדול, קטן או שווה לזה של ב'?" }]),
    },
    {
      caption: "א' ממשיכה להאט באותו קצב עד שהמהירות שלה נגמרת, ואז היא עומדת בתחנה. כמה דרך היא עוברת מההתחלה ועד שהיא נעצרת?",
      panel: panel(givenC, [{ heb: "המרחק של התחנה מהנקודה x = 0:", tex: "x = ?" }]),
    },
    {
      caption: "כמה זמן לוקח ל-א' לאבד את כל המהירות שהייתה לה בהתחלה, אם בכל שנייה היא מאבדת את אותו חלק קטן?",
      panel: panel(givenC, [{ heb: "הזמן מהרגע", tex: "t = 0", then: "ועד ש-א' מגיעה לתחנה:" }, { tex: "t = ?" }]),
    },
    {
      caption: "מעשר שניות ב' מאטה, ועדיין יש לה דרך ארוכה עד התחנה. א' כבר עומדת שם. כמה זמן ב' נוסעת עד שהיא נעצרת לידה?",
      panel: panel(givenD, [{ heb: "הזמן מהרגע ש-א' נעצרה ועד ש-ב' נעצרת:", tex: "\\Delta t = ?" }]),
    },
    {
      caption: "בכל טיפה עובר אותו זמן. כשהמכונית מהירה היא מתרחקת הרבה עד הטיפה הבאה, וכשהיא איטית מעט. דמיינו את השורה שנשארת על הכביש.",
      panel: { ...panel(givenE, [{ heb: "איזה מהאיורים 1 עד 4 מתאר את עקבות הטיפות של ב', מההתחלה ועד התחנה?" }]), picks: PICKS },
    },
  ],
};
