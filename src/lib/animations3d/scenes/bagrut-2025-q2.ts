import { spec as base } from "../../animations/q/bagrut-2025-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, tex, moving } from "./_kit";

/**
 * 2025 q2 in 3D (batch 3): a small block on a plank whose angle can be changed, in a lab. א–ג2: the block at rest (still
 * pictures; the angles α₀, α₁, α₂ are letters in the question, drawn at the one verified geometry, 22°, and named in
 * each part). ד: at α₃ = 22° (μk = 0.24) it slides from h = 0.3 m to the bottom: every place is the verified model's
 * (`base.formula()`, x the distance down the plank from the start). ה (pushed up first, then down) is shown with the
 * same slide down, the downward half the model covers, as in 2D.
 * The model's point is the middle of the block's face on the plank; the plank runs a little above the start, so the
 * block never sits on its edge. Real size: a 10 cm block (the question gives none).
 * Arrows: א asks to draw the forces, so none there. ב, ג1, ג2 come after it and show the forces with fixed lengths (no
 * size is given); in ב the static friction, which ב asks about, is orange. The speed at the bottom is asked (ד), so the
 * velocity has a fixed length; ה asks about the accelerations, so none is drawn. Text never moves: the arrows carry no
 * labels (the legend names them), the angle's name and every badge stand still.
 */
const k = 1, g = 10, al = (22 * Math.PI) / 180, sn = Math.sin(al), cs = Math.cos(al), h = 0.3, L = h / sn;
export const SIZE = 0.1;
const EXTRA = 0.12;
/** The plank: down to the right, from a little above the start to the floor. */
const along: V3 = [cs, -sn, 0], normal: V3 = [sn, cs, 0];
const onPlank = (x: number): V3 => [x * cs, h - x * sn, 0];
export const blockCenter = (x: number): V3 => add(onPlank(x), mul(normal, SIZE / 2));
const BOTTOM = onPlank(L);
/** The resting place of א–ג2 (as in 2D: a little down the plank). */
const REST = 0.06;

