import { spec as base } from "../../animations/q/bagrut-2010-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, moving, SKETCH_NOTE, tex } from "./_kit";

/**
 * 2010 q1 in 3D (batch 10), in a lab: a cart on a smooth rail, tied over a pulley to a hanging basket; six weights,
 * moved one by one from the cart to the basket. The verified runs (`base.formula()`): k = 0…5 weights in the basket, each
 * let go from rest for 0.4 s. Each part shows one measurement, named in the panel: the cart's middle is the model's c.x
 * from its start, and the basket goes down by the same distance (the model's b.y), so the string keeps its length.
 * Real sizes: a 30 cm cart, 5 cm weights, a table 95 cm high.
 * Arrows: ב1 and ב2 ask for the forces: none. ג1 and ד: the weight F_g of the basket and the tension, fixed length (the
 * graph's quantities are asked). The cart's velocity grows with the motion. Text never moves; M₀ and m₀ are painted on.
 */
const k = 1, TOP = 0.95, LC = 0.3, WS = 0.05, RP = 0.05, XS = 0.25, XP = 1.2, BW = 0.17, BH = 0.05, DROP = 0.2;
const YS = TOP + 0.09;
export const cartAt = (x: number): V3 => [XS + x, TOP, 0];
/** The basket's floor (its middle), for the model's drop. */
export const basketAt = (y: number): V3 => [XP + RP, YS - RP - DROP + y, 0];
/** Weights in the basket in each part. */
export const RUN = [1, 3, 3, 3, 3, 5, 5];

