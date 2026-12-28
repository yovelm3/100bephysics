import { spec as base } from "../../animations/q/bagrut-2019-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, exact, SKETCH_NOTE, relevantOnly } from "./_kit";

/**
 * 2019 q2 in 3D (batch 2), in a workshop: m₁ (0.5 kg) on a smooth 30° slope, tied over a pulley at the top to m₂, which
 * hangs. Released at t = 0, m₁ goes up the slope; at 1 s the string breaks: m₁ slows down and stops for a moment (the
 * model's "top"), m₂ falls freely. Every place is the verified model's (`base.formula()`): b.x is m₁'s distance up the
 * slope, h.y m₂'s height (up positive), from the sensor's table (a ≈ 3.74 m/s², so m₂ ≈ 0.70 kg).
 * "m₂ does not reach the floor": it falls about 7.5 m by the time m₁ stops, so the slope stands on a steel platform on a
 * lattice tower 9.5 m high, and m₂ hangs beside the tower (the honest way to keep the model's fall above the floor).
 * Arrows: m₁g and N are data (exact, newtons); m₂ is not given (only through the table), and T and the accelerations are
 * asked, so m₂g, T and a have the exact direction and a fixed length. Velocities grow along the motion (exact).
 * Text never moves: the arrows on the moving bodies carry no labels (named in the panel's legend), the names are painted
 * on the crates, and every badge has a fixed place. ד asks the tension: the string itself blinks (owner's rule).
 */
const k = 1, g = 10, m1 = 0.5, th = Math.PI / 6;
const u: V3 = [Math.cos(th), Math.sin(th), 0], n: V3 = [-Math.sin(th), Math.cos(th), 0];
/** The slope: from its foot (on the platform, 9.5 m high) up 5.2 m; m₁ starts 0.6 m up it. */
export const Y0 = 9.5, L = 5.2, START = 0.6;
const FOOT: V3 = [0, Y0, 0], TOP = add(FOOT, mul(u, L));
/** The crates, a little larger than lab blocks, so their painted names read on a phone (rule 2). */
const W1 = 0.6, H1 = 0.4, S2 = 0.5, RP = 0.22;
/** The string runs parallel to the slope at the middle of m₁'s height, over the top of the pulley, then straight down. */
const PUL = add(add(TOP, mul(n, H1 / 2 - RP)), mul(u, 0.05));
const X2 = PUL[0] + RP;
/** m₂'s top at the start (t = 0), under the pulley. */
export const Y2 = PUL[1] - 1.2;
export const m1Center = (x: number): V3 => add(add(FOOT, mul(u, START + x)), mul(n, H1 / 2));
export const m2Center = (y: number): V3 => [X2, Y2 + y - S2 / 2, 0];

