import { spec as base } from "../../animations/q/bagrut-2022-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { SKETCH_NOTE, ask, compact, exact, tex, asked, cornerPose } from "./_kit";

/**
 * 2022 q4 in 3D (batch 8), in a lab: a track ABCD on the floor, a wall at D. The verified story (`base.formula()`): the
 * body is released from rest at h₀ on the smooth slope (the question draws a curve; the model uses a straight slope at
 * 40°, since on a smooth track only the height matters), crosses the rough BC (ℓ = 0.25 m, μ from the trend line), the
 * smooth CD, hits the wall elastically at D, comes back over BC and up the slope to h₁.
 * The model's point of the body on the slope is the middle of its bottom face (drawn half its size off the slope, turned
 * with it); on the level part the body's middle is over the model's x. The wall's face stands half a body beyond D, so
 * the body touches it exactly when its middle is at D.
 * Rule 2: the body is drawn 12 cm (the question gives no size).
 * Arrows: no speed is asked, so the velocity is in proportion, growing and shrinking with the motion. א asks the force
 * diagram on BC: no forces anywhere. ו (the coated wall, h₁′ < h₁) is outside the model: a still picture at the hit.
 * Text never moves: the arrow carries no label (the legend names it), the points' names and the badges stand still.
 */
const k = 1, th = (40 * Math.PI) / 180, h0 = 1.4914, l = 0.25, xD = 0.85, S = 0.12;
const L0 = h0 / Math.sin(th), XA = -L0 * Math.cos(th);
type S2 = { x: number; y: number };
/** The body's middle: on the slope half its size off it, turned with it; on the level part half its size above it. */
export const bodyAt = (b: S2): { at: V3; rot: number } => {
  const p = cornerPose([0, 0, 0], b.x < 0 ? b.x / Math.cos(th) : b.x, S, -th, 0);
  return { at: p.center, rot: p.tilt };
};
const TD = base.formula().events["a.D"];

const TABLE: Row3 = { table: { rows: [
  { head: "n", cells: ["1", "2", "3", "4", "5"] },
  { head: "h_n\\,(\\text{m})", cells: ["1.30", "1.12", "0.88", "0.73", "0.53"] },
] } };
const EMPTY: Graph3 = { x: { label: "n", max: 1 }, y: { label: "h_n\\,(\\text{m})", min: 0, max: 1 }, lines: [], title: "מערכת צירים לשרטוט" };
const given: Row3[] = [
  { heb: "המסילה ABCD מחוברת לקיר ב-D. הקטעים AB ו-CD חלקים." },
  { heb: "הקטע האופקי BC באורך", tex: "\\ell", then: ", ומקדם החיכוך בו" },
  { tex: "\\mu", then: ". הגוף משוחרר ממנוחה מגובה" },
  { tex: "h_0", then: ", מתנגש בקיר התנגשות אלסטית וחוזר עד הגובה" },
  { tex: "h_1", then: "." },
];
const givenC: Row3[] = [...given, { heb: "הגוף ממשיך הלוך ושוב. הגבהים המרביים", tex: "h_n", then: "שנמדדו:" }, TABLE];
const givenE: Row3[] = [...givenC, { tex: "\\ell = 0.25\\,\\text{m}" }];
const givenF: Row3[] = [...given, { heb: "בניסוי נוסף ציפו את הקיר בחומר מסוים. הגובה", tex: "h_1'", then: "קטן מ-" }, { tex: "h_1", then: "." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מעליו)" }];
const FRICTION = [1, 2, 6];
const LEG_F: Partial<Panel3> = { legend: [...LEG, { tone: "force", tex: "\\vec f_k", heb: "כוח החיכוך, נגד התנועה (האורך לא מראה את הגודל)" }] };
const panel = (gv: Row3[], q: Row3[], extra: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend: LEG, ...extra });