const TABLE: Row3 = { table: { rows: [
  { head: "", cells: ["1", "2", "3", "4", "5", "6"] },
  { head: "n", cells: ["0", "1", "2", "3", "4", "5"] },
  { head: "a\\,(\\text{m/s}^2)", cells: ["0.43", "1.66", "2.91", "4.16", "5.40", "6.67"] },
] } };
const given = (n: number): Row3[] => [
  { heb: "העגלה:", tex: "M_0", then: ". הסל:" }, { tex: "m_0 = 100\\,\\text{g}", then: ". כל משקולת:" }, { tex: "m_1 = 300\\,\\text{g}" },
  { heb: "אין חיכוך. בציור: מדידה", tex: String(n + 1), then: "עם" }, { tex: String(n), then: "משקולות בסל." },
];
const T_ROW: Row3[] = [{ heb: "התוצאות: מספר המדידה, משקולות בסל", tex: "n", then: ", והתאוצה:" }, TABLE];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של העגלה" };
const FG: Legend3 = { tone: "weight", tex: "\\vec F_g", heb: "הכובד על הסל עם המשקולות (האורך לא מראה את הגודל)" };
const TT: Legend3 = { tone: "contact", tex: "\\vec T", heb: "המתיחות, על העגלה ועל הסל (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [V], more: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend, ...more });
const AXES: Graph3 = { x: { label: "F_g\\,(\\text{N})", max: 18, ticks: [1, 4, 7, 10, 13, 16] }, y: { label: "a\\,(\\text{m/s}^2)", min: 0, max: 8, ticks: [] }, lines: [] };
const POINTS: Graph3["lines"] = [{ pts: [[1, 0.43], [4, 1.66], [7, 2.91], [10, 4.16], [13, 5.4], [16, 6.67]], tone: "acc", dots: true }, { pts: [[0, 0], [17, 7.07]], tone: "data" }];

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0.65, 0.75, 0], dir: [0, 0, 1], span: [1.7, 1.2] },
    persp: { target: [0.65, 0.75, 0], dir: [0.1, 0.08, 1], span: [1.7, 1.2] },
  },
  allowNumbers: ["0", "1", "2", "3", "4", "5", "6", "0.43", "1.66", "2.91", "4.16", "5.40", "6.67"],
  unframed: ["table", "leg0", "leg1"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0.65, 0], size: [5, 3], rough: false },
    { kind: "box", id: "table", at: [0.52, TOP - 0.05, 0], size: [1.24, 0.04, 0.5], tone: "soft", look: "wood" },
    ...[-0.04, 1.08].map((x, i): Item => ({ kind: "box", id: `leg${i}`, at: [x, (TOP - 0.07) / 2, 0], size: [0.05, TOP - 0.07, 0.44], tone: "soft", look: "wood" })),
    { kind: "track", id: "rail", pts: [[0.02, TOP, 0], [XP - 0.09, TOP, 0]], width: 0.18, smooth: true, floorY: TOP - 0.03 },
    { kind: "box", id: "bracket", at: [XP - 0.06, YS - 0.055, 0], size: [0.14, 0.02, 0.03], tone: "soft", look: "steel" },
  ],
  frame: (m, t, part) => {
    const n = RUN[part], s = m.state(t), c = s[`k${n}.c`], b = s[`k${n}.b`], C = cartAt(c.x), Q = basketAt(b.y), H = 0.38 * LC;
    const weight = (id: string, at: V3): Item => ({ kind: "box", id, at, size: [WS * 0.86, WS, WS * 0.86], tone: "line", look: "steel" });
    const hook: V3 = [C[0] + LC / 2, YS, 0], topB: V3 = [Q[0], Q[1] + BH + 0.09, 0];
    const items: Item[] = compact([
      { kind: "vehicle", id: "cart", at: C, len: LC, look: "cart", tone: "paint", label: { tex: "M_0", tone: "text", onBody: "only" } },
      ...Array.from({ length: 6 - n }, (_, i) => weight(`wc${i}`, [C[0] + (i - (5 - n) / 2) * WS * 0.96, TOP + H + WS / 2, 0])),
      { kind: "box", id: "basket", at: [Q[0], Q[1] + 0.005, 0], size: [BW, 0.01, 0.12], tone: "body", look: "wood" },
      ...[-1, 1].map((d): Item => ({ kind: "box", id: `wall${d}`, at: [Q[0] + d * (BW / 2 - 0.004), Q[1] + BH / 2, 0], size: [0.008, BH, 0.12], tone: "body", look: "wood" })),
      { kind: "box", id: "lip", at: [Q[0], Q[1] + 0.012, 0.058], size: [BW, 0.024, 0.006], tone: "body", look: "wood" },
      // the weights in the basket: up to three below, the others on top of them
      ...Array.from({ length: n }, (_, i) => { const row = i < 3 ? Math.min(n, 3) : n - 3, j = i < 3 ? i : i - 3; return weight(`wb${i}`, [Q[0] + (j - (row - 1) / 2) * WS * 0.96, Q[1] + 0.01 + WS / 2 + (i < 3 ? 0 : WS), 0]); }),
      { kind: "pulley", id: "pulley", at: [XP, YS - RP, 0], r: RP, angle: -c.x / RP },
      { kind: "line", id: "str1", pts: [hook, [XP, YS, 0]], tone: "text", width: 2 },
      { kind: "line", id: "str2", pts: [[XP + RP, YS - RP, 0], topB], tone: "text", width: 2 },
      ...[-1, 1].map((d): Item => ({ kind: "line", id: `sling${d}`, pts: [topB, [Q[0] + d * (BW / 2 - 0.004), Q[1] + BH, 0]], tone: "text", width: 1.5 })),
      part !== 2 && part !== 3 && moving(scene, m, part, [`k${n}.c`], "v", [C[0], TOP + H + WS + 0.05, 0], [c.vx, 0, 0], 0.28),
      (part === 4 || part === 6) && asked("Fg", [Q[0], Q[1], 0.02], [0, -1, 0], 0.2, undefined, "weight"),
      (part === 4 || part === 6) && asked("T2", [topB[0], topB[1], 0.02], [0, 1, 0], 0.1, undefined, "contact"),
      (part === 4 || part === 6) && asked("T1", [hook[0], hook[1], 0.02], [1, 0, 0], 0.1, undefined, "contact"),
    ]);
    const BADGE: V3 = [0.52, 0.66, 0];
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    if (part === 0) items.push(ask("ask", BADGE, "m,\\ F_g,\\ a\\;?", [0, 0]));
    if (part === 1) items.push(ask("ask", BADGE, "a(F_g)\\;?", [0, 0]));
    if (part === 2) lab("אילו כוחות על כל גוף?");
    if (part === 3) lab("מי מפעיל כל כוח?");
    if (part === 4) items.push(ask("ask", BADGE, "a = ?\\,(F_g)", [0, 0]));
    if (part === 5) lab("האם זה קו ישר?");
    if (part === 6) items.push(ask("ask", BADGE, "M_0 = ?", [0, 0]));
    items.push({ kind: "label", id: "nM0", at: [XP + RP, YS - RP - DROP - 0.02 + m.state(0.4)[`k${n}.b`].y - 0.24, 0], label: tex("m_0", "data"), offsetPx: [0, 10] });
    return items;
  },
  parts: [
    {
      caption: "משקולת אחת עברה מהעגלה לסל. מה המסה התלויה עכשיו, ומה הכובד עליה? חשבו כך לכל אחת משש המדידות.",
      panel: panel([...given(1), ...T_ROW], [{ heb: "טבלה: מספר המדידה,", tex: "m,\\ F_g,\\ a" }]),
    },
    {
      note: SKETCH_NOTE,
      caption: "שש נקודות מהטבלה, וקו ישר אחד שעובר קרוב לכולן. מה קורה לתאוצה כשהכובד על הסל גדל?",
      panel: panel([...given(3), ...T_ROW], [{ heb: "גרף של", tex: "a", then: "לפי" }, { tex: "F_g" }], [V], { drawOn: { ...AXES, x: { ...AXES.x, ticks: [] }, title: "מערכת הצירים שלכם" } }),
      afterGraph: { ...AXES, title: "התאוצה לפי הכובד על הסל", y: { ...AXES.y, ticks: [2, 4, 6] }, lines: POINTS },
    },
    {
      caption: "הסתכלו על כל גוף לבד: מי נוגע בו, ומי מושך אותו מרחוק? לעגלה יש כוחות גם בציר האנכי, ולסל רק בציר האנכי.",
      panel: panel(given(3), [{ heb: "כל הכוחות על העגלה (עם המשקולות שבה) ועל הסל (עם המשקולות שבו)." }], []),
    },
    {
      caption: "לכל כוח יש גוף שמפעיל אותו. החוט, המסילה, כדור הארץ: מי מהם אחראי לכל חץ בתרשים שלכם?",
      panel: panel(given(3), [{ heb: "מי מפעיל כל אחד מהכוחות?" }], []),
    },
    {
      caption: "כתבו משוואה לעגלה ומשוואה לסל, ושימו לב שהתאוצה שלהם שווה. מה קורה למתיחות כשמחברים את שתי המשוואות?",
      panel: panel(given(3), [{ heb: "הביטוי של", tex: "a", then: "לפי" }, { tex: "F_g" }], [V, FG, TT]),
    },
    {
      caption: "משקולת שעוברת מהעגלה לסל לא יוצאת מהמערכת. מה זה אומר על המסה הכוללת בכל המדידות?",
      panel: panel(given(5), [{ heb: "האם הפונקציה לינארית? הסבירו." }]),
    },
    {
      caption: "השיפוע של הקו קשור למסה של כל המערכת. מצאו אותו מהגרף, ואז הורידו את כל המסות שאתם כבר יודעים.",
      panel: panel([...given(5), ...T_ROW], [{ heb: "המסה של העגלה:", tex: "M_0 = ?" }], [V, FG, TT]),
    },
  ],
};