const given: Row3[] = [
  { heb: "גוף קטן במסה", tex: "m", then: "על מישור משופע שאפשר לשנות את הזווית שלו, בגובה h." },
  { heb: "מקדמי החיכוך:", tex: "\\mu_s,\\ \\mu_k" },
];
const givenD: Row3[] = [
  ...given,
  { heb: "בסעיף ד:", tex: "\\mu_k = 0.24,\\ \\alpha_3 = 22^\\circ,\\ h = 0.3\\,\\text{m}" },
];
const LEG = {
  w: { tone: "weight", tex: "m\\vec g", heb: "כוח הכובד" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח הנורמלי" } as Legend3,
  f: { tone: "contact", tex: "\\vec f_s", heb: "כוח החיכוך הסטטי" } as Legend3,
  fAsk: { tone: "ask", tex: "\\vec f_s", heb: "כוח החיכוך הסטטי (מה ששואלים)" } as Legend3,
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" } as Legend3,
};
const NOTE_FIXED = "כל החצים באורך קבוע: השאלה לא נותנת את גודל הכוחות.";
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });
const ANGLE = ["\\alpha_0", "\\alpha_1 < \\alpha_0", "\\alpha_2", "\\alpha_2", "\\alpha_3", "\\alpha"];

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  // ג1: "on the verge" means the sum of the forces is zero (a definition, not a computed value)
  allowNumbers: ["0"],
  views: {
    flat: { target: [0.4, 0.2, 0], dir: [0, 0, 1], span: [1.1, 0.65] },
    persp: { target: [0.4, 0.2, 0], dir: [0.1, 0.05, 1], span: [1.1, 0.65] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0.4, 0], size: [3, 2], rough: false },
    { kind: "track", id: "plank", pts: [onPlank(-EXTRA), BOTTOM, add(BOTTOM, [0.18, 0, 0])], width: 0.22, smooth: false, floorY: 0 },
  ],
  frame: (m, t, part) => {
    const x = part >= 4 ? m.state(t).b.x : REST, v = part >= 4 ? m.state(t).b.vx : 0;
    const c = blockCenter(x), face = onPlank(x);
    const forces = part >= 1 && part <= 3;
    const items: Item[] = compact([
      { kind: "box", id: "block", at: c, size: [SIZE, SIZE, SIZE], rotZ: -al, tone: "body", look: "wood", label: { tex: "m", tone: "text", onBody: true } },
      // after א: the forces at fixed lengths (no size is given), each from its point of action
      forces && asked("w", c, [0, -1, 0], 0.16, undefined, "weight"),
      forces && asked("N", face, normal, 0.16, undefined, "contact"),
      // friction: along the face, from the middle of the contact, just above the plank so it is not hidden in it
      forces && asked("f", add(face, mul(normal, 0.012)), mul(along, -1), 0.14, undefined, part === 1 ? "ask" : "contact"),
      part === 4 && Math.abs(v) > 1e-6 && moving(scene, m, part, ["b"], "v", add(c, mul(normal, SIZE * 0.9)), mul(along, Math.abs(v)), 0.16),
    ]);
    // the angle at the foot of the plank, named as the part names it
    items.push({ kind: "label", id: "angle", at: BOTTOM, label: tex(ANGLE[part], "data"), offsetPx: [-62, -10] });
    if (part === 4) items.push({ kind: "dim", id: "h", from: [-0.08, 0.005, 0], to: [-0.08, h, 0], text: "h", tone: "data" });
    const BADGE: V3 = [0.75, 0.42, 0];
    items.push(ask("ask", BADGE, ["\\Sigma \\vec F\\;?", "f_s\\;?", "\\Sigma F = 0\\;?", "\\alpha_2 = ?", "v = ?", "a_u,\\ a_d\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      still: 0,
      caption: "מי נוגע בגוף? רק המישור, והוא יכול לדחוף גם ניצב אליו וגם לאורכו. ועוד כוח אחד פועל תמיד, בלי מגע.",
      panel: panel(given, [{ heb: "תרשים הכוחות על הגוף, עם שם כל כוח ומי מפעיל אותו" }], []),
    },
    {
      stress: "חיכוך",
      still: 0,
      caption: "הגוף במנוחה, אז החיכוך הסטטי מאזן בדיוק את הרכיב של הכובד לאורך המישור. מה קורה לרכיב הזה כשהמישור נעשה פחות תלול?",
      panel: panel(given, [{ heb: "אחרי הקטנת הזווית: כוח החיכוך גדל, קטן או לא השתנה?" }], [LEG.w, LEG.N, LEG.fAsk]),
      note: NOTE_FIXED,
    },
    {
      still: 0,
      caption: "על סף תנועה הגוף עדיין במנוחה, אבל החיכוך הסטטי כבר בערך הגדול ביותר שלו. כתבו משוואה אחת לאורך המישור ואחת ניצב אליו.",
      panel: panel(given, [{ heb: "שתי משוואות הכוחות כשהגוף על סף תנועה" }], [LEG.w, LEG.N, LEG.f]),
      note: NOTE_FIXED,
    },
    {
      still: 0,
      caption: "בשתי המשוואות מופיעים גם הכובד וגם הנורמלי. חלקו משוואה אחת בשנייה, ותראו מה נשאר מהזווית.",
      panel: panel(given, [{ heb: "הזווית", tex: "\\alpha_2", then: "לפי נתוני השאלה" }], [LEG.w, LEG.N, LEG.f]),
      note: NOTE_FIXED,
    },
    {
      caption: "עכשיו הגוף מחליק, והחיכוך הוא קינטי. כמה דרך הוא עובר לאורך המישור מגובה h? מצאו את התאוצה, ואז את המהירות בתחתית.",
      panel: panel(givenD, [{ heb: "גודל המהירות בתחתית המישור:", tex: "v = ?" }], [LEG.v]),
    },
    {
      caption: "בעלייה החיכוך פונה במורד המישור, כמו רכיב הכובד. בירידה הוא פונה במעלה המישור, נגד רכיב הכובד. מתי התאוצה גדולה יותר?",
      panel: panel(given, [{ heb: "איזה מהתרשימים 1 עד 3 מתאר נכון את גודל התאוצה בעלייה ובירידה?" }], []),
    },
  ],
};
