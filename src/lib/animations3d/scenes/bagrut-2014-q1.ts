import { spec as base } from "../../animations/q/bagrut-2014-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { aboveGround, ask, compact, exact, heb, measure } from "./_kit";

/**
 * 2014 q1 in 3D (batch 6): a skydiver jumps from a plane at t = 0, falls, opens the parachute at 20 s and lands at 55 s.
 * Every height is the verified model's (`base.formula()`, the 2D spec's velocity graph: the speed grows toward 50 m/s,
 * drops to about 4 m/s once the parachute opens, and stays there to the landing). The model's point is the jumper's
 * feet, so at the landing the feet are on the ground.
 * Rule 2 (documented enlargement): on a fall of about 1 km a person is a speck, so the jumper is drawn 100 m tall and the
 * canopy in proportion to him (the question gives no sizes); the feet are exactly at the model's height. The canopy
 * opens over the model's own opening time (from 20 s, until the speed has dropped, at 21.2 s).
 * Arrows: the speed is the question's graph (data), so the velocity is in proportion and grows or shrinks with the
 * fall (`growing`). No force arrow in any part: ה asks how each force changes and ו asks the largest and the smallest
 * net force, so their lengths would be the answers. Text never moves: the arrow carries no label (the legend names it),
 * the badges stand still, and the measure of ג appears in place at 20 s.
 */
const k = 0.01, JUMPER = 100, CANOPY = 80;
const M0 = base.formula(), H = M0.state(0).b.x;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
/** The jumper's feet: the model's point. */
export const feetAt = (y: number): V3 => P(0, y);
/** How far the canopy is open at time t: from 20 s to 21.2 s, the model's opening. */
export const openAt = (t: number) => Math.min(1, Math.max(0, (t - 20) / 1.2));

