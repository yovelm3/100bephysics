import { spec as base } from "../../animations/q/bagrut-2024-q3";
import type { Item, Legend3, Panel3, Pick3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, heb, tex } from "./_kit";

/**
 * 2024 q3 in 3D (batch 5): an amusement-park ride: a vertical steel axis OO', at its top a horizontal arm AO 3 m long
 * that turns with it, and from its end A a 1 m string with a small 2 kg body. The ride turns at a steady rate and the
 * string leans 30° from the vertical, so the body goes round a horizontal circle of radius 3 + 1·sin 30° = 3.5 m around
 * the axis (not around A). Every place is the verified model's (`base.formula()`, a uniform circle at the rate the
 * question's data give): the body at the model's (x, y) in the horizontal plane (world x and −z), 1·cos 30° below the
 * arm; A on the arm, always on the body's radius.
 * Rule 2 (documented enlargement): the body is drawn as a ball 64 cm across (the question calls it small), so it reads
 * on a phone in the picture of the whole 7 m circle; its center is the model's point.
 * Arrows: א asks which force diagram is right, so it shows no force (the question's four diagrams are in the side
 * panel). The tension is asked (ב, ג, ה): exact direction along the string, fixed length. The weight is data (20 N): in
 * proportion. The speed gives f away (ד), so the velocity has a fixed length in every part. ג compares with the ride at
 * rest: a see-through copy hangs straight down under A. Text never moves: the arrows carry no labels (the legend names
 * them); O and O' are fixed; every badge stands still.
 */
const k = 1, H = 3, ARM = 3, L = 1, AL = Math.PI / 6, R = ARM + L * Math.sin(AL), DROP = L * Math.cos(AL), BALL = 0.32;
/** The model's point (x, y) in the horizontal plane, in the world: y up, the model's y toward −z. */
export const ballAt = (x: number, y: number): V3 => [x, H - DROP, -y];
const armEnd = (x: number, y: number): V3 => { const r = Math.hypot(x, y); return [(ARM * x) / r, H, (-ARM * y) / r]; };

/** The question's four force diagrams (svg units, the figure's own lengths), mapped into the panel's 100 × 100 box. */
const box = (x: number, y: number, x0: number): [number, number] => [50 + (x - x0) * 0.9, 50 - (y - 380) * 0.9];
const DIAG: [number, [number, number][]][] = [
  [510, [[475, 319.4], [510, 412]]],
  [370, [[351.5, 348], [370, 412]]],
  [230, [[211.5, 348], [230, 412], [200, 380]]],
  [90, [[55, 319.4], [90, 412], [60, 380]]],
];
const PICKS: Pick3[] = DIAG.map(([x0, tips], i) => ({ title: `תרשים ${i + 1}`, dots: [{ at: box(x0, 380, x0) }], arrows: tips.map(([x, y]) => ({ from: box(x0, 380, x0), to: box(x, y, x0) })) }));

