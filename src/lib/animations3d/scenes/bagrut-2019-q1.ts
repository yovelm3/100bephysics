import { spec as base } from "../../animations/q/bagrut-2019-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, at2, compact, exact, measure, SKETCH_NOTE, tex, relevantOnly } from "./_kit";

/**
 * 2019 q1 in 3D (batch 2): a person on a 40 m roof throws a ball straight up; it lands at the foot of the building.
 * Every height is the verified model's (`base.formula()`): y = 40 + 10t − 5t², the top (B) 45 m at 1 s, C at 3 s
 * (25 m), the ground (D) at 4 s. The question gives only the y(t) graph, so the graph (its printed ticks) is in the side
 * panel, and A, B, C, D are marked beside the ball's line as it reaches them.
 * Rule 2 (documented enlargement): on a 48 m picture a real ball is a speck on a phone, so the ball is drawn 1.8 m
 * across and the person 4.5 m tall (the ball's line is 4 m out from the wall, so the points' names fit between them). The model's point is the ball's lowest point, so it leaves the roof at 40 m and
 * lands exactly on the ground at D.
 * Velocity (owner, 2026-12-16): one vector from the ball along the motion, in exact proportion (it shrinks to nothing at
 * B and grows on the way down); g is data (violet, exact). Text never moves: the moving arrows have no labels (the panel's
 * legend names them), and every badge and point name has a fixed place.
 * Parts that would be answered by a picture keep it out: ב1 compares the speeds at A and C, so the riding vector is
 * replaced there by two still, fixed-length asked arrows at A and C; ב2 compares the accelerations at A and B, so the
 * g arrow is not drawn there (two asked badges instead). ה stops at C, with the brief sideways push drawn as data.
 */
const k = 1 / 8;
const P = (x: number, y: number, z = 0): V3 => at2(k, x, y, z);
/** The ball's line (m, beside the roof's edge), its drawn radius and the person's drawn height (rule 2, see above). */
export const X_BALL = 4, R_BALL = 0.9, PERSON = 4.5;
const yAt = (t: number) => 40 + 10 * t - 5 * t * t;
/** The points of the question's graph: the moments and the letters. */
const POINTS: [string, number][] = [["A", 0], ["B", 1], ["C", 3], ["D", 4]];
const X_MARK = 1.6;
/**
 * A downward arrow ends at the ball (its tail above it), so it never sinks into the ground near the landing; an
 * upward one starts at the ball. Either way it is the ball's own vector, at its height, in exact proportion.
 */
const lift = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]];