/** The sensor's table (printed in the question's table). */
const TT = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6], VV = [0.45, 0.7, 1.15, 1.5, 1.95, 2.25];
const given: Row3[] = [
  { heb: "מסת הגוף על המדרון:", tex: "m_1 = 0.5\\,\\text{kg}" },
  { heb: "מדרון חלק בזווית", tex: "\\alpha = 30^\\circ" },
  { heb: "הטבלה של החיישן:" },
  // one table, never split or wrapped (owner, 2026-12-21)
  { table: { rows: [{ head: "t\\,(\\text{s})", cells: TT }, { head: "v\\,(\\tfrac{\\text{m}}{\\text{s}})", cells: VV }] } },
];
const L_ = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של כל גוף (לידו)" } as Legend3,
  a: { tone: "acc", tex: "\\vec a", heb: "התאוצה של כל גוף (חץ מקווקו)" } as Legend3,
  w1: { tone: "weight", tex: "m_1\\vec g", heb: "הכובד על הגוף שעל המדרון" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח שהמדרון מפעיל, ניצב אליו" } as Legend3,
  T: { tone: "contact", tex: "\\vec T", heb: "המתיחות בחוט (על כל גוף)" } as Legend3,
  w2: { tone: "weight", tex: "m_2\\vec g", heb: "הכובד על הגוף התלוי (באורך קבוע)" } as Legend3,
};
const FORCES = [L_.w1, L_.N, L_.T, L_.w2];
const panel = (a: Row3[], legend: Legend3[]): Panel3 => ({ given, asked: a, legend });
/** After a correct answer only (owner, 2026-12-21): the table's points and the least-squares line through them. */
const tm = TT.reduce((a, b) => a + b) / TT.length, vm = VV.reduce((a, b) => a + b) / VV.length;
const SL = TT.reduce((acc, t, i) => acc + (t - tm) * (VV[i] - vm), 0) / TT.reduce((acc, t) => acc + (t - tm) ** 2, 0);
const AFTER: Graph3 = {
  x: { label: "t (s)", max: 0.7, ticks: [0, 0.2, 0.4, 0.6] },
  y: { label: "v (m/s)", min: 0, max: 2.5, ticks: [0, 1, 2] },
  lines: [
    { pts: [[0, vm - SL * tm], [0.7, vm + SL * (0.7 - tm)]], tone: "data" },
    { pts: TT.map((t, i): [number, number] => [t, VV[i]]), tone: "vel", dots: true },
  ],
  title: "המהירות לפי הזמן: נקודות הטבלה והקו הישר",
};

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  fx: { room: true, beams: true },
  base,
  k,
  // 5 N → 1.25 m; 3.8 m/s → 1.5 m: in proportion
  scale: { force: 0.25, vel: 0.4 },
  axis: { dir: u },
  // each part's fixed picture holds its own window (up to the break: the slope and both crates close up; after it,
  // m₂'s whole fall); the tower under the platform is not framed (it runs down out of the close pictures)
  unframed: ["stand"],
  views: {
    flat: { target: [3, 7.5, 0], dir: [0, 0, 1], span: [10, 14] },
    persp: { target: [3, 7.5, 0], dir: [0.1, 0.05, 1], span: [10, 14] },
  },
  allowNumbers: [...TT.map(String), ...VV.map(String), "1", "2", "0"],
  growing: ["v1", "v2"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [3, 0], size: [16, 10], rough: true },
    { kind: "tower", id: "stand", at: [1.6, 0, 0], top: Y0 - 0.15, w: 2.2 },
    { kind: "box", id: "platform", at: [1.9, Y0 - 0.075, 0], size: [4.6, 0.15, 1.2], tone: "soft", look: "steel" },
    { kind: "track", id: "slope", pts: [FOOT, TOP], width: 0.8, smooth: true, floorY: Y0 },
    // the motion sensor S_x at the foot of the slope, square to it
    { kind: "box", id: "sensor", at: add(add(FOOT, mul(u, 0.12)), mul(n, 0.2)), size: [0.14, 0.4, 0.3], rotZ: th, tone: "soft", look: "steel", label: { tex: "S_x", tone: "text", onBody: true } },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), b = s.b, h = s.h, broken = t >= 1 - 1e-9;
    const c1 = m1Center(b.x), c2 = m2Center(h.y);
    const front1 = add(c1, mul(u, W1 / 2)), top2: V3 = [X2, c2[1] + S2 / 2, 0];
    const askRope = part === 3;
    const forces = part === 2 || part === 3;
    const items: Item[] = compact([
      { kind: "pulley", id: "pulley", at: PUL, r: RP, angle: -(b.x) / RP },
      { kind: "box", id: "m1", at: c1, size: [W1, H1, 0.45], rotZ: th, tone: "body", look: "crate", label: { tex: "m_1", tone: "text", onBody: true } },
      { kind: "box", id: "m2", at: c2, size: [S2, S2, S2], tone: "b2", look: "crate", label: { tex: "m_2", tone: "text", onBody: true } },
      // the string until it breaks: along the slope to the pulley's top, then down to m₂
      !broken && { kind: "line", id: "str1", pts: [front1, add(PUL, mul(n, RP))], tone: askRope ? "force" : "soft", width: 2, pulse: askRope },
      !broken && { kind: "line", id: "str2", pts: [[X2, PUL[1], 0], top2], tone: askRope ? "force" : "soft", width: 2, pulse: askRope },
      // velocities: each body's own vector, along its motion, in proportion
      b.vx > 1e-6 && exact(scene, "v1", add(c1, mul(n, H1 / 2 + 0.25)), mul(u, b.vx), "vel", "vel"),
      Math.abs(h.vy) > 1e-6 && exact(scene, "v2", [X2 + 0.5, c2[1] + (h.vy < 0 ? -h.vy * scene.scale.vel! : 0), 0], [0, h.vy, 0], "vel", "vel"),
    ]);
    if (forces) {
      // m₁: its weight and the normal force are data (exact, from its center and the contact face); T asked (fixed)
      items.push(exact(scene, "w1", c1, [0, -m1 * g, 0], "force", "weight"));
      items.push(exact(scene, "N1", add(c1, mul(n, -H1 / 2)), mul(n, m1 * g * Math.cos(th)), "force", "contact"));
      if (!broken) {
        items.push(asked("T1", front1, u, 1.0, undefined, part === 3 ? "ask" : "contact"));
        items.push(asked("T2", top2, [0, 1, 0], 1.0, undefined, part === 3 ? "ask" : "contact"));
      }
      // m₂ is not given (only through the table): its weight has the exact direction and a fixed length
      items.push(asked("w2", [X2, c2[1] - S2 / 2, 0], [0, -1, 0], 1.2, undefined, "weight"));
    }
    if (part === 1 || part === 4) {
      // the accelerations: exact direction, fixed length (asked: the slope in ב, the ratio in ה)
      const a1 = broken ? -1 : 1;
      items.push(asked("a1", add(c1, mul(n, H1 / 2 + 0.7)), mul(u, a1), 0.8, undefined, "ask"));
      items.push(asked("a2", [X2 - 0.55, c2[1], 0], [0, -1, 0], 0.8, undefined, "ask"));
    }
    const BADGE: V3 = [-1.2, Y0 + 3.4, 0];
    if (part === 0) items.push(ask("askVt", BADGE, "v_1(t) = ?", [0, 0]));
    if (part === 1) items.push(ask("askSlope", BADGE, "\\frac{\\Delta v}{\\Delta t} = ?", [0, 0]));
    if (part === 2) items.push(ask("askEq", BADGE, "\\Sigma F = m a\\;?", [0, 0]));
    if (part === 3 && !broken) items.push(ask("askT", [PUL[0] - 1.6, PUL[1] + 0.7, 0], "T = ?", [0, 0]));
    if (part === 4) items.push(ask("askRatio", BADGE, "\\frac{a_1}{a_2} = ?", [0, 0]));
    if (part === 5) items.push(ask("askV2", BADGE, "v_1(t),\\ v_2(t)\\;?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "החיישן מודד את המהירות כל עשירית שנייה, והטבלה בצד היא הנקודות שלכם. לפני שמחברים: האם הנקודות נראות כמו קו ישר? אם כן, מעבירים קו אחד שעובר הכי קרוב לכולן.",
      panel: panel([{ heb: "גרף המהירות של", tex: "m_1", then: "לפי הזמן, לפי הטבלה" }], [L_.v]),
      afterGraph: AFTER,
      note: SKETCH_NOTE,
    },
    {
      caption: "שיפוע בגרף מהירות-זמן הוא תמיד שאלה של כמה המהירות משתנה בכל שנייה. הסתכלו על חץ המהירות שגדל באותו קצב: איזה גודל פיזיקלי מתאר את הקצב הזה?",
      panel: panel([{ heb: "השיפוע של הגרף והמשמעות שלו:", tex: "\\frac{\\Delta v}{\\Delta t} = ?" }], [L_.v, L_.a]),
      afterGraph: AFTER,
    },
    {
      continuous: true,
      caption: "כל גוף לחוד, וציר לכל גוף לפי כיוון התנועה שלו, כמו שנקבע בשאלה. אל תנחשו את הכיוון של התאוצה: תסתכלו מי מהכוחות 'מנצח' במשיכה על הציר הזה.",
      panel: panel([{ heb: "משוואות הכוחות של כל אחד מהגופים" }], FORCES),
    },
    {
      continuous: true,
      caption: "החוט המהבהב מושך את שני הגופים באותו כוח. טריק קטן לבגרות: את התאוצה כבר מצאתם בסעיף ב. הציבו אותה במשוואה של הגוף הפשוט יותר.",
      panel: panel([{ heb: "המתיחות בחוט בזמן התנועה:", tex: "T = ?" }], FORCES),
    },
    {
      caption: "ברגע שהחוט נקרע, כל גוף לבד, ומשוואת הכוחות של כל אחד משתנה. כתבו מחדש מי פועל על כל גוף אחרי הקריעה, בלי המתיחות.",
      panel: panel([{ heb: "היחס בין התאוצות אחרי הקריעה:", tex: "\\frac{a_1}{a_2} = ?" }], [L_.a]),
    },
    {
      continuous: true,
      caption: "הסתכלו על שני חצי המהירות מהרגע שהחוט נקרע: מה קורה לכל אחד? בגרף מהירות-זמן, תאוצה קבועה היא קו ישר. בדקו גם את הכיוון החיובי של כל גוף.",
      panel: panel([{ heb: "איזה מהגרפים 1-4 מתאר את המהירויות מרגע הקריעה?" }], [L_.v]),
    },
  ],
};

// only the arrows each part is about (owner, 2026-12-21)
relevantOnly(scene, { 2: ["v1", "v2"], 3: ["v1", "v2"], 4: ["v1", "v2"] });