const given: Row3[] = [
  { heb: "המוט האופקי:", tex: "a = 3\\,\\text{m}", then: "והחוט:" },
  { tex: "\\ell = 1\\,\\text{m},\\ m = 2\\,\\text{kg}" },
  { heb: "המתקן מסתובב בתדירות קבועה, והחוט נוטה מהאנך בזווית", tex: "\\alpha = 30^\\circ" },
];
const givenE: Row3[] = [...given, { heb: "המתיחות המרבית שהחוט יכול לשאת:", tex: "45\\,\\text{N}" }];
const LEG: Legend3[] = [
  { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (האורך לא מראה את הגודל)" },
];
const LEG_F: Legend3[] = [
  { tone: "ask", tex: "\\vec T", heb: "המתיחות בחוט (האורך לא מראה את הגודל)" },
  { tone: "weight", tex: "m\\vec g", heb: "כוח הכובד" },
  ...LEG,
];
const panel = (gv: Row3[], q: Row3[], legend = LEG_F, more?: Partial<Panel3>): Panel3 => ({ given: gv, asked: q, legend, ...more });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "fair" },
  base,
  k,
  // 20 N → 1.2 m: the weight in proportion
  scale: { force: 0.06 },
  views: {
    flat: { target: [0, 2.1, 0], dir: [0, 0, 1], span: [8.4, 3.8] },
    persp: { target: [0, 2.1, 0], dir: [0.15, 0.1, 1], span: [8.4, 4.6] },
  },
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, 0], size: [30, 30], rough: true },
    { kind: "box", id: "axis", at: [0, (H + 0.25) / 2, 0], size: [0.16, H + 0.25, 0.16], tone: "soft", look: "steel" },
    { kind: "box", id: "base", at: [0, 0.08, 0], size: [0.9, 0.16, 0.9], tone: "soft", look: "steel" },
    { kind: "label", id: "O", at: [0, H + 0.25, 0], label: tex("O", "data"), offsetPx: [16, -8] },
    { kind: "label", id: "O2", at: [0, 0.16, 0], label: tex("O'", "data"), offsetPx: [22, 10] },
    // the body's horizontal circle around the axis, faint and dashed (the path's own circle)
    { kind: "line", id: "orbit", tone: "line", dashed: true, pts: Array.from({ length: 121 }, (_, i): V3 => [R * Math.cos((i * Math.PI) / 60), H - DROP, R * Math.sin((i * Math.PI) / 60)]) },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, C = ballAt(b.x, b.y), A = armEnd(b.x, b.y);
    const down: V3 = [A[0] - C[0], A[1] - C[1], A[2] - C[2]];
    const items: Item[] = compact([
      // the arm: a steel bar from the axis to A, turning with the body (on its radius)
      { kind: "box", id: "arm", at: [A[0] / 2, H, A[2] / 2], size: [ARM, 0.14, 0.14], rotY: Math.atan2(b.y, b.x), tone: "soft", look: "steel" },
      { kind: "line", id: "string", pts: [A, C], tone: "soft", width: 2 },
      { kind: "sphere", id: "ball", at: C, r: BALL, tone: "body", look: "ball" },
      asked("v", [C[0], C[1] + BALL + 0.12, C[2]], [b.vx, 0, -b.vy], 1.5, undefined, "vel"),
      part >= 1 && asked("T", C, down, 1.5, undefined, part === 3 ? "contact" : "ask"),
      part >= 1 && exact(scene, "mg", C, [0, -20, 0], "force", "weight"),
    ]);
    if (part === 2) {
      // the ride at rest: the body would hang straight down under A, see-through (the question's comparison)
      items.push({ kind: "line", id: "restString", pts: [A, [A[0], H - L, A[2]]], tone: "soft", width: 1.5, dashed: true });
      items.push({ kind: "sphere", id: "restBall", at: [A[0], H - L, A[2]], r: BALL, tone: "soft", look: "ball", opacity: 0.35 });
    }
    const BADGE: V3 = [-3.2, H + 0.7, 0];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: heb("איזה תרשים כוחות?", "ask"), offsetPx: [0, 0] });
    if (part === 1) items.push(ask("ask", BADGE, "T = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "T_0 \\;?\\; T", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "f = ?", [0, 0]));
    if (part === 4) items.push(ask("ask", BADGE, "f_{max} = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "על הגוף פועלים רק כוחות של מי שנוגע בו, ועוד הכובד. מי נוגע בו? רק החוט. כוח שמסובב את הגוף הוא לא כוח נוסף, אלא מה שיוצא מהכוחות האלה.",
      panel: panel(given, [{ heb: "איזה מהתרשימים 1 עד 4 מתאר את הכוחות על הגוף?" }], LEG, { picks: PICKS }),
    },
    {
      continuous: true,
      caption: "הגוף לא עולה ולא יורד, אז בכיוון האנכי הכוחות מתאזנים. מה צריך להיות הרכיב האנכי של המתיחות?",
      panel: panel(given, [{ heb: "המתיחות בחוט בזמן הסיבוב:", tex: "T = ?" }]),
    },
    {
      continuous: true,
      caption: "כשהמתקן עומד, החוט תלוי ישר למטה (הגוף השקוף). מי מחזיק את הגוף אז, ומי צריך גם לסובב אותו כשהמתקן מסתובב?",
      panel: panel(given, [{ heb: "המתיחות כשהמתקן עומד: גדולה, קטנה או שווה לזו שבסעיף ב?" }]),
    },
    {
      continuous: true,
      caption: "הרכיב האופקי של המתיחות מכוון אל הציר, והוא הכוח הצנטרי. שימו לב: רדיוס המעגל הוא מהציר ועד הגוף, ולא אורך החוט.",
      panel: panel(given, [{ heb: "תדירות הסיבוב:", tex: "f = ?" }]),
    },
    {
      continuous: true,
      caption: "ככל שמסובבים מהר יותר, החוט נוטה יותר והמתיחות גדלה. ברגע הקריטי המתיחות היא בדיוק המרבית: איזו זווית יוצאת, ומה רדיוס המעגל אז?",
      panel: panel(givenE, [{ heb: "תדירות הסיבוב המרבית בלי שהחוט ייקרע:", tex: "f_{max} = ?" }]),
    },
  ],
};