const given: Row3[] = [
  { heb: "הכדור נזרק אנכית כלפי מעלה מגג הבניין, ונופל לקרקע ליד הבניין." },
  { heb: "בלי התנגדות אוויר. הכיוון החיובי כלפי מעלה, כמו בגרף." },
];
const graph: Graph3 = {
  title: "הגרף שבשאלה: המיקום האנכי של הכדור לפי הזמן",
  x: { label: "t (s)", max: 4.3, ticks: [1, 2, 3, 4] },
  y: { label: "y (m)", min: 0, max: 48, ticks: [10, 20, 30, 40] },
  lines: [{ pts: Array.from({ length: 41 }, (_, i) => [i / 10, yAt(i / 10)] as [number, number]), tone: "body" }],
};
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור (ליד הכדור)" } as Legend3,
  g: { tone: "acc", tex: "\\vec g", heb: "התאוצה של הכדור" } as Legend3,
  F: { tone: "force", tex: "\\vec F", heb: "המכה הקצרה הצידה, ב-C (האורך לא מראה את הגודל)" } as Legend3,
  vAC: { tone: "ask", tex: "\\vec v_A,\\ \\vec v_C", heb: "המהירות ב-A וב-C (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (a: Row3[], legend: Legend3[]): Panel3 => ({ given, asked: a, graph, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "city" },
  base,
  k,
  // 30 m/s → 2.4 units (19 m); 10 m/s² → 1.2 units (9.6 m): arrows in proportion
  scale: { vel: 0.08, acc: 0.12 },
  axis: { dir: [0, 1, 0] },
  // the whole throw (up to the landing) in every part's picture, so every part opens on the same fixed view
  fitWindow: (m) => [0, m.events.D],
  views: {
    flat: { target: P(-2, 24), dir: [0, 0, 1], span: [40 * k, 54 * k] },
    persp: { target: P(-2, 24), dir: [0.1, 0.05, 1], span: [40 * k, 54 * k] },
  },
  // the ticks printed on the question's graph
  allowNumbers: ["1", "2", "3", "4", "10", "20", "30", "40"],
  growing: ["v"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, -10 * k], size: [90 * k, 60 * k], rough: true },
    { kind: "box", id: "building", at: P(-7, 20), size: [14 * k, 40 * k, 12 * k], tone: "soft", look: "building" },
    { kind: "actor", id: "person", at: P(-1.6, 40), facing: 1, height: PERSON * k, pose: "stand", character: "thrower" },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, y = b.x, c = P(X_BALL, y + R_BALL), side = P(X_BALL + R_BALL * 1.6, y + R_BALL), right = P(X_BALL + R_BALL * 4.2, y + R_BALL);
    const items: Item[] = compact([
      { kind: "sphere", id: "ball", at: c, r: R_BALL * k, tone: "body", look: "ball" },
      // the ball's own velocity vector, beside it, in proportion (none at B); not in ב1, which compares the speeds
      part !== 1 && Math.abs(b.vx) > 1e-6 && exact(scene, "v", b.vx > 0 ? side : lift(side, -b.vx * scene.scale.vel!), [0, b.vx, 0], "vel", "vel"),
      // g is data: the same violet arrow the whole way, its tip at the ball (not in ב2, which asks about the acceleration)
      part !== 2 && exact(scene, "g", lift(right, 10 * scene.scale.acc!), [0, -10, 0], "acc", "acc"),
    ]);
    // the points of the graph, beside the ball's line, as the ball reaches them
    for (const [L, tt] of POINTS) if (t >= tt - 1e-9) {
      items.push({ kind: "sphere", id: `pt${L}`, at: P(X_BALL, yAt(tt) + R_BALL, -2), r: 0.3 * k, tone: "data" });
      items.push({ kind: "label", id: `pt${L}L`, at: P(X_MARK, yAt(tt) + R_BALL), label: tex(L, "data"), offsetPx: [0, 0] });
    }
    const BADGE = P(20, 30);
    if (part === 0) items.push(ask("askV0", BADGE, "v_0 = ?", [0, 0]));
    if (part === 1) {
      // the speeds at A and C: still, fixed-length arrows (their lengths are never the answer)
      items.push(asked("vA", P(X_BALL + 3, 40 + R_BALL), [0, 1, 0], 10 * k, "|\\vec v_A| = ?"));
      if (t >= 3 - 1e-9) items.push(asked("vC", P(X_BALL + 3, 25 + R_BALL), [0, -1, 0], 10 * k, "|\\vec v_C| = ?"));
    }
    if (part === 2) {
      items.push(ask("askAa", P(X_BALL + 4, 40 + R_BALL), "\\vec a_A = ?", [40, 0]));
      if (t >= 1 - 1e-9) items.push(ask("askAb", P(X_BALL + 4, 45 + R_BALL), "\\vec a_B = ?", [40, -14]));
    }
    if (part === 3) {
      // the displacement from the throw to the landing, once the ball is down; the time is the whole flight
      if (t >= m.events.D - 1e-9) items.push(...measure("dy", P(X_BALL + 7, 40 + R_BALL), P(X_BALL + 7, 0.2), "\\Delta y", [26, 0]));
      items.push(ask("askVbar", BADGE, "\\bar v = ?", [0, 0]));
    }
    if (part === 4) items.push(ask("askVt", BADGE, "v(t) = ?", [0, 0]));
    if (part === 5) {
      // the brief sideways push at C (the question's data, no size), and what is asked
      if (t >= 3 - 1e-9) items.push({ kind: "arrow", id: "F", from: P(X_BALL + R_BALL, 25 + R_BALL), vec: [6 * k, 0, 0], tone: "force", fixed: true, label: tex("\\vec F", "force") });
      items.push(ask("askY", BADGE, "y(t)\\;?", [0, 0]));
    }
    return items;
  },
  parts: [
    {
      caption: "הגרף בצד הוא הכלי שלכם: מצאו בו את הרגע שבו הכדור בשיא. מה ידוע לכם על המהירות ברגע הזה, ואיך זה עוזר לחזור אחורה עד רגע הזריקה?",
      panel: panel([{ heb: "גודל המהירות ההתחלתית:", tex: "v_0 = ?" }], [LEG.v, LEG.g]),
    },
    {
      caption: "השוו בגרף את הגובה של A ואת הגובה של C. כשאין התנגדות אוויר, מה קובע את גודל המהירות של הכדור בכל גובה, בדרך למעלה ובדרך למטה?",
      panel: panel([{ heb: "האם גודל המהירות ב-C קטן מגודל המהירות ב-A, גדול ממנו או שווה לו?" }], [LEG.vAC, LEG.g]),
    },
    {
      caption: "מהירות אפס ותאוצה אפס הן לא אותו דבר. אל תסתכלו רק על המהירות: בדקו מי פועל על הכדור ב-A ומי פועל עליו ב-B. האם משהו השתנה?",
      panel: panel([{ heb: "האם התאוצה ב-B זהה לתאוצה ב-A, בגודל ובכיוון?" }], []),
    },
    {
      continuous: true,
      caption: "עצרו שנייה: מהירות ממוצעת היא לא ממוצע של מהירויות. מה שחשוב כאן זה רק מאיפה הכדור יצא, איפה הוא נחת, וכמה זמן זה לקח. הקו הכתום מראה את ההעתק.",
      panel: panel([{ heb: "המהירות הממוצעת מהזריקה ועד הפגיעה בקרקע (גודל וכיוון):", tex: "\\bar v = ?" }], [LEG.v, LEG.g]),
    },
    {
      continuous: true,
      caption: "עקבו אחרי חץ המהירות: מתי הוא מתקצר, מתי הוא נעלם ומתי הוא מתהפך? כל רגע כזה הוא נקודה חשובה בגרף מהירות-זמן. ושימו לב לכיוון החיובי: חץ כלפי מטה הוא מתחת לציר.",
      panel: panel([{ heb: "גרף המהירות לפי הזמן, עם הנקודות", tex: "a,\\ b,\\ c,\\ d", then: "" }], [LEG.v, LEG.g]),
      note: SKETCH_NOTE,
    },
    {
      to: () => 3,
      caption: "טריק קבוע לתנועה בשני כיוונים: מפרקים אותה לשני צירים שלא משפיעים זה על זה. המכה הייתה הצידה, אז מה היא יכולה לשנות בתנועה למעלה ולמטה?",
      panel: panel([{ heb: "האם הגרף", tex: "y(t)", then: "ישתנה בגלל הכוח האופקי?" }], [LEG.v, LEG.g, LEG.F]),
    },
  ],
};

// only the arrows each part is about (owner, 2026-12-21)
relevantOnly(scene, { 2: ["v"] });
