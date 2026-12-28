import { spec as base } from "../../animations/q/bagrut-2026-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, measure, SKETCH_NOTE, tex, moving } from "./_kit";

/**
 * 2026 q1 in 3D (batch 3): a ball bounces up from a lab table and is photographed every 0.04 s in front of a vertical
 * ruler. The ball's height is the verified model's (`base.formula()`, the trend line of the students' table: v0 ≈ 3.09
 * m/s up, a ≈ −10.33 m/s²), the table top is y = 0 and up is positive, as in the question. The model's point is the
 * ball's lowest point, so it leaves the table top at t = 0 and lands on it.
 * The strobe photograph: a faint copy of the ball at every measured height of table A, appearing at its own moment.
 * These heights and moments are the question's data (table A in its figure), listed in `allowNumbers` with the ruler's
 * marks. Real size: the ball is 6 cm across (the question gives no size).
 * Arrows: the speed is asked (א, ד1) and the acceleration too (ד2), so the velocity has the exact direction and a fixed
 * length in every part, and no acceleration arrow is drawn. Text never moves: the arrow has no label (the legend names
 * it), the ruler's marks and every badge stand still.
 * ה adds air resistance, which the verified model does not have: a still picture as the ball leaves the table.
 * The ruler reads the ball's center (owner, 2026-12-22): its zero mark is at the center of the ball resting on the
 * table (R_BALL above the top), so every photograph's center sits exactly on its height of table A, and the highest
 * one (0.45 m) stays clearly under the 0.5 m mark. The story (owner, same day): "students examined the motion", so
 * two students stand at the back of the lab, one filming with a phone. They are real size and far back (they are not
 * in the fixed picture's fit, `unframed`), so the perspective keeps them inside the picture without shrinking the ball.
 */
const k = 1;
const TA = [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.28, 0.32, 0.36, 0.4];
const YA = [0, 0.11, 0.2, 0.29, 0.35, 0.4, 0.43, 0.45, 0.45, 0.43, 0.4];
export const R_BALL = 0.03;
const X_RULER = 0.12, Z_RULER = -0.04; // just behind the ball, so the perspective does not shift its reading
const ballAt = (y: number): V3 => [0, y + R_BALL, 0];

