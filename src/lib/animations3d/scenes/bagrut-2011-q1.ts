import { spec as base } from "../../animations/q/bagrut-2011-q1";
import { add, mul } from "../math";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, heb, asked, compact, measure, tex, moving } from "./_kit";

/**
 * 2011 q1 in 3D: a cart runs down an incline in the lab, pulling a paper tape through a ticker timer that marks a dot
 * every 0.02 s. The cart's distance from M is the verified model's (`base.formula()`: 0.2 m/s at M and 5 m/s² along the
 * incline, so the dots are 0.5, 0.7, 0.9 … cm apart, A at 4.5 cm and N at 7.7 cm).
 * The timer stays in place and the tape moves with the cart: a dot is printed under the timer, then travels with the
 * tape, so at any moment the dot printed at time tₖ is x(t) − x(tₖ) below the timer along the incline. That is why the
 * first dot, M, is the one nearest the cart, and the spaces between the dots are exactly the question's.
 * Real sizes (a 20 cm lab cart); the incline's angle is not given, so it is drawn gently (12°) and nothing depends on it.
 * Text on the arrows and the badges never moves (owner, 2026-12-16): the arrows are named in the legend; only the names of
 * the dots go with the tape they are printed on.
 * Arrows: the speed (ג) and the acceleration (ד) are asked: exact direction, fixed length, orange in their part.
 */
const k = 40;
export const THETA = (12 * Math.PI) / 180;
/** Down the incline (to the left), and the surface's outward normal. */
export const U: V3 = [-Math.cos(THETA), -Math.sin(THETA), 0];
const N: V3 = [-Math.sin(THETA), Math.cos(THETA), 0];
/** The timer's place on the surface (meters), and the gap from the timer to the cart's back at M. */
const O: V3 = [0.32, 0.22, 0];
export const GAP = 0.05, CART = 0.2;
/** A point on the incline's surface, `s` meters below the timer, `h` above the surface (meters → world). */
export const onSlope = (s: number, h = 0, z = 0): V3 => mul(add(add(O, mul(U, s)), [N[0] * h, N[1] * h, z]), k);
/** Where the dot printed at time tk is at time t (meters below the timer along the incline). */
export const dotAt = (x: (t: number) => number, tk: number, t: number) => x(t) - x(tk);
const DOT = 0.02;
/** The tape: how far it reaches above the timer, and the height of its middle above the plank (meters). */
const TAIL = 0.07, TAPE_H = 0.012;
const NAMES: Record<number, string> = { 0: "M", 5: "A", 7: "N" };

const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [0.1 * k, 0], size: [2.4 * k, 1.4 * k], rough: false },
  // the incline: a plank on a block, the timer clamped at its top
  { kind: "box", id: "plank", at: add(onSlope(0.13, -0.01), [0, 0, 0]), size: [0.8 * k, 0.02 * k, 0.12 * k], rotZ: THETA, tone: "soft", look: "steel" },
  { kind: "box", id: "block", at: [0.46 * k, 0.125 * k, 0], size: [0.12 * k, 0.25 * k, 0.12 * k], tone: "soft", look: "crate" },
  { kind: "box", id: "block2", at: [-0.15 * k, 0.05 * k, 0], size: [0.1 * k, 0.1 * k, 0.12 * k], tone: "soft", look: "crate" },
  // the timer: its stylus is at its lower edge (s = 0), so a dot shows as soon as it is printed
  { kind: "box", id: "timer", at: onSlope(-0.016, 0.028), size: [0.032 * k, 0.05 * k, 0.06 * k], rotZ: THETA, tone: "soft", look: "road" },
];

