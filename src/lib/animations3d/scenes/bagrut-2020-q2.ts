import { spec as base } from "../../animations/q/bagrut-2020-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, exact, relevantOnly, tex } from "./_kit";

/**
 * 2020 q2 in 3D (batch 9), in a workshop: two rough slopes of 36.9° that meet at a pulley, m₂ (4 kg) on the left one and
 * m₁ (1 kg) on the right one, tied by a string. Two verified stories (`base.formula()`, as in 2D): "a", from rest, m₂
 * goes down and m₁ up at the question's 2 m/s² (א, ב, ג); "b", m₁ starts down its slope at 2.6 m/s and the system slows
 * down until it stops (ד). The model's point of each body is where the middle of its bottom face touches the slope.
 * Rule 2: the question gives no sizes. The crates are 70 cm high on slopes of 5 m (m₂ longer and deeper than m₁), both the
 * same height, so the string runs along each slope at the height of their middles, over the pulley's rim.
 * Arrows: א asks for the force diagrams: no force at all. ב: the weights are data (in proportion); N, T and the friction
 * have the exact direction and a fixed length. ג and ד are about the friction: it is drawn in crimson against each body's
 * motion, at a fixed length (its size is asked). The velocities grow and shrink with the bodies (exact: 2 m/s² and
 * 2.6 m/s are data), and the deceleration (ד) is never drawn. Text never moves.
 */
const k = 1, SN = 0.6, CS = 0.8, TOP = 3, LEN = 5, H = 0.7, RP = 0.3, CUT = 0.3;
const uL: V3 = [-CS, -SN, 0], uR: V3 = [CS, -SN, 0], nL: V3 = [-SN, CS, 0], nR: V3 = [SN, CS, 0];
const TH = Math.atan2(SN, CS), W1 = 0.7, W2 = 1.1, ZF = 0.45;
/** The crates' middles: half a crate off the slope, straight out from the model's point. */
export const m2At = (x: number, y: number): V3 => add([x, y, 0], mul(nL, H / 2));
export const m1At = (x: number, y: number): V3 => add([x, y, 0], mul(nR, H / 2));
/** The pulley's middle: its rim touches both stretches of the string (H/2 off the slopes). */
const PUL: V3 = [0, TOP + (H / 2 - RP) / CS, 0];
const G = 10, M1 = 1, M2 = 4;