const tableA: Row3 = {
  table: {
    rows: [
      { head: "t\\,(\\text{s})", cells: TA },
      { head: "y\\,(\\text{m})", cells: YA },
    ],
  },
};
const given: Row3[] = [
  { heb: "מצלמים את הכדור מהרגע שפגע בשולחן. מישור השולחן הוא", tex: "y = 0", then: "והכיוון החיובי כלפי מעלה." },
  { heb: "בלי התנגדות אוויר (חוץ מסעיף ה). טבלה א:" },
  tableA,
];
const LEG = { v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" } as Legend3 };
const panel = (asked: Row3[], legend: Legend3[] = [LEG.v]): Panel3 => ({ given, asked, legend });

/** After a correct answer to ד2 only (owner, 2026-12-21): the velocities of table B and the trend line through them. */
const TB = [0.08, 0.12, 0.2, 0.28, 0.32, 0.36];
const VB = TB.map((t) => { const i = TA.indexOf(t); return (YA[i + 1] - YA[i - 1]) / 0.08; });
const v0 = base.formula().state(0).b.vy, aT = (base.formula().state(0.1).b.vy - v0) / 0.1;
const AFTER: Graph3 = {
  title: "דיאגרמת הפיזור של טבלה ב וקו המגמה",
  x: { label: "t (s)", max: 0.44, ticks: [0.08, 0.2, 0.28, 0.36] },
  y: { label: "v (m/s)", min: -1.6, max: 3.4, ticks: [0] },
  lines: [
    { pts: TB.map((t, i) => [t, VB[i]] as [number, number]), tone: "data", dots: true },
    { pts: [[0, v0], [0.44, v0 + aT * 0.44]], tone: "vel" },
  ],
};

/**
 * ג asks to sketch the scatter and its trend line (owner, 2026-12-22: the graph must show in the part): empty axes to
 * sketch on, with only the times of table A, and after a correct answer the answer's graph (the same as ד2's).
 * ה asks which of the question's graphs 1 to 4 fits: those four graphs (the shapes in the question's figure, no numbers).
 */
const DRAW_ON: Graph3 = { title: "ציר הזמן לפי טבלה א, ציר המהירות לבחירתכם", x: { label: "t (s)", max: 0.44, ticks: [0.08, 0.2, 0.28, 0.36] }, y: { label: "v (m/s)", min: -1.6, max: 3.4, ticks: [0] }, lines: [] };
const OPT: [number, number][][] = [
  [[0, 0.9], [0.35, 0], [1, -0.55]],
  [[0, 0.55], [0.55, 0], [1, -0.9]],
  [[0, 0], [0.5, 0.6], [1, 0]],
  [[0, 0.6], [1, -0.6]],
];
const OPTIONS: Graph3[] = OPT.map((pts, i) => ({ title: `גרף ${i + 1}`, x: { label: "", max: 1.05 }, y: { label: "", min: -1, max: 1 }, lines: [{ pts, tone: "data" }] }));

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [0, 1, 0] },
  // the whole bounce (up to the landing) in every part's picture
  fitWindow: (m) => [0, m.events.land],
  unframed: ["legL", "legR", "floor", "filmer", "phone", "watcher"],
  views: {
    flat: { target: [0.05, 0.24, 0], dir: [0, 0, 1], span: [0.6, 0.62] },
    persp: { target: [0.05, 0.24, 0], dir: [0.1, 0.05, 1], span: [0.6, 0.62] },
  },
  // table A (in the question's figure) and the ruler's marks
  allowNumbers: [...new Set([...TA, ...YA].map(String)), "0.1", "0.3", "0.5"],
  setting: () => {
    const items: Item[] = [
      { kind: "box", id: "table", at: [0, -0.025, -0.05], size: [0.7, 0.05, 0.36], tone: "soft", look: "wood" },
      { kind: "box", id: "legL", at: [-0.3, -0.4, -0.05], size: [0.04, 0.7, 0.04], tone: "soft", look: "wood" },
      { kind: "box", id: "legR", at: [0.3, -0.4, -0.05], size: [0.04, 0.7, 0.04], tone: "soft", look: "wood" },
      // the vertical ruler behind the ball, its zero at the table top
      { kind: "box", id: "ruler", at: [X_RULER, 0.28, Z_RULER], size: [0.04, 0.56, 0.008], tone: "soft", look: "wood" },
      { kind: "ground", id: "floor", y: -0.75, center: [0, -1], size: [6, 4], rough: false },
      // the students of the story, at the back of the lab: one films the bounce with a phone, one watches
      { kind: "actor", id: "filmer", at: [-1.45, -0.75, -4.6], facing: 1, height: 1.65, pose: "reach", hands: [[-1.18, 0.42, -4.45], [-1.18, 0.36, -4.45]], character: "filmer" },
      { kind: "box", id: "phone", at: [-1.17, 0.39, -4.45], size: [0.012, 0.14, 0.07], tone: "line", look: "steel" },
      { kind: "actor", id: "watcher", at: [1.55, -0.75, -4.8], facing: -1, height: 1.6, pose: "stand", character: "watcher" },
    ];
    // the marks read the ball's center: zero at the center of the ball resting on the table
    for (let i = 0; i <= 10; i++) {
      const y = i / 20, major = i % 2 === 0;
      items.push({ kind: "line", id: `tick${i}`, pts: [[X_RULER - (major ? 0.02 : 0.01), y + R_BALL, Z_RULER + 0.005], [X_RULER + 0.005, y + R_BALL, Z_RULER + 0.005]], tone: "line", width: major ? 2 : 1 });
      if (major && i > 0) items.push({ kind: "label", id: `tickL${i}`, at: [X_RULER + 0.02, y + R_BALL, Z_RULER], label: tex(String(y), "data"), offsetPx: [14, 0] });
    }
    return items;
  },
  frame: (m, t, part) => {
    const b = m.state(t).b, c = ballAt(b.y);
    const items: Item[] = compact([
      { kind: "sphere", id: "ball", at: c, r: R_BALL, tone: "body", look: "ball" },
      // the ball's velocity: the exact direction, a fixed length (the speed is asked)
      Math.abs(b.vy) > 0.05 && moving(scene, m, part, ["b"], "v", [-0.07, c[1], 0], [0, b.vy, 0], 0.11),
    ]);
    // the strobe photograph: a faint ball at every measured height, from its own moment on (ה: the moment it leaves)
    if (part !== 5) TA.forEach((tt, i) => { if (i > 0 && t >= tt - 1e-9) items.push({ kind: "sphere", id: `shot${i}`, at: ballAt(YA[i]), r: R_BALL, tone: "data", opacity: 0.28 }); });
    const BADGE: V3 = [-0.24, 0.42, 0];
    if (part === 0) {
      // the two photographs around 0.08 s
      if (t >= 0.12 - 1e-9) items.push(...measure("dy", [-0.13, YA[1] + R_BALL, 0], [-0.13, YA[3] + R_BALL, 0], "\\Delta y", [-24, 0]));
      items.push(ask("askV", BADGE, "v(0.08) = ?", [0, 0]));
    }
    if (part === 1) items.push(ask("askT", BADGE, "v(t) = ?", [0, 0]));
    if (part === 2) items.push(ask("askG", BADGE, "v(t)\\;?", [0, 0]));
    if (part === 3) items.push(ask("askV0", [-0.24, 0.12, 0], "v_0 = ?", [0, 0]));
    if (part === 4) items.push(ask("askA", BADGE, "\\vec a = ?", [0, 0]));
    if (part === 5) items.push(ask("askR", BADGE, "v(t)\\;?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "אין לכם מד מהירות, יש לכם רק תמונות. כמה עלה הכדור מהתמונה שלפני הרגע הזה ועד התמונה שאחריו, וכמה זמן עבר ביניהן?",
      panel: panel([{ heb: "מהירות הכדור ברגע", tex: "t = 0.08\\,\\text{s}", then: "(גודל וכיוון)" }]),
    },
    {
      continuous: true,
      caption: "אותו טריק בכל שורה: תמונה לפני ותמונה אחרי. שימו לב לכדור אחרי השיא: הגובה יורד, אז מה הסימן של המהירות?",
      panel: panel([{ heb: "המהירויות של טבלה ב, לפי טבלה א" }]),
    },
    {
      continuous: true,
      caption: "בדיאגרמת פיזור לא מחברים את הנקודות אחת לשנייה. מעבירים קו ישר אחד שעובר הכי קרוב לכולן, גם אם הוא לא נוגע בכולן.",
      panel: { ...panel([{ heb: "דיאגרמת פיזור של המהירות לפי הזמן, וקו המגמה" }]), drawOn: DRAW_ON },
      note: SKETCH_NOTE,
      afterGraph: AFTER,
    },
    {
      caption: "הרגע שבו הכדור עוזב את השולחן הוא אפס בציר הזמן. איפה קו המגמה פוגש את הציר האנכי?",
      panel: panel([{ heb: "גודל מהירות הניתור מהשולחן:", tex: "v_0 = ?" }]),
    },
    {
      continuous: true,
      caption: "השיפוע של קו המגמה מספר כמה המהירות משתנה בכל שנייה. קחו שתי נקודות רחוקות על הקו, לא מהטבלה, ושימו לב לסימן.",
      panel: panel([{ heb: "תאוצת הכדור (גודל וכיוון):", tex: "\\vec a = ?" }]),
      afterGraph: AFTER,
    },
    {
      still: 0,
      caption: "עכשיו יש גם התנגדות אוויר, והיא תמיד נגד התנועה. בעלייה היא מצטרפת לכובד, ובירידה היא נגדו. מה זה עושה לשיפוע בכל חצי?",
      panel: { ...panel([{ heb: "איזה מהגרפים 1 עד 4 מתאר את המהירות כשיש התנגדות אוויר?" }]), graphs: OPTIONS },
      note: "ההנפשה בנויה בלי התנגדות אוויר, ולכן בסעיף הזה היא מראה רק את הרגע שבו הכדור עוזב את השולחן.",
    },
  ],
};
