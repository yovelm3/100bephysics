import { spec as base } from "../../animations/q/bagrut-2018-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, exact, SKETCH_NOTE, relevantOnly } from "./_kit";

/**
 * 2018 q2 in 3D (batch 2), in a lab: m₁ on a smooth slope (rising to the right), tied over a pulley at the top to m₂,
 * which hangs. From rest, a constant force F pushes m₁ down the slope (positive), so m₂ rises. Each run of the
 * experiment lasts 0.5 s in the verified model (`base.formula()`): b.x is m₁'s distance down the slope, h.y m₂'s rise.
 * The slope's angle is not given; it is drawn at the angle that the table's trend gives (sin α ≈ 0.63, the model's), so
 * the picture is the model's case. ב, ג and ה use the run with F = 20 N, ד the run with 40 N (the 2D model's choice), ה
 * the force at which the system does not speed up (the model's F₀: it stays at rest).
 * Arrows: F is the table's data (exact, newtons) except in ה, where F is asked (fixed length); the masses are not given,
 * so the weights, N and T have the exact direction and a fixed length. א asks for the force diagrams, so א shows no
 * force at all (an arrow would be the answer). Velocities grow along the motion (exact). Text never moves: the arrows
 * carry no labels (the legend names them), the names are painted on the crates, every badge has a fixed place.
 */
const k = 1;
const F = [20, 30, 40, 50, 60], A_ = [3.0, 5.0, 7.4, 9.1, 12.5];
// the table's trend (the same least-squares line as the 2D model): the angle that the model's case has
const fm = F.reduce((a, b) => a + b) / 5, am = A_.reduce((a, b) => a + b) / 5;
const slope = F.reduce((acc, f, i) => acc + (f - fm) * (A_[i] - am), 0) / F.reduce((acc, f) => acc + (f - fm) ** 2, 0);
const mFit = 1 / (2 * slope), F0 = -(am - slope * fm) / slope;
const th = Math.asin(1 - F0 / (mFit * 10));
const u: V3 = [Math.cos(th), Math.sin(th), 0], n: V3 = [-Math.sin(th), Math.cos(th), 0];
/** The slope on a lab bench 1 m high: from its foot up 2.4 m to the pulley; m₁ starts 0.55 m below the top. */
export const BENCH = 1, L = 2.4, START = 0.55;
const FOOT: V3 = [0, BENCH, 0], TOP = add(FOOT, mul(u, L));
const W1 = 0.34, H1 = 0.26, S2 = 0.3, RP = 0.12;
const PUL = add(add(TOP, mul(n, H1 / 2 - RP)), mul(u, 0.04));
const X2 = PUL[0] + RP;
/** m₂'s top at the start, under the pulley (it rises at most about 0.9 m in a run, so it never reaches the pulley). */
export const Y2 = PUL[1] - 1.35;
/** m₁'s center, `x` down the slope from its start. */
export const m1Center = (x: number): V3 => add(add(FOOT, mul(u, L - START - x)), mul(n, H1 / 2));
export const m2Center = (y: number): V3 => [X2, Y2 + y - S2 / 2, 0];
const RUN = ["f0", "f0", "f0", "f2", "F0"];
const FORCE = [20, 20, 20, 40, NaN];

