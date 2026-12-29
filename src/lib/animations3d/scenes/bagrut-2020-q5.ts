import { spec as base } from "../../animations/q/bagrut-2020-q5";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, measure, moving, tex } from "./_kit";

/**
 * 2020 q5 in 3D (batch 9), in a lab: a weight m₁ hangs from the ceiling on a spring, is pulled ℓ₁ = 20 cm down from
 * equilibrium and released at t = 0. The verified model (`base.formula()`): b.x is the displacement from equilibrium, up
 * positive, so the question's y (down positive) is −b.x. The drawn equilibrium length of the spring (50 cm) is the
 * picture's choice; the question gives none.
 * Rule 2: a steel weight of 60 g is about 2 cm across; it is drawn 10 cm, so its name can be read. Its middle is the
 * model's point.
 * ג and ד are about the second experiment (m₂ stuck under m₁), which the verified model does not run: still pictures, the
 * two weights at rest at their new equilibrium. It is lower by m₂g/k (from the periods' ratio 1.2), the same scale as
 * the rest, so nothing is drawn by eye; ד marks that distance in orange with no number.
 * Arrows: the speed is asked (ב): the velocity grows and shrinks with the model, with no scale. ה asks how the acceleration
 * depends on y: no acceleration arrow. Text never moves.
 */
const k = 1, CEIL = 2.4, EQ = 1.75, L0 = 0.5, S = 0.1, S2 = 0.08, A = 0.2, M1 = 0.06, G = 10;
const K = M1 * (4 * Math.PI) ** 2;
/** How far the equilibrium goes down with m₂ on: m₂ = 0.44·m₁ (the period is 1.2 times as long), m₂g/k. */
export const SHIFT = ((1.2 ** 2 - 1) * M1 * G) / K;
/** The weight's middle at the displacement x (up positive) from equilibrium. */
export const weightAt = (x: number): V3 => [0, EQ + x, 0];
const HOOK = EQ + S / 2 + L0;

const given: Row3[] = [
  { heb: "משקולת תלויה על קפיץ אידאלי שמחובר לתקרה.", tex: "m_1 = 60\\,\\text{g}" },
  { heb: "משכו אותה ממצב שיווי המשקל למטה למרחק", tex: "\\ell_1 = 20\\,\\text{cm}", then: "ושחררו." },
  { heb: "זמן המחזור:", tex: "T_1 = 0.5\\,\\text{s}" },
  { heb: "הראשית בנקודת שיווי המשקל, והכיוון החיובי של", tex: "y", then: "כלפי מטה." },
];
const second: Row3[] = [...given, { heb: "בניסוי השני הדביקו גם משקולת", tex: "m_2", then: ", וזמן המחזור גדל ב-20 אחוז." }];
const LEG: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של המשקולת" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG], graphs?: Graph3[]): Panel3 => ({ given: gv, asked: q, legend, ...(graphs ? { graphs } : {}) });
/** The question's five graphs of a(y): shapes only, no numbers, as printed. */
const xs = Array.from({ length: 41 }, (_, i) => -1 + i / 20);
const option = (n: number, f: (u: number) => number): Graph3 => ({
  title: `גרף ${n}`,
  x: { label: "y\\,(\\text{m})", min: -1.15, max: 1.15 }, y: { label: "a\\,(\\text{m/s}^2)", min: -1.25, max: 1.25 },
  lines: [{ pts: xs.map((u): [number, number] => [u, Math.round(f(u) * 1000) / 1000]), tone: "data" }],
});
const OPTIONS = [option(1, (u) => -u), option(2, (u) => -(0.25 * u + 0.75 * u ** 3)), option(3, (u) => 0.9 * Math.sin(Math.PI * u)), option(4, (u) => u), option(5, (u) => Math.abs(u))];