const given: Row3[] = [
  { heb: "רשם הזמן מסמן נקודה על הסרט כל", tex: "0.02\\,\\text{s}" },
  { heb: "העגלה משוחררת ממנוחה על מישור משופע." },
  { heb: "המקומות של הנקודות (מ-M עד N) בתרשים שבשאלה." },
];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של העגלה" }, VA: Legend3 = { ...V, tone: "ask" };
const A: Legend3 = { tone: "ask", tex: "\\vec a", heb: "התאוצה (האורך לא מראה את הגודל)" };
const panel = (a: Row3[], legend: Legend3[] = [V]): Panel3 => ({ given, asked: a, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: U },
  // one picture for every part: the whole run, up to the dot after N
  fitWindow: () => [0, 0.16],
  // the picture holds the cart, the tape and the timer; the plank and its blocks may run out of it
  unframed: ["plank", "block", "block2"],
  views: {
    flat: { target: onSlope(0.15, 0.05), dir: [0, 0, 1], span: [0.8 * k, 0.4 * k] },
    persp: { target: onSlope(0.15, 0.05), dir: [0.1, 0.08, 1], span: [0.8 * k, 0.4 * k] },
  },
  allowNumbers: [],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const x = (tt: number) => m.state(tt).b.x;
    const xs = x(t), back = GAP + xs;
    const items = compact([
      { kind: "vehicle", id: "cart", at: onSlope(back + CART / 2), len: CART * k, look: "cart", tone: "paint", facing: -1, tilt: THETA },
      // the tape: from the cart's back, under the timer, up to its roll
      // drawn as an upright strip seen from the front (a flat tape lying on the plank would be edge-on to the camera)
      { kind: "box", id: "tape", at: onSlope((back - TAIL) / 2, TAPE_H), size: [(back + TAIL) * k, 0.014 * k, 0.004 * k], rotZ: THETA, tone: "soft", look: "paper" },
      // the asked speed (ג) and acceleration (ד): along the incline, fixed length
      part === 0 ? asked("v", onSlope(back + CART / 2, 0.11), U, 0.12 * k, undefined, "vel") : moving(scene, m, part, ["b"], "v", onSlope(back + CART / 2, 0.11), mul(U, Math.hypot(m.state(t).b.vx, m.state(t).b.vy)), 0.12 * k, { tone: part === 2 ? "ask" : "vel" }),
      part === 3 && asked("a", onSlope(back + CART / 2, 0.17), U, 0.09 * k),
    ]);
    // the dots printed so far, each where the tape has carried it
    for (let i = 0; ; i++) {
      const tk = i * DOT;
      if (tk > t + 1e-9 || i > 8 || (i === 8 && part !== 4)) break;
      const at = onSlope(dotAt(x, tk, t), TAPE_H, 0.0025);
      items.push({ kind: "box", id: `dot${i}`, at, size: [0.004 * k, 0.004 * k, 0.002 * k], rotZ: THETA, tone: "text", look: "road" });
      const nm = i === 8 ? "P" : NAMES[i];
      if (nm) items.push({ kind: "label", id: `dot${i}L`, at, label: tex(nm, "text"), offsetPx: [0, -16] });
    }
    const pt = (tk: number, h: number) => onSlope(dotAt(x, tk, t), h);
    if (part === 0 && t >= 0.06 - 1e-9) items.push({ kind: "label", id: "askKind", at: onSlope(0.05, 0.06), label: heb("קצובה או מואצת?", "ask"), offsetPx: [0, -16] });
    if (part === 1 && t >= 0.14 - 1e-9) items.push(...measure("mMN", pt(0, 0.04), pt(0.14, 0.04), "\\bar v = ?", [0, -16]));
    if (part === 2 && t >= 0.1 - 1e-9) items.push(ask("askVA", onSlope(0.12, 0.24), "v_A = ?", [0, 0]));
    if (part === 3) items.push(ask("askA", onSlope(0.12, 0.24), "a = ?", [0, 0]));
    if (part === 4 && t >= 0.16 - 1e-9) items.push(...measure("mNP", pt(0.14, 0.075), pt(0.16, 0.075), "d = ?", [0, -16]));
    return items;
  },
  parts: [
    {
      // a little longer than the 2D window: N, printed at 0.14 s, has moved out from under the timer
      to: () => 0.16,
      caption: "רשם הזמן מדפיס נקודה בכל פרק זמן קבוע, והסרט נמשך עם העגלה. אם העגלה נוסעת במהירות קבועה, הרווחים בין הנקודות שווים. מה רואים כאן?",
      panel: panel([{ heb: "האם התנועה קצובה או מואצת? ולמה?" }]),
    },
    {
      to: () => 0.16,
      caption: "מהנקודה M עד הנקודה N עברה העגלה מרחק מסוים, וכל רווח בין שתי נקודות הוא אותו פרק זמן. ספרו את הרווחים, ותדעו כמה זמן זה לקח.",
      panel: panel([{ heb: "המהירות הממוצעת בקטע", tex: "MN", then: ":" }, { tex: "\\bar v = ?" }]),
    },
    {
      caption: "מהירות רגעית ב-A אי אפשר למדוד ישירות מנקודה אחת. אבל הנקודה שלפני A והנקודה שאחריה קרובות מאוד אליה, והקטע ביניהן עוזר.",
      panel: panel([{ heb: "המהירות הרגעית בנקודה A:", tex: "v_A = ?" }], [VA]),
    },
    {
      to: () => 0.16,
      caption: "בכל פרק זמן הרווח בין הנקודות גדל באותה כמות. זה סימן לתאוצה קבועה. כמה היא?",
      panel: panel([{ heb: "תאוצת העגלה, בהנחה שהיא קבועה:", tex: "a = ?" }], [V, A]),
    },
    {
      caption: "הסרט שבתרשים נגמר ב-N, אבל העגלה ממשיכה, ורשם הזמן מדפיס עוד נקודה, P. כמה רחוקה תהיה P מ-N? חפשו את החוקיות ברווחים.",
      panel: panel([{ heb: "המרחק בין N לנקודה הבאה, P:", tex: "d = ?" }]),
    },
  ],
};