const given: Row3[] = [
  { heb: "מדרון חלק בזווית", tex: "\\alpha", then: ". הגלגלת והחוט בלי חיכוך ובלי מסה." },
  { heb: "הכוח", tex: "F", then: "דוחף את הגוף שעל המדרון במורד המדרון (הכיוון החיובי)." },
  { heb: "הטבלה של הניסויים:" },
  // one table, never split or wrapped (owner, 2026-12-21)
  { table: { rows: [{ head: "F\\,(\\text{N})", cells: F }, { head: "a\\,(\\tfrac{\\text{m}}{\\text{s}^2})", cells: A_ }] } },
];
const L_ = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של כל גוף (לידו)" } as Legend3,
  F: { tone: "force", tex: "\\vec F", heb: "הכוח של התלמידה, לפי הטבלה" } as Legend3,
  Fq: { tone: "ask", tex: "\\vec F", heb: "הכוח של התלמידה (האורך לא מראה את הגודל)" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "הכובד על כל גוף (באורך קבוע)" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח שהמדרון מפעיל, ניצב אליו (באורך קבוע)" } as Legend3,
  T: { tone: "contact", tex: "\\vec T", heb: "המתיחות בחוט, על כל גוף (באורך קבוע)" } as Legend3,
};
const panel = (a: Row3[], legend: Legend3[]): Panel3 => ({ given, asked: a, legend });
/**
 * After a correct answer only (owner, 2026-12-21): the table's points and the trend line, drawn back to the F axis
 * (where a = 0: the force of ה). The line is the least-squares line above, the same as the 2D model's.
 */