const VIEWS: Scene3D["views"] = {
  flat: { target: [0, 1.95, 0], dir: [0, 0, 1], span: [0.9, 1.0] },
  persp: { target: [0, 1.95, 0], dir: [0.14, 0.05, 1], span: [0.9, 1.0] },
};

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [0, -1, 0] },
  // y = 0 is the origin that the question sets at equilibrium
  allowNumbers: ["0"],
  views: VIEWS,
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [5, 4], rough: false },
    { kind: "box", id: "ceiling", at: [0, CEIL + 0.03, 0], size: [0.9, 0.06, 0.4], tone: "line", look: "steel" },
    { kind: "line", id: "hook", pts: [[0, CEIL, 0], [0, HOOK, 0]], tone: "line", width: 2 },
    { kind: "line", id: "eq", pts: [[-0.2, EQ, 0.06], [0.3, EQ, 0.06]], tone: "line", dashed: true },
    { kind: "label", id: "eqL", at: [-0.2, EQ, 0.06], label: tex("y = 0", "data"), offsetPx: [-26, 0] },
  ],
  frame: (m, t, part) => {
    const two = part === 2 || part === 3, b = m.state(t).b, c = weightAt(two ? -SHIFT : b.x);
    const items: Item[] = compact([
      { kind: "spring", id: "spring", from: [0, HOOK, 0], to: [0, c[1] + S / 2, 0], coils: 12, radius: 0.035, wire: 0.005, tone: "soft" },
      { kind: "box", id: "m1", at: c, size: [S, S, S], tone: "body", look: "steel", label: { tex: "m_1", tone: "text", onBody: true } },
      two && { kind: "box", id: "m2", at: [0, c[1] - S / 2 - S2 / 2, 0], size: [S2, S2, S2], tone: "b2", look: "steel", label: { tex: "m_2", tone: "text", onBody: true } },
      !two && part !== 4 && moving(scene, m, part, ["b"], "v", [0.12, c[1], 0], [0, b.vx, 0], 0.2),
      !two && { kind: "dim", id: "l1", from: [-0.14, EQ, 0.06], to: [-0.14, EQ - A, 0.06], text: "\\ell_1", tone: "data" },
      part === 1 && { kind: "line", id: "half", pts: [[-0.12, EQ - A / 2, 0.06], [0.3, EQ - A / 2, 0.06]], tone: "ask", dashed: true },
      part === 1 && { kind: "label", id: "halfL", at: [0.3, EQ - A / 2, 0.06], label: tex("y = \\tfrac{\\ell_1}{2}", "ask"), offsetPx: [32, 0] },
      part === 3 && { kind: "line", id: "eq2", pts: [[-0.12, EQ - SHIFT, 0.06], [0.3, EQ - SHIFT, 0.06]], tone: "line", dashed: true },
    ]);
    if (part === 3) items.push(...measure("d", [0.24, EQ, 0.06], [0.24, EQ - SHIFT, 0.06], "d = ?", [66, 0]));
    else items.push(ask("ask", [0.3, 2.2, 0], ["y(t) = ?", "\\vec v = ?", "m_2 = ?", "", "a(y)\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "כדי לבחור ביטוי, בדקו את הרגע הראשון: איפה המשקולת ב-t = 0, והאם היא כבר זזה? אחר כך בדקו באיזה סימן היא מתחילה, לפי הציר שפונה למטה.",
      panel: panel(given, [{ heb: "המיקום של המשקולת לפי הזמן:", tex: "y(t) = ?" }]),
    },
    {
      to: (m) => m.events.eq1 * 2,
      holds: (m) => [{ at: m.values.T / 6, label: "עוברת בחצי הדרך בפעם הראשונה" }],
      caption: "חצי הדרך במקום היא לא חצי הזמן ולא חצי המהירות. ככל שהמשקולת מתקרבת לשיווי המשקל היא מהירה יותר. לאן היא נעה כשהיא עוברת שם בפעם הראשונה?",
      panel: panel(given, [{ heb: "המהירות (גודל וכיוון) כשהיא עוברת לראשונה דרך", tex: "y = \\tfrac{\\ell_1}{2}" }]),
    },
    {
      still: 0, follow: false,
      caption: "אותו קפיץ, יותר מסה, ולכן מחזור ארוך יותר. כתבו את היחס בין שני זמני המחזור: מה מצטמצם, ומה נשאר מתחת לשורש?",
      panel: panel(second, [{ heb: "המסה שנוספה:", tex: "m_2 = ?" }], []),
    },
    {
      still: 0, follow: false,
      caption: "בשיווי משקל הקפיץ מחזיק את כל המשקל שתלוי עליו. הוסיפו משקל, והוא חייב להתארך עוד קצת. כמה עוד, זה תלוי בקבוע הקפיץ.",
      panel: panel(second, [{ heb: "המרחק בין שתי נקודות שיווי המשקל:", tex: "d = ?" }], []),
    },
    {
      caption: "עקבו אחרי המשקולת: כשהיא מתחת לשיווי המשקל, לאן הקפיץ מחזיר אותה? וכשהיא מעליו? ומה קורה לתאוצה כשההעתק גדל פי שניים?",
      panel: panel(given, [{ heb: "איזה מהגרפים 1 עד 5 מתאר נכון את התאוצה לפי ההעתק?" }], [], OPTIONS),
    },
  ],
};
// the still parts keep the same picture as the running ones
for (const p of scene.parts!) if (p.still !== undefined) p.views = VIEWS;