/** The question's graph: the speed against the time, from the verified model (rounded to two decimals). */
const ts = [...Array.from({ length: 41 }, (_, i) => i * 0.5), 20.3, 20.6, 20.9, 21.2, 21.5, 22, 22.5, 23, 24, 25, 30, 35, 40, 45, 50, 55];
const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 58, ticks: [10, 20, 30, 40, 50] },
  y: { label: "v\\,(\\text{m/s})", min: 0, max: 60, ticks: [10, 20, 30, 40, 50, 60] },
  lines: [{ pts: ts.map((t) => [t, Math.round(-M0.state(t).b.vx * 100) / 100] as [number, number]), tone: "body", name: "הצנחן" }],
  title: "הגרף בשאלה:",
};
const given: Row3[] = [
  { heb: "הצנחן קופץ ממטוס ברגע", tex: "t = 0", then: "ובמהלך הנפילה פותח את המצנח." },
  { heb: "הגרף: גודל הרכיב האנכי של המהירות כפונקציה של הזמן." },
  { heb: "על הצנחן פועלים כוח הכובד וכוח התנגדות האוויר." },
];
const givenF: Row3[] = [...given, { heb: "מסת הצנחן:", tex: "m = 80\\,\\text{kg}" }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של הצנחן, מתחת לרגליים" }];
const panel = (gv: Row3[], q: Row3[]): Panel3 => ({ given: gv, asked: q, legend: LEG, graph: GRAPH });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 50 m/s → 1.5 units (150 m beside a 60 m jumper)
  scale: { vel: 0.03 },
  axis: { dir: [0, -1, 0] },
  growing: ["v"],
  // each part frames its own stretch of the fall (ד the first seconds, ו the whole fall to the field)
  unframed: ["spot"],
  // the graph's axes print 10 to 50 on the time and 10 to 60 on the speed
  allowNumbers: ["10", "30", "40", "50", "60"],
  views: {
    flat: { target: P(0, H / 2), dir: [0, 0, 1], span: [4, H * k * 1.1] },
    persp: { target: P(0, H / 2), dir: [0.12, 0.06, 1], span: [4, H * k * 1.1] },
  },
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, -2], size: [1200, 1200], rough: true },
    // the landing spot: a pin on the field under the jump
    { kind: "pin", id: "spot", at: P(0, 0, 40), h: 25 * k, tone: "data" },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, feet = feetAt(b.x), v = -b.vx, open = openAt(t);
    const items: Item[] = compact([
      { kind: "actor", id: "jumper", at: feet, facing: 1, height: JUMPER * k, pose: open > 0 ? "reach" : "fall", hands: open > 0 ? [P(-13, b.x + 1.1 * JUMPER), P(13, b.x + 1.1 * JUMPER)] : undefined, character: "jumper" },
      open > 0 && { kind: "canopy", id: "canopy", at: P(0, b.x + JUMPER * 0.82), r: CANOPY * k, open },
      v > 1e-3 && aboveGround(exact(scene, "v", P(0, b.x), [0, -v, 0], "vel", "vel"), 0.02),
    ]);
    // ג: the fall from the jump to the opening of the parachute, at 20 s (its length is what the part asks about)
    if (part === 2 && t >= 20 - 1e-9) items.push(...measure("h", P(-90, H), P(-90, m.state(20).b.x), "h = ?", [-34, 0]));
    const BADGE = P(190, part === 3 ? H - 30 : part === 1 ? m.state(17).b.x : H * 0.6);
    const Q: [string, boolean, boolean][] = [
      ["מה קורה למהירות ולתאוצה?", true, true],
      ["למה המהירות קטנה פתאום?", true, t >= 20 - 1e-9],
      ["", false, false],
      ["a = ?", false, true],
      ["איך משתנה כל אחד מהכוחות?", true, true],
      ["\\Sigma F_{\\max} = ?\\quad \\Sigma F_{\\min} = ?", false, true],
    ];
    const [q, hebrew, show] = Q[part];
    if (show) items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "בהתחלה המהירות גדלה מהר, ואחר כך פחות ופחות, עד שהיא כבר לא משתנה. מה זה אומר על התאוצה בכל שלב?",
      panel: panel(given, [{ heb: "תארו במילים את התנועה מ-", tex: "t = 0", then: "ועד 20 שניות: המהירות והתאוצה." }]),
    },
    {
      caption: "בדיוק ברגע 20 שניות משהו נפתח מעל הצנחן. מה זה עושה להתנגדות האוויר?",
      panel: panel(given, [{ heb: "מה הסיבה לירידה הפתאומית במהירות בין 20 ל-25 שניות?" }]),
    },
    {
      caption: "בגרף מהירות לפי זמן, הדרך שעובר הגוף מסתתרת בשטח. איזה שטח מתאים לנפילה עד שנפתח המצנח?",
      panel: panel(given, [{ heb: "איך מחשבים מהגרף את המרחק האנכי עד פתיחת המצנח? (אין צורך לחשב)" }]),
    },
    {
      caption: "ממש אחרי הקפיצה הצנחן עדיין איטי, ולאוויר כמעט אין השפעה. מה השיפוע של הגרף בשניות הראשונות?",
      panel: panel(given, [{ heb: "הראו בעזרת הגרף שתאוצת הנפילה החופשית בגובה הקפיצה היא בערך", tex: "10\\,\\text{m/s}^2" }]),
    },
    {
      caption: "כוח הכובד תלוי במסה ובגובה, והתנגדות האוויר גדלה עם המהירות. מה קורה למהירות עד 20 שניות?",
      panel: panel(given, [{ heb: "לכל אחד מהכוחות: האם הוא גדל, קטן או נשאר קבוע מ-", tex: "t = 0", then: "ועד 20 שניות?" }]),
    },
    {
      caption: "הכוח השקול הוא המסה כפול התאוצה, והתאוצה היא השיפוע של הגרף. איפה הגרף הכי תלול, ואיפה הוא שטוח?",
      panel: panel(givenF, [{ heb: "הגודל המרבי והגודל המזערי של הכוח השקול, מ-", tex: "t = 0", then: "ועד 55 שניות:" }, { tex: "\\Sigma F_{\\max} = ?\\quad \\Sigma F_{\\min} = ?" }]),
    },
  ],
};