const AFTER: Graph3 = {
  x: { label: "F (N)", max: 70, ticks: [0, 20, 40, 60] },
  y: { label: "a (m/s²)", min: 0, max: 14, ticks: [0, 5, 10] },
  lines: [
    { pts: [[F0, 0], [70, am + slope * (70 - fm)]], tone: "data" },
    { pts: F.map((f, i): [number, number] => [f, A_[i]]), tone: "force", dots: true },
  ],
  title: "התאוצה לפי הכוח: נקודות הטבלה והקו הישר",
};

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 40 N → 0.8 m; 4 m/s → 1 m: in proportion
  scale: { force: 0.02, vel: 0.25 },
  axis: { dir: mul(u, -1) },
  views: {
    flat: { target: [1, 1.8, 0], dir: [0, 0, 1], span: [4, 3] },
    persp: { target: [1, 1.8, 0], dir: [0.1, 0.05, 1], span: [4, 3] },
  },
  allowNumbers: [...F.map(String), ...A_.map(String), "3.0"],
  growing: ["v1", "v2"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [1, 0], size: [8, 5], rough: false },
    // the bench ends under the top of the slope, so m₂ hangs beside it, clear of it
    { kind: "box", id: "bench", at: [(TOP[0] - 0.7) / 2, BENCH / 2, 0], size: [TOP[0] + 0.7, BENCH, 1.0], tone: "soft", look: "wood" },
    { kind: "track", id: "slope", pts: [FOOT, TOP], width: 0.5, smooth: true, floorY: BENCH },
  ],
  frame: (m, t, part) => {
    const key = RUN[part];
    const s = m.state(t), b = s[`${key}.b`], h = s[`${key}.h`];
    const c1 = m1Center(b.x), c2 = m2Center(h.y);
    const up1 = add(c1, mul(u, W1 / 2)), top2: V3 = [X2, c2[1] + S2 / 2, 0];
    const items: Item[] = compact([
      { kind: "pulley", id: "pulley", at: PUL, r: RP, angle: b.x / RP },
      { kind: "box", id: "m1", at: c1, size: [W1, H1, 0.3], rotZ: th, tone: "body", look: "crate", label: { tex: "m_1", tone: "text", onBody: true } },
      { kind: "box", id: "m2", at: c2, size: [S2, S2, S2], tone: "b2", look: "crate", label: { tex: "m_2", tone: "text", onBody: true } },
      { kind: "line", id: "str1", pts: [up1, add(PUL, mul(n, RP))], tone: "soft", width: 2 },
      { kind: "line", id: "str2", pts: [[X2, PUL[1], 0], top2], tone: "soft", width: 2 },
      // velocities: each body's own vector, along its motion, in proportion
      b.vx > 1e-6 && exact(scene, "v1", add(c1, mul(n, H1 / 2 + 0.18)), mul(u, -b.vx), "vel", "vel"),
      h.vy > 1e-6 && exact(scene, "v2", [X2 + 0.3, c2[1], 0], [0, h.vy, 0], "vel", "vel"),
    ]);
    // F pushes m₁ down the slope, drawn from its center (the table's data; asked in ה)
    if (part >= 1) {
      const dir = mul(u, -1);
      if (part === 4) items.push(asked("F", c1, dir, 0.6));
      else items.push(exact(scene, "F", c1, mul(dir, FORCE[part]), "force", "force"));
    }
    // the other forces: directions only (the masses are not given); none in א, which asks for the diagrams
    if (part === 1) {
      items.push(asked("w1", c1, [0, -1, 0], 0.5, undefined, "weight"));
      items.push(asked("N1", add(c1, mul(n, -H1 / 2)), n, 0.4, undefined, "contact"));
      items.push(asked("T1", up1, u, 0.4, undefined, "contact"));
      items.push(asked("T2", top2, [0, 1, 0], 0.4, undefined, "contact"));
      items.push(asked("w2", [X2, c2[1] - S2 / 2, 0], [0, -1, 0], 0.5, undefined, "weight"));
    }
    const BADGE: V3 = [-0.4, 2.7, 0];
    if (part === 0) items.push(ask("askFbd", BADGE, "\\Sigma \\vec F\\;?", [0, 0]));
    if (part === 1) items.push(ask("askAF", BADGE, "a(F) = ?", [0, 0]));
    if (part === 2) items.push(ask("askG", BADGE, "a(F)\\;?", [0, 0]));
    if (part === 3) items.push(ask("askM", BADGE, "m = ?", [0, 0]));
    if (part === 4) items.push(ask("askF0", BADGE, "F = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "טריק לתרשים כוחות: עברו על כל דבר שנוגע בגוף (משטח, חוט, יד), ועוד הכובד, שפועל תמיד. כל מגע הוא כוח אחד. אל תשכחו לתת לכל כוח שם.",
      panel: panel([{ heb: "תרשים כוחות לכל אחד משני הגופים, עם שם לכל כוח" }], []),
    },
    {
      caption: "החוק השני של ניוטון לכל גוף בנפרד, כל אחד לאורך התנועה שלו. כשמחברים את שתי המשוואות, המתיחות נעלמת. אחר כך מסדרים לצורה a = AF + B, שלב אחרי שלב.",
      panel: panel([{ heb: "התאוצה כפונקציה של הכוח, בצורה", tex: "a = AF + B" }], [L_.F, L_.w, L_.N, L_.T]),
    },
    {
      caption: "גרף ניסוי: מסמנים כל נקודה מהטבלה, ואז מעבירים קו ישר אחד שעובר הכי קרוב לכולן. לא מחברים נקודה לנקודה!",
      panel: panel([{ heb: "גרף של", tex: "a", then: "לפי הכוח F" }], [L_.v, L_.F]),
      note: SKETCH_NOTE,
      afterGraph: AFTER,
    },
    {
      caption: "השוו את המשוואה מסעיף ב לקו הישר שבגרף: איזה ביטוי במשוואה שווה לשיפוע? מחשבים שיפוע משתי נקודות רחוקות על הקו, לא מנקודות הטבלה.",
      panel: panel([{ heb: "המסות שוות. המסה לפי הגרף:", tex: "m = ?" }], [L_.v, L_.F]),
      afterGraph: AFTER,
    },
    {
      caption: "מהירות קבועה פירושה תאוצה אפס. איפה על הקו בגרף התאוצה היא אפס? ייתכן שצריך להאריך את הקו עד שהוא פוגש את הציר.",
      still: 0,
      panel: panel([{ heb: "הכוח שבו המערכת נעה במהירות קבועה:", tex: "F = ?" }], [L_.Fq]),
      afterGraph: AFTER,
    },
  ],
};

// only the arrows each part is about (owner, 2026-12-21)
relevantOnly(scene, { 0: ["v1", "v2"], 1: ["v1", "v2"] });