const VIEWS: Scene3D["views"] = {
  flat: { target: [-0.45, 0.78, 0], dir: [0, 0, 1], span: [2.9, 1.75] },
  persp: { target: [-0.45, 0.78, 0], dir: [0.1, 0.06, 1], span: [2.9, 1.75] },
};

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 5.5 m/s → 0.44 m: in proportion
  scale: { vel: 0.08 },
  growing: ["v"],
  framed: ["track", "wall"],
  views: VIEWS,
  allowNumbers: ["1", "2", "3", "4", "5", "1.30", "1.12", "0.88", "0.73", "0.53", "0.25"],
  setting: () => [
    { kind: "ground", id: "floor", y: -0.03, center: [-0.4, 0], size: [5, 3], rough: false },
    { kind: "track", id: "track", pts: [[XA - 0.08 * Math.cos(th), h0 + 0.08 * Math.sin(th), 0], [0, 0, 0], [xD + S / 2, 0, 0]], width: 0.22, smooth: true, floorY: -0.03 },
    // the rough BC: a strip of coarse surface on the track
    { kind: "box", id: "rough", at: [l / 2, 0.002, 0], size: [l, 0.004, 0.22], tone: "soft", look: "asphalt" },
    { kind: "box", id: "wall", at: [xD + S / 2 + 0.03, 0.3, 0], size: [0.06, 0.66, 0.4], tone: "line", look: "steel" },
    { kind: "label", id: "nA", at: [XA, h0, 0], label: tex("A", "data"), offsetPx: [-18, -8] },
    { kind: "label", id: "nB", at: [0, 0, 0.14], label: tex("B", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nC", at: [l, 0, 0.14], label: tex("C", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nD", at: [xD, 0, 0.14], label: tex("D", "data"), offsetPx: [0, 16] },
    { kind: "dim", id: "h0", from: [XA - 0.2, 0.005, 0], to: [XA - 0.2, h0, 0], text: "h_0" },
    { kind: "dim", id: "ell", from: [0, 0.01, 0.16], to: [l, 0.01, 0.16], text: "\\ell" },
  ],
  frame: (m, t, part) => {
    const tt = part === 7 ? TD : t, b = m.state(tt)["a.b"], { at, rot } = bodyAt(b), sp = Math.hypot(b.vx, b.vy);
    const top = m.events["a.top"], h1 = m.values["a.h1"];
    const items: Item[] = compact([
      { kind: "box", id: "body", at, size: [S, S, S], rotZ: rot, tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      part !== 7 && sp > 1e-6 && exact(scene, "v", [at[0], at[1] + S / 2 + 0.1, 0], [b.vx, b.vy, 0], "vel", "vel"),
      // the parts about the friction (owner, 2026-12-28): it stands out in crimson along BC, against the motion
      FRICTION.includes(part) && b.x > 1e-6 && b.x < l - 1e-6 && sp > 1e-6 && asked("f", [at[0] - (Math.sign(b.vx) * S) / 2, 0.02, S / 2 + 0.02], [-Math.sign(b.vx), 0, 0], 0.2, undefined, "force"),
      // the height it comes back to (a symbol of the question, no number), once it gets there
      part >= 1 && part <= 6 && t >= top - 1e-9 && { kind: "line", id: "h1", pts: [[XA - 0.2, h1, 0], [0.3, h1, 0]], tone: "line", dashed: true },
      part >= 1 && part <= 6 && t >= top - 1e-9 && { kind: "label", id: "nh1", at: [0.3, h1, 0], label: tex("h_1", "data"), offsetPx: [16, 0] },
    ]);
    const BADGE: V3 = [0.4, 1.35, 0];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות על הגוף ב-BC?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1) items.push(ask("ask", BADGE, "W_f = ?", [0, 0]), { kind: "line", id: "bc", pts: [[0, 0.006, 0.12], [l, 0.006, 0.12]], tone: "ask", width: 3 });
    if (part === 2) items.push(ask("ask", BADGE, "h_n(n) = ?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "h_n\\ \\text{vs}\\ n", [0, 0]));
    if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "קו המגמה?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 5) items.push(ask("ask", BADGE, "h_0 = ?", [0, 0]));
    if (part === 6) items.push(ask("ask", BADGE, "\\mu = ?", [0, 0]));
    if (part === 7) items.push(ask("ask", [xD + S / 2, 0.5, 0], "W_N\\;?", [-40, 0]));
    return items;
  },
  parts: [
    {
      caption: "על הקטע BC הגוף נוגע במסילה מחוספסת. מי נוגע בו, ומי מושך אותו מרחוק? לאיזה כיוון פועל החיכוך כשהגוף נע ימינה?",
      panel: panel(given, [{ heb: "תרשים הכוחות על הגוף בקטע BC, בדרך מ-B ל-C, עם השם של כל כוח." }]),
    },
    {
      stress: "חיכוך",
      caption: "שימו לב כמה פעמים הגוף עובר את הקטע המחוספס עד שהוא מגיע ל-h₁. בכל מעבר החיכוך עושה עבודה.",
      panel: panel(given, [{ heb: "ביטוי לעבודת החיכוך מגובה", tex: "h_0", then: "ועד" }, { tex: "h_1", then: ", לפי" }, { tex: "m,\\ \\ell,\\ \\mu" }], LEG_F),
    },
    {
      stress: "חיכוך",
      caption: "בכל הלוך ושוב הגוף מאבד אותה כמות אנרגיה, בגלל החיכוך. אם הגובה יורד באותה כמות בכל פעם, איך נראה הגובה אחרי n פעמים?",
      panel: panel(givenC, [{ heb: "ביטוי לגובה", tex: "h_n", then: "לפי" }, { tex: "n", then: ", עם הפרמטרים" }, { tex: "h_0,\\ \\ell,\\ \\mu" }], LEG_F),
    },
    {
      continuous: true,
      caption: "כל שורה בטבלה היא נקודה אחת: מספר המדידה על ציר אחד, והגובה על הציר השני.",
      note: SKETCH_NOTE,
      panel: panel(givenC, [{ heb: "דיאגרמת פיזור של", tex: "h_n", then: "כפונקציה של" }, { tex: "n", then: "." }], { drawOn: EMPTY }),
    },
    {
      continuous: true,
      caption: "קו מגמה עובר הכי קרוב לכל הנקודות יחד. חלק מהן מעליו וחלק מתחתיו.",
      panel: panel(givenC, [{ heb: "הוסיפו לדיאגרמה את הישר המתאים לה ביותר (קו מגמה)." }]),
    },
    {
      continuous: true,
      caption: "הגובה ההתחלתי הוא הגובה לפני שהחיכוך עשה משהו, כלומר כש-n הוא אפס. איפה זה על הגרף שלכם?",
      panel: panel(givenE, [{ heb: "בעזרת הגרף, הגובה ההתחלתי:", tex: "h_0 = ?" }]),
    },
    {
      stress: "חיכוך",
      continuous: true,
      caption: "השוו את הביטוי מסעיף ג למשוואת ישר. איזה חלק בביטוי הוא השיפוע? ממנו אפשר לחלץ את מקדם החיכוך μ.",
      panel: panel(givenE, [{ heb: "בעזרת הגרף, מקדם החיכוך:", tex: "\\mu = ?" }], LEG_F),
    },
    {
      still: TD, follow: false,
      caption: "אם הגוף חוזר נמוך יותר, הוא איבד אנרגיה בדרך. מלבד החיכוך, מה עוד השתנה בניסוי? מה זה אומר על העבודה של הקיר?",
      note: "בניסוי הנוסף הקיר מצופה. ההנפשה מראה את רגע הפגיעה בקיר, בלי התנועה של הניסוי הנוסף.",
      panel: panel(givenF, [{ heb: "העבודה של הכוח הנורמלי של הקיר בהתנגשות בניסוי הנוסף: חיובית, שלילית או אפס?" }], { legend: [] }),
    },
  ],
};
