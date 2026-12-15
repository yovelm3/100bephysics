import { spec as base } from "../../animations/q/bagrut-1988-q1";
import type { Model } from "../../animations/engine";
import type { Graph3, Item, Panel3, Row3, Scene3D } from "../types";
import { ask, asked, compact, exact, measure, SKETCH_NOTE, tex } from "./_kit";

/**
 * 1988 q1 in 3D: a cart on a straight lab track moves by the question's velocity graph. At t = 0 it is at A (x = 0) and
 * moves right. Every place is the verified model's (`base.formula()`, the areas under the graph): it is farthest right at
 * 7 s (22 m from A), comes back through A, and is farthest left at 16 s (5 m left of A).
 * Rule 2 (owner): the cart is drawn 3 m long so it shows on a 30 m track, also on a phone; the point that moves is its middle, the
 * model's x.
 * Arrows: the velocity is data (the graph), in proportion. The acceleration is asked in א: exact direction, fixed
 * length, orange. Elsewhere the acceleration is not drawn (its size is the answer of א).
 */
const k = 0.5;
export const CART = 3;
/** The height of the asked distances above the track (an orange line on the floor would be edge-on to the camera). */
const MEASURE_Y = 2.4;
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [8.5 * k, 0], size: [44 * k, 14 * k], rough: false },
  { kind: "track", id: "track", pts: [[-8 * k, 0, 0], [25 * k, 0, 0]], width: 1.2 * k, smooth: false },
  { kind: "box", id: "markA", at: [0, 0.01, 0.9 * k], size: [0.12 * k, 0.02, 1.2 * k], tone: "soft", look: "marking" },
  { kind: "line", id: "postA", pts: [[0, 0, 0], [0, MEASURE_Y, 0]], tone: "data", dashed: true },
  { kind: "label", id: "A", at: [0, 0, 1.6 * k], label: tex("A", "data"), offsetPx: [0, 18] },
];

/** The question's graph (data), with the numbers printed on its axes. */
export const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 19, ticks: [2, 4, 6, 8, 10, 12, 14, 16, 18] },
  y: { label: "V\\,(\\text{m/s})", min: -6.6, max: 4.8, ticks: [-6, -4, -2, 2, 4] },
  lines: [{ pts: [[0, 2], [2, 4], [5, 4], [10, -6], [17, 1]], tone: "vel" }],
  title: "הגרף בשאלה:",
};
const given: Row3[] = [
  { heb: "ברגע", tex: "t = 0", then: "הגוף בנקודה A ונע ימינה." },
  { heb: "המהירות לפי הזמן: בגרף (ימינה חיובי)." },
];
const panel = (a: Row3[]): Panel3 => ({ given, asked: a, graph: GRAPH });
const after = (m: Model, t: number, e: string) => t >= m.events[e] - 1e-9;

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  base,
  k,
  // 4 m/s → 1.2 units (2.4 m)
  scale: { vel: 0.3 },
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [8.5 * k, 1, 0], dir: [0, 0, 1], span: [34 * k, 4] },
    persp: { target: [8.5 * k, 1, 0], dir: [0.12, 0.08, 1], span: [34 * k, 4] },
  },
  fitWindow: (m) => [0, m.events.end],
  allowNumbers: ["2", "4", "6", "8", "10", "12", "14", "16", "18", "-6", "-4", "-2"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const b = m.state(t).b, x = b.x * k, top = 0.38 * CART * k;
    const items = compact([
      { kind: "vehicle", id: "cart", at: [x, 0, 0], len: CART * k, look: "cart", tone: "b2", facing: 1 },
      Math.abs(b.vx) > 1e-6 && exact(scene, "v", [x - Math.sign(b.vx) * 0.5, top + 0.4, 0], [b.vx, 0, 0], "vel", "vel", "\\vec V"),
      part === 0 && Math.abs(b.a) > 1e-6 && asked("a", [x - Math.sign(b.a) * 0.5, top + 1.1, 0], [Math.sign(b.a), 0, 0], 1.2, "\\vec a"),
    ]);
    if (part === 0) items.push(ask("askA", [x, top, 0], "a = ?", [0, 44]));
    if (part === 1 && after(m, t, "turn0")) items.push(ask("askT", [m.values["x@turn0"] * k, 0, 0], "t = ?", [0, 40]));
    if (part === 2 && after(m, t, "turn0")) items.push(...measure("d", [0, MEASURE_Y, 0], [m.values["x@turn0"] * k, MEASURE_Y, 0], "d = ?", [0, -16]));
    if (part === 3 && after(m, t, "turn1")) items.push(...measure("d", [m.values["x@turn1"] * k, MEASURE_Y, 0], [0, MEASURE_Y, 0], "d = ?\\;\\; t = ?", [0, -16]));
    return items;
  },
  parts: [
    {
      caption: "העגלה נוסעת לפי הגרף: מאיצה, שומרת על מהירות, מאטה, עוצרת וחוזרת. בכל קטע ישר של הגרף התאוצה קבועה. איך יודעים כמה היא בכל קטע?",
      panel: panel([{ heb: "גרף התאוצה בשבע-עשרה השניות הראשונות:", tex: "a(t) = ?" }]),
      note: SKETCH_NOTE,
    },
    {
      caption: "כל עוד המהירות חיובית, העגלה ממשיכה להתרחק ימינה. היא הכי רחוקה ברגע שבו היא עוצרת והופכת כיוון. איפה זה בגרף?",
      panel: panel([{ heb: "באיזה רגע הגוף הכי רחוק מימין ל-A:", tex: "t = ?" }]),
    },
    {
      caption: "הדרך ימינה היא השטח שמתחת לגרף, מההתחלה עד הרגע שבו המהירות מתאפסת.",
      panel: panel([{ heb: "המרחק הגדול ביותר מימין ל-A:", tex: "d = ?" }]),
    },
    {
      caption: "בדרך חזרה העגלה עוברת את A וממשיכה שמאלה, עד שהיא עוצרת שוב. השטח מתחת לציר הזמן הוא הדרך שמאלה.",
      panel: panel([{ heb: "המרחק הגדול ביותר משמאל ל-A, ובאיזה רגע:", tex: "d = ?\\;\\; t = ?" }]),
    },
  ],
};
