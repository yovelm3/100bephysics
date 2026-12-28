import { spec as base } from "../../animations/q/bagrut-2018-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, Table3, V3 } from "../types";
import { ask, compact, tex, moving } from "./_kit";

/**
 * 2018 q5 in 3D (batch 4): a cart M on a smooth surface, a spring compressed 20 cm to a wall on the left, a ruler on the
 * surface (0 to 40 cm). Let go at B₁, it stops for a moment at B₂, and swings between them. Every place is the verified
 * model's (`base.formula()`: T = 2 s, amplitude 20 cm, x from equilibrium, + to the right): the cart's middle is at
 * L₀ + x (L₀ = 0.6 m, the wall at 0, as in 2D), so the ruler reads 20 cm + x: B₁ at 0, C at 36.1 and B₂ at 40, the
 * question's figure. A photo every 0.1 s leaves a mark on the ruler, as the students' table. The cart is to scale (20 cm).
 * Arrows: the largest speed is asked (ב), so the velocity has the exact direction and a fixed length; ד1 asks to draw
 * the forces at C, ד2 the net force and ד3 when it comes back, so no force arrow anywhere. ה1–ה3 change one thing in the
 * system, which the model does not cover: they replay the question's own system with no arrows. Text never moves: no
 * labels on moving arrows (the legend names them), the ruler's marks, the names of the points and the badges stand still.
 */
const k = 1, L0 = 0.6, LEN = 0.2;
const H = 0.38 * LEN;
/** The cart's middle at the surface (the model's point): L₀ + x; the ruler reads 20 cm + x. */
export const cartAt = (x: number): V3 => [L0 + x, 0, 0];
const ruler = (cm: number) => L0 - 0.2 + cm / 100;