const given: Row3[] = [
  { heb: "שני מישורים משופעים לא חלקים, באותה זווית:", tex: "\\alpha = 36.9^\\circ" },
  { heb: "המסות:", tex: "m_1 = 1\\,\\text{kg},\\ m_2 = 4\\,\\text{kg}" },
  { heb: "מקדמי החיכוך של שני הגופים שווים. מסת החוט זניחה והגלגלת אידאלית." },
];
const REST: Row3[] = [...given, { heb: "משחררים ממנוחה, והתאוצה קבועה:", tex: "a = 2\\,\\text{m/s}^2" }];
const PUSH: Row3[] = [...given, { heb: "מהירות התחלתית:", tex: "2.6\\,\\text{m/s}", then: ", וברגע זה הגוף הקטן נע במורד." }];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של כל גוף" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "הכובד על כל גוף" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח הנורמלי, ניצב למישור (האורך לא מראה את הגודל)" } as Legend3,
  T: { tone: "contact", tex: "\\vec T", heb: "המתיחות, לאורך החוט (האורך לא מראה את הגודל)" } as Legend3,
  f: { tone: "force", tex: "\\vec f_k", heb: "החיכוך הקינטי, נגד התנועה (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });

/** The way the system moves from rest, once: a curved arrow over the pulley, from the right slope to the left one. */
const arc = (deg: number): V3 => [PUL[0] + 0.62 * Math.cos((deg * Math.PI) / 180), PUL[1] + 0.62 * Math.sin((deg * Math.PI) / 180), 0.3];
const plusArc = (): Item[] => [
  { kind: "line", id: "plusArc", pts: Array.from({ length: 25 }, (_, i) => arc(40 + (100 * i) / 24)), tone: "text", width: 1.5 },
  { kind: "arrow", id: "plusArcTip", from: arc(140), vec: [-0.6428 * 0.26, -0.766 * 0.26, 0], tone: "text", label: tex("+", "text") },
];

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  fx: { room: true, beams: true },
  base,
  k,
  // 40 N → 1.2 m; 2.6 m/s → 1.3 m: in proportion
  scale: { force: 0.03, vel: 0.5 },
  growing: ["v1", "v2"],
  views: {
    flat: { target: [0, 1.7, 0], dir: [0, 0, 1], span: [9, 4.4] },
    persp: { target: [0, 1.7, 0], dir: [0.12, 0.08, 1], span: [9, 4.4] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [14, 7], rough: false },
    { kind: "track", id: "slopeL", pts: [[-CS * LEN, TOP - SN * LEN, 0], [-CS * CUT, TOP - SN * CUT, 0]], width: 1.1, smooth: false, floorY: 0 },
    { kind: "track", id: "slopeR", pts: [[CS * CUT, TOP - SN * CUT, 0], [CS * LEN, TOP - SN * LEN, 0]], width: 1.1, smooth: false, floorY: 0 },
    // the angle at each foot
    ...[-1, 1].flatMap((s): Item[] => [
      { kind: "line", id: `ang${s}`, pts: Array.from({ length: 13 }, (_, i): V3 => [s * (CS * LEN - 1.1 * Math.cos((TH * i) / 12)), 0.02 + 1.1 * Math.sin((TH * i) / 12), 0.58]), tone: "data", width: 1.5 },
      { kind: "label", id: `angL${s}`, at: [s * (CS * LEN - 1.45), 0.42, 0.58], label: tex("\\alpha", "data"), offsetPx: [0, 0] },
    ]),
  ],
  frame: (m, t, part) => {
    const key = part === 3 ? "b" : "a", s = m.state(t), A = s[`${key}.A`], B = s[`${key}.B`], s0 = m.state(0);
    const c2 = m2At(A.x, A.y), c1 = m1At(B.x, B.y);
    const t2 = add(c2, mul(uL, -W2 / 2)), t1 = add(c1, mul(uR, -W1 / 2));
    const on2 = add(PUL, mul(nL, RP)), on1 = add(PUL, mul(nR, RP));
    const run = Math.hypot(A.x - s0[`${key}.A`].x, A.y - s0[`${key}.A`].y) * (A.y < s0[`${key}.A`].y ? 1 : -1);
    // the friction: against the motion the part is about (m₂ down in "a", m₁ down in "b")
    const f2 = part === 3 ? uL : mul(uL, -1), f1 = part === 3 ? mul(uR, -1) : uR;
    const front = (p: V3): V3 => [p[0], p[1], ZF];
    const items: Item[] = compact([
      { kind: "pulley", id: "pulley", at: PUL, r: RP, angle: run / RP },
      { kind: "line", id: "str2", pts: [t2, on2], tone: "soft", width: 2 },
      { kind: "line", id: "str1", pts: [t1, on1], tone: "soft", width: 2 },
      { kind: "box", id: "m2", at: c2, size: [W2, H, 0.8], rotZ: TH, tone: "body", look: "crate", label: { tex: "m_2", tone: "text", onBody: true } },
      { kind: "box", id: "m1", at: c1, size: [W1, H, 0.6], rotZ: -TH, tone: "b2", look: "crate", label: { tex: "m_1", tone: "text", onBody: true } },
      Math.hypot(A.vx, A.vy) > 1e-6 && exact(scene, "v2", add(c2, mul(nL, H / 2 + 0.2)), [A.vx, A.vy, 0], "vel", "vel"),
      Math.hypot(B.vx, B.vy) > 1e-6 && exact(scene, "v1", add(c1, mul(nR, H / 2 + 0.2)), [B.vx, B.vy, 0], "vel", "vel"),
      part === 1 && exact(scene, "w2", front(c2), [0, -M2 * G, 0], "force", "weight"),
      part === 1 && exact(scene, "w1", front(c1), [0, -M1 * G, 0], "force", "weight"),
      part === 1 && asked("N2", add(c2, mul(nL, H / 2)), nL, 0.7, undefined, "contact"),
      part === 1 && asked("N1", add(c1, mul(nR, H / 2)), nR, 0.7, undefined, "contact"),
      part === 1 && asked("T2", front(t2), mul(uL, -1), 0.6, undefined, "contact"),
      part === 1 && asked("T1", front(t1), mul(uR, -1), 0.6, undefined, "contact"),
      part >= 1 && asked("f2", front(add(add([A.x, A.y, 0], mul(nL, 0.1)), mul(f2, W2 / 2))), f2, 0.6, undefined, "force"),
      part >= 1 && asked("f1", front(add(add([B.x, B.y, 0], mul(nR, 0.1)), mul(f1, W1 / 2))), f1, 0.6, undefined, "force"),
    ]);
    if (part === 1 || part === 2) items.push(...plusArc());
    const BADGE: V3 = [0, 1.1, 0.6];
    items.push(part === 0 ? { kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות על כל גוף?", tone: "ask" }, offsetPx: [0, 0] }
      : ask("ask", BADGE, ["", "\\Sigma \\vec F\\;?", "\\mu_k = ?", "\\vec a_1 = ?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "עברו על כל גוף לחוד: מי מושך אותו מרחוק, ומי נוגע בו? המישור לא חלק, אז הוא מפעיל שני כוחות: אחד ניצב לו ואחד לאורכו. לאן השני מצביע?",
      panel: panel(REST, [{ heb: "תרשים כוחות לכל אחד משני הגופים, עם שם ליד כל כוח." }], []),
    },
    {
      caption: "בחרו לכל גוף ציר לאורך המישור שלו וציר ניצב לו, ופרקו רק את הכובד. לאורך המישור יש תאוצה. האם יש תאוצה גם בניצב לו?",
      panel: panel(REST, [{ heb: "משוואות הכוחות על כל אחד משני הגופים." }], [LEG.w, LEG.N, LEG.T, LEG.f]),
    },
    {
      stress: "חיכוך",
      caption: "על שני הגופים פועל חיכוך נגד כיוון התנועה, עם אותו מקדם אבל עם נורמלי שונה. חברו את שתי המשוואות שלאורך המישורים, והמתיחות תיעלם.",
      panel: panel(REST, [{ heb: "מקדם החיכוך הקינטי:", tex: "\\mu_k = ?" }], [LEG.v, LEG.f]),
    },
    {
      stress: "חיכוך",
      caption: "עכשיו הכול נע הפוך, ולכן גם החיכוך התהפך. הוא תמיד נגד התנועה. אל תעתיקו את המשוואות מסעיף ב: בדקו קודם איזה סימן השתנה.",
      panel: panel(PUSH, [{ heb: "התאוצה (גודל וכיוון) של", tex: "m_1", then: "בזמן שהוא נע במורד." }], [LEG.v, LEG.f]),
    },
  ],
};

// only the arrows each part is about (owner, 2026-12-21): the equations are about the forces
relevantOnly(scene, { 1: ["v1", "v2"] });
