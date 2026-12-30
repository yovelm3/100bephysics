import { spec as base } from "../../animations/q/bagrut-2012-q5";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb } from "./_kit";

/**
 * 2012 q5 in 3D (batch 10), in a lab: a coin on a turning disk, seen from above at a slant (as the question's own
 * drawing). Two verified stories (`base.formula()`): "turn" (א, ב, ד), a steady 1.5 turns a second at the largest radius
 * (6.75 cm, never shown as a number); "up" (ג), the frequency raised slowly from zero, f² in proportion to the time,
 * until the coin is about to slip: the part ends there. In "up" the angle is the integral of the frequency.
 * The disk turns with the coin on it (counterclockwise from above). Real sizes, one scale (k = 10 per metre): the disk's
 * radius is 12 cm, the coin's 1.3 cm.
 * Arrows: א asks for the forces: none. ב asks the radius: a dashed orange line from the axle to the coin. ג: the
 * friction, crimson, toward the axle, at a fixed length (its size at B is asked). ד compares two masses: no force.
 * Text never moves: badges at fixed places, no labels on the arrows.
 */
const k = 10, RD = 0.12, RC = 0.013, TH = 0.003, rate = 0.5, Y0 = 1.2;
const P = (x: number, y: number, h = 0): V3 => [x * k, Y0 + h * k, -y * k];
/** The coin's middle on the disk's top face, for a point (x, y) of the model's plane. */
export const coinAt = (x: number, y: number): V3 => P(x, y, TH);
const MODEL = base.formula(), R = Math.hypot(MODEL.state(0)["turn:b"].x, MODEL.state(0)["turn:b"].y);
/** ג: the turned angle when f² = rate·t. */
export const angleUp = (t: number) => 2 * Math.PI * (2 / 3) * Math.sqrt(rate) * Math.max(t, 0) ** 1.5;
const F2 = MODEL.state(MODEL.events["up:slip"])["up:q"].x;

const GRAPH: Graph3 = {
  title: "החיכוך על המטבע לפי ריבוע התדירות",
  x: { label: "f^2\\,(\\text{Hz}^2)", max: 5, at: (t) => MODEL.state(Math.min(Math.max(t, 0), MODEL.events["up:slip"]))["up:q"].x },
  y: { label: "F\\,(\\text{N})", min: 0, max: 1.3 },
  lines: [{ pts: [[0, 0], [F2, 1]], tone: "force", mark: true }, { pts: [[F2, 0.75], [4.3, 0.75]], tone: "force" }],
  points: [{ at: [F2, 0], name: "A", dy: 14 }, { at: [F2, 1], name: "B", dx: 4, dy: -7 }, { at: [4.3, 0], name: "D", dy: 14 }, { at: [0, 0], name: "O", dx: -9, dy: 14 }],
};
const given: Row3[] = [
  { heb: "דסקה אופקית מסתובבת בתדירות קבועה:", tex: "90", then: "סיבובים לדקה." },
  { heb: "המטבע מסתובב יחד איתה. המסה שלו:", tex: "5\\,\\text{g}" },
  { heb: "מקדם החיכוך הסטטי:", tex: "\\mu_s = 0.6" },
];
const givenC: Row3[] = [...given.slice(1), { heb: "המטבע במרחק שמצאתם בסעיף ב. מגדילים לאט את התדירות, מאפס." }, { heb: "בתחום AD המטבע כבר מחליק." }];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של המטבע, משיקה למעגל (האורך לא מראה את הגודל)" };
const FL: Legend3 = { tone: "force", tex: "\\vec f_s", heb: "החיכוך הסטטי, אל הציר (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[], graph?: Graph3): Panel3 => ({ given: gv, asked: q, legend, graph });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  plan: true,
  views: {
    flat: { target: [0, Y0, 0], dir: [0, 1, 0.002], span: [2.9, 2.9] },
    persp: { target: [0, Y0, 0], dir: [0, 1, 0.55], span: [2.9, 2.9] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [12, 12], rough: false },
    { kind: "disc", id: "motor", at: [0, Y0 - 0.12, 0], r: 0.5, h: 1.0, look: "weight" },
  ],
  frame: (m, t, part) => {
    const up = part === 2, s = m.state(t), b = s["turn:b"], ang = up ? angleUp(t) : Math.atan2(b.y, b.x);
    const x = R * Math.cos(ang), y = R * Math.sin(ang), C = coinAt(x, y), lift = 0.05;
    const items: Item[] = compact([
      { kind: "disc", id: "disk", at: [0, Y0, 0], r: RD * k, h: 0.12, look: "turntable", angle: ang },
      { kind: "disc", id: "axle", at: [0, Y0 + 0.1, 0], r: 0.06, h: 0.12, look: "weight" },
      { kind: "disc", id: "coin", at: C, r: RC * k, h: TH * k, look: "coin", angle: ang },
      { kind: "ring", id: "path", center: [0, Y0 + 0.02, 0], r: R * k, normal: "y", tone: "soft", dashed: true },
      !up && asked("v", [C[0], C[1] + lift, C[2]], [-Math.sin(ang), 0, -Math.cos(ang)], 0.6, undefined, "vel"),
      up && t > 1e-6 && asked("f", [C[0], C[1] + lift, C[2]], [-Math.cos(ang), 0, Math.sin(ang)], 0.45, undefined, "force"),
      part === 1 && { kind: "line", id: "rMax", pts: [[0, Y0 + 0.06, 0], [C[0], Y0 + 0.06, C[2]]], tone: "ask", dashed: true, width: 2 },
    ]);
    const BADGE: V3 = [0, Y0, -1.55];
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    if (part === 0) lab("אילו כוחות על המטבע?");
    if (part === 1) items.push(ask("ask", BADGE, "r_{\\max} = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "f^2_A = ?,\\ F_B = ?", [0, 0]));
    if (part === 3) lab("מטבע כבד יותר: אותו גרף?");
    return items;
  },
  parts: [
    {
      caption: "המטבע נע במעגל, ולכן חייב להיות כוח שקול אל הציר. מי נוגע במטבע, ואיזה מהכוחות האלה יכול לפעול בכיוון אופקי?",
      panel: panel(given, [{ heb: "כל הכוחות על המטבע, השם של כל כוח ומי מפעיל אותו." }], [V]),
    },
    {
      caption: "ככל שהמטבע רחוק יותר מהציר, צריך כוח גדול יותר כדי להחזיק אותו במעגל. אבל לחיכוך הסטטי יש גבול. מה קורה בדיוק בגבול?",
      panel: panel(given, [{ heb: "המרחק הגדול ביותר מהציר שבו המטבע לא מחליק:", tex: "r_{\\max} = ?" }], [V]),
    },
    {
      stress: "חיכוך",
      caption: "התדירות גדלה לאט, ואיתה גדל כוח החיכוך שמחזיק את המטבע. בנקודה B הוא מגיע לגבול שלו. באיזו תדירות זה קרה בסעיף ב?",
      panel: panel(givenC, [{ heb: "ריבוע התדירות ב-A, וכוח החיכוך ב-B." }], [FL], GRAPH),
    },
    {
      caption: "חשבו על שתי הנקודות המיוחדות בגרף, A ו-B. באיזה מהביטויים שלהן המסה מצטמצמת, ובאיזה היא נשארת?",
      panel: panel(givenC, [{ heb: "אם המסה של המטבע גדולה יותר, האם הגרף משתנה?" }], [V], { ...GRAPH, cursor: false, lines: GRAPH.lines.map((l) => ({ ...l, mark: undefined })) }),
    },
  ],
};