const TABLE: Table3 = {
  rows: [
    { head: "t\\,(\\text{s})", cells: ["0.0", "0.1", "0.2", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9", "1.0"] },
    { head: "x\\,(\\text{cm})", cells: ["0.0", "1.0", "3.9", "8.3", "13.8", "20.0", "26.2", "31.7", "36.1", "39.0", "40.0"] },
  ],
};
const given: Row3[] = [
  { heb: "קפיץ מכווץ", tex: "20\\,\\text{cm}", then: "מהמצב הרפוי. משחררים ממנוחה ב-B₁. משטח חלק." },
  { heb: "מצלמים כל", tex: "0.1\\,\\text{s}" },
  { heb: "מקום העגלה לפי הסרגל שעל המשטח:" },
  { table: TABLE },
];
const givenM: Row3[] = [...given, { heb: "מסת העגלה:", tex: "M = 3\\,\\text{kg}" }];
const givenC: Row3[] = [...givenM, { heb: "בנקודה C העגלה עוברת בפעם הראשונה ברגע", tex: "t_1 = 0.8\\,\\text{s}" }];
const CHANGES = [
  { heb: "שינוי: עגלה שמסתה כפולה,", tex: "M_1 = 2M" },
  { heb: "שינוי: מכווצים את הקפיץ", tex: "10\\,\\text{cm}", then: "במקום 20 cm." },
  { heb: "שינוי: קפיץ שהקבוע שלו כפול,", tex: "K_1 = 2K" },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של העגלה (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" }];
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = LEG): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  // the question's table and figure: the readings, the ruler's marks and C's place
  allowNumbers: [...TABLE.rows.flatMap((r) => r.cells.map(String)), "0", "30", "40"],
  views: {
    flat: { target: [0.45, 0.1, 0], dir: [0, 0, 1], span: [1.0, 0.4] },
    persp: { target: [0.45, 0.1, 0], dir: [0.15, 0.1, 1], span: [1.0, 0.4] },
  },
  setting: () => [
    { kind: "track", id: "surface", pts: [[-0.06, 0, 0], [1.0, 0, 0]], width: 0.24, smooth: true, floorY: -0.5 },
    { kind: "ground", id: "floor", y: -0.5, center: [0.45, 0], size: [3, 2], rough: false },
    { kind: "box", id: "wall", at: [-0.025, 0.1, 0], size: [0.05, 0.2, 0.2], tone: "soft", look: "steel" },
    // the ruler on the surface, in front of the cart: 0 to 40 cm, a number every 5 cm
    { kind: "box", id: "ruler", at: [ruler(20), 0.004, 0.085], size: [0.44, 0.006, 0.04], tone: "soft", look: "paper" },
    // the numbers 10, 20 and 30 (0 and 40 are under B₁ and B₂, whose names stand there)
    ...[10, 20, 30].map((cm): Item => ({ kind: "label", id: `r${cm}`, at: [ruler(cm), 0.008, 0.1], label: tex(String(cm), "data"), offsetPx: [0, 12] })),
    ...Array.from({ length: 9 }, (_, i): Item => ({ kind: "box", id: `tick${i}`, at: [ruler(5 * i), 0.0075, 0.1], size: [0.002, 0.001, 0.014], tone: "text", look: "marking" })),
    { kind: "label", id: "rU", at: [ruler(44), 0.008, 0.1], label: tex("x\\,(\\text{cm})", "data"), offsetPx: [0, 12] },
    ...([["B_1", 0], ["C", 36.1], ["B_2", 40]] as [string, number][]).map(([L, cm]): Item => ({ kind: "pin", id: `p${L}`, at: [ruler(cm), 0.008, 0.075], h: 0.03, tone: "data", label: tex(L, "data") })),
  ],
  frame: (m, t, part) => {
    const s = m.state(t).b, c = cartAt(s.x);
    const items: Item[] = compact([
      { kind: "spring", id: "spring", from: [0, H * 0.55, 0], to: [c[0] - LEN / 2, H * 0.55, 0], coils: 12, radius: 0.016, wire: 0.003, tone: "line" },
      { kind: "vehicle", id: "cart", at: c, len: LEN, look: "cart", tone: "paint", label: { tex: "M", tone: "text", onBody: "only" } },
      part <= 2 && Math.abs(s.vx) > 1e-6 && moving(scene, m, part, ["b"], "v", [c[0], H + 0.06, 0], [s.vx, 0, 0], 0.12),
    ]);
    // a photo every 0.1 s: a mark on the ruler at each recorded place, up to now
    for (let i = 0; i <= Math.min(10, Math.floor(t / 0.1 + 1e-9)); i++) {
      const xi = cartAt(m.state(i * 0.1).b.x)[0];
      items.push({ kind: "line", id: `photo${i}`, pts: [[xi, 0.008, 0.066], [xi, 0.008, 0.104]], tone: "vel", width: 2 });
    }
    items.push(ask("ask", [0.45, 0.3, 0], ["T,\\ A = ?", "v_{max} = ?", "K = ?", "\\Sigma \\vec F\\;?", "\\Sigma F = ?", "t_2 = ?", "T\\;?", "T\\;?", "T\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "בטבלה מ-B₁ עד B₂ העגלה עושה רק חלק מתנודה שלמה. איזה חלק? והמשרעת: המרחק מנקודת שיווי המשקל עד קצה, לא מקצה לקצה.",
      panel: panel(given, [{ heb: "זמן המחזור והמשרעת:", tex: "T,\\ A = ?" }]),
    },
    {
      continuous: true,
      caption: "המהירות הגדולה ביותר היא באמצע, בנקודת שיווי המשקל. בטבלה: בין אילו שתי תמונות העגלה עוברת הכי הרבה סנטימטרים?",
      panel: panel(given, [{ heb: "המהירות המרבית לפי הטבלה:", tex: "v_{max} = ?" }]),
    },
    {
      continuous: true,
      caption: "זמן המחזור תלוי רק במסה ובקבוע הקפיץ. יש לכם את זמן המחזור מסעיף א, ועכשיו גם את המסה.",
      panel: panel(givenM, [{ heb: "קבוע הקפיץ:", tex: "K = ?" }]),
    },
    {
      caption: "שרטטו את העגלה בנקודה C. מי נוגע בה? המשטח, הקפיץ. ומי מושך אותה מרחוק? חשבו גם אם הקפיץ בנקודה C מכווץ או מתוח.",
      panel: panel(givenC, [{ heb: "כל הכוחות שפועלים על העגלה בנקודה C" }], []),
    },
    {
      caption: "בכיוון האנכי הכוחות מתקזזים. נשאר רק הקפיץ: כמה הוא מתוח או מכווץ ב-C, לפי המרחק מנקודת שיווי המשקל?",
      panel: panel(givenC, [{ heb: "הכוח השקול בנקודה C (גודל וכיוון):", tex: "\\Sigma F = ?" }], []),
    },
    {
      continuous: true,
      caption: "אותו כוח שקול, בגודל ובכיוון, פירושו אותו מקום. מתי העגלה חוזרת בפעם הבאה ל-C? היא עוברת שם פעמיים בכל מחזור, בשני כיוונים.",
      panel: panel(givenC, [{ heb: "הרגע הקטן ביותר שבו שוב פועל אותו כוח שקול:", tex: "t_2 = ?" }], []),
    },
    {
      continuous: true,
      caption: "כאן רואים את המערכת המקורית. עגלה כבדה פי 2, עם אותו קפיץ: קשה יותר להאיץ אותה. מה זה עושה לזמן המחזור?",
      panel: panel([...givenM.slice(0, 1), CHANGES[0]], [{ heb: "האם זמן המחזור יגדל, יקטן או לא ישתנה?" }], []),
    },
    {
      continuous: true,
      caption: "כאן רואים את המערכת המקורית. כיווץ קטן יותר: הדרך קצרה יותר, אבל גם הכוח קטן יותר. האם המשרעת מופיעה בנוסחה של זמן המחזור?",
      panel: panel([...givenM.slice(0, 1), CHANGES[1]], [{ heb: "האם זמן המחזור יגדל, יקטן או לא ישתנה?" }], []),
    },
    {
      continuous: true,
      caption: "כאן רואים את המערכת המקורית. קפיץ קשיח פי 2 מושך חזק יותר בכל מקום. מה זה עושה לזמן המחזור?",
      panel: panel([...givenM.slice(0, 1), CHANGES[2]], [{ heb: "האם זמן המחזור יגדל, יקטן או לא ישתנה?" }], []),
    },
  ],
};
