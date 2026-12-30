import { spec as base } from "../../animations/q/bagrut-2013-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { SKETCH_NOTE, ask, compact, exact, heb, moving } from "./_kit";

/**
 * 2013 q2 in 3D (batch 6): a body is let go from rest at the top of a tall tower and falls with air friction f = kV²
 * (k = 0.25 kg/m, m = 10 kg in ד), so its speed creeps up toward a steady value. Every height is the verified model's
 * (`base.formula()`: V = V_T·tanh(gt/V_T), checked against a step-by-step simulation). The question gives no height for
 * the tower; the 2D spec draws 100 m, and so does this scene. The model's point is the bottom of the ball, so it starts
 * level with the roof and lands on the ground.
 * Rule 2 (documented enlargement): the ball is drawn 4 m across (no size in the question) so it shows on a phone beside
 * a 100 m tower; its bottom is the model's point.
 * Arrows: the steady speed is asked (ד), so the velocity has a fixed length in every part. The forces are drawn in
 * proportion (mg = 100 N, f = kV² from the model) where the question gives them, from where they act: the weight from
 * the ball's middle, the air's push from its top. ג asks the student to draw the force diagram: no force arrows there.
 * The velocity starts at the ball and points down (ג); beside the forces it stands next to the ball, so both are seen.
 * Text never moves: the arrows carry no labels (the legend names them), and every badge stands still.
 */
const k = 1, BALL = 2, kk = 0.25, mass = 10, g = 10;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
/** The ball's middle: its bottom is the model's height. */
export const ballAt = (y: number): V3 => P(0, y + BALL);

const EMPTY: Graph3 = { x: { label: "t", max: 1 }, y: { label: "V", min: 0, max: 1 }, lines: [], title: "מערכת צירים לשרטוט (בלי ערכים על ציר הזמן):" };
const given: Row3[] = [
  { heb: "גוף נופל ממנוחה מראש מגדל גבוה." },
  { heb: "כוח החיכוך עם האוויר:", tex: "f = kV^2" },
  { heb: "כאשר", tex: "k", then: "קבוע שתלוי בתכונות הגוף," },
  { heb: "ו-", tex: "V", then: "היא המהירות של הגוף." },
];
const givenD: Row3[] = [...given, { heb: "נתון:", tex: "k = 0.25,\\quad m = 10\\,\\text{kg}" }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של הגוף (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" }];
const LEG_F: Legend3[] = [
  ...LEG,
  { tone: "weight", tex: "m\\vec g", heb: "כוח הכובד, ממרכז הגוף" },
  { tone: "force", tex: "\\vec f", heb: "כוח החיכוך עם האוויר, מלמעלה" },
];
const panel = (gv: Row3[], q: Row3[], legend = LEG_F, more?: Partial<Panel3>): Panel3 => ({ given: gv, asked: q, legend, ...more });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "city" },
  base,
  k,
  // 100 N → 14 m (beside a 100 m tower)
  scale: { force: 0.14 },
  axis: { dir: [0, -1, 0] },
  // the tower drawn 100 m high (the 2D spec's height; the question gives none)
  allowNumbers: [],
  views: {
    flat: { target: P(-2, 52), dir: [0, 0, 1], span: [50, 112] },
    persp: { target: P(-2, 52), dir: [0.12, 0.06, 1], span: [50, 112] },
  },
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, -10], size: [160, 120], rough: true },
    { kind: "box", id: "tower", at: P(-9, 50), size: [12, 100, 12], tone: "soft", look: "building" },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, c = ballAt(b.y), V = -b.vy;
    const forces = part !== 2;
    const items: Item[] = compact([
      { kind: "sphere", id: "ball", at: c, r: BALL, tone: "body", look: "ball" },
      V > 1e-3 && moving(scene, m, part, ["b"], "v", forces ? P(6, c[1]) : P(0, b.y), [0, -V, 0], 12, { floor: 0 }),
      forces && exact(scene, "mg", c, [0, -mass * g, 0], "force", "weight"),
      forces && kk * V * V > 1 && exact(scene, "f", P(0, c[1] + BALL), [0, kk * V * V, 0], "force", "force"),
    ]);
    const BADGE = P(18, 92);
    const Q: [string, boolean][] = [
      ["[k] = ?", false],
      ["האם זו נפילה חופשית?", true],
      ["אילו כוחות פועלים על הגוף?", true],
      ["V = ?", false],
      ["V(t)\\ ?", false],
    ];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "כוח נמדד בניוטון, וניוטון הוא ק\"ג כפול מטר לשנייה בריבוע. אם f שווה ל-k כפול מהירות בריבוע, מה צריך להיות ב-k כדי שהיחידות יסתדרו?",
      panel: panel(given, [{ heb: "מה היחידות של", tex: "k", then: "?" }]),
    },
    {
      continuous: true,
      caption: "בנפילה חופשית הכוח היחיד הוא הכובד. כאן האוויר דוחף את הגוף למעלה, וככל שהוא מהיר יותר, הדחיפה גדלה.",
      panel: panel(given, [{ heb: "הגדירו נפילה חופשית. האם התנועה של הגוף הזה היא נפילה חופשית? נמקו." }]),
    },
    {
      continuous: true,
      caption: "אילו כוחות פועלים על הגוף, ולאן? מה יקרה כשכוח החיכוך יגדל עד שהוא שווה לכובד?",
      panel: panel(given, [{ heb: "שרטטו תרשים כוחות, והסבירו בעזרתו למה ייתכן שמרגע מסוים הגוף נע במהירות קבועה." }], LEG),
    },
    {
      continuous: true,
      caption: "במהירות קבועה הכוח השקול הוא אפס, כלומר החיכוך שווה לכובד. עקבו אחרי החץ של החיכוך: עד איפה הוא מגיע?",
      panel: panel(givenD, [{ heb: "מרגע מסוים הגוף נע במהירות קבועה. מה גודל המהירות הזאת?", tex: "V = ?" }]),
    },
    {
      continuous: true,
      caption: "בהתחלה רק הכובד פועל, אז הגרף מתחיל כמו בנפילה חופשית. ככל שהחיכוך גדל, השיפוע קטן. לאן הגרף שואף?",
      note: SKETCH_NOTE,
      panel: panel(given, [{ heb: "שרטטו גרף של המהירות כפונקציה של הזמן, מהשחרור ועד הפגיעה בקרקע." }], LEG_F, { drawOn: EMPTY }),
    },
  ],
};
