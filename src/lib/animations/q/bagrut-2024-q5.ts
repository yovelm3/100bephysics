import { body, storySimulation, type AnimSpec, type Model, type State, type Story } from "../engine";
import { askLabel } from "../kits";

/**
 * 2024 q5: a 2 kg body from rest at x = 0, kinetic friction 0.2·2·10 = 4 N. The push F follows the graph: 5 N up to
 * x = 3 m, then rising in a straight line to 15 N at x = 5 m (point A), where it stops; friction alone stops the body
 * at B. Build 1 is closed form: from 0 to 3 m a = 0.5 m/s²; from 3 to 5 m the equation is u'' = 2.5·u with
 * u = x − 3 + 0.2, so u = A·cosh(kt) + B·sinh(kt) with k = √2.5; after A, a = −2 m/s² until it stops.
 * Build 2 integrates the forces step by step (the story's `force`).
 */
const m = 2, fk = 4;
const F = (x: number) => (x < 3 ? 5 : x <= 5 ? 5 + 5 * (x - 3) : 0);
const a1 = (5 - fk) / m, t1 = Math.sqrt((2 * 3) / a1), v3 = a1 * t1;
const k = Math.sqrt(5 / m), cA = 0.2, cB = v3 / k;
const z = (2.2 + Math.sqrt(2.2 * 2.2 - (cA + cB) * (cA - cB))) / (cA + cB);
const tau = Math.log(z) / k, tA = t1 + tau;
const vA = k * (cA * Math.sinh(k * tau) + cB * Math.cosh(k * tau));
const dec = fk / m, tB = tA + vA / dec, xB = 5 + (vA * vA) / (2 * dec);
const at = (t: number): State => {
  let x: number, v: number;
  if (t <= t1) { x = 0.5 * a1 * t * t; v = a1 * t; }
  else if (t <= tA) { const u = t - t1; x = 3 - 0.2 + cA * Math.cosh(k * u) + cB * Math.sinh(k * u); v = k * (cA * Math.sinh(k * u) + cB * Math.cosh(k * u)); }
  else if (t <= tB) { const u = t - tA; x = 5 + vA * u - 0.5 * dec * u * u; v = vA - dec * u; }
  else { x = xB; v = 0; }
  return { b: body(x, 0, v, 0) };
};
const formula = (): Model => ({ state: at, events: { x3: t1, A: tA, B: tB }, values: { vA, xB } });
const acc = (s: State) => ({ b: [s.b.vx > 1e-12 || F(s.b.x) > fk ? (F(s.b.x) - fk) / m : 0, 0] as [number, number] });
const story: Story = {
  init: { b: body(0, 0) },
  phases: [
    { end: "x3", acc: { b: [0, 0] }, dur: () => t1, force: acc, until: (s) => s.b.x >= 3 },
    { end: "A", acc: { b: [0, 0] }, dur: () => tau, force: acc, until: (s) => s.b.x >= 5 },
    { end: "B", acc: { b: [0, 0] }, dur: () => vA / dec, force: (s) => ({ b: [s.b.vx > 0 ? -dec : 0, 0] }), until: (s) => s.b.vx <= 0, jump: (s) => { s.b.vx = 0; } },
  ],
  record: { vA: ["A", (s) => s.b.vx], xB: ["B", (s) => s.b.x] },
  dt: 1e-4,
};
export const spec: AnimSpec = {
  id: "bagrut-2024-q5",
  view: { x0: -0.6, x1: 9.6, y0: -1.2, y1: 2 },
  scale: 10,
  formula,
  simulation: () => storySimulation(story),
  order: ["x3", "A", "B"],
  answers: { vA: [Math.sqrt(15), 1e-6], xB: [8.75, 1e-6] },
  parts: [
    { to: () => tA, pace: 0.6, caption: "הכוח דוחף את הגוף מאפס עד A, וגדל אחרי שלושה מטרים. מה אומר השטח מתחת לגרף?" },
    { to: () => tA, pace: 0.6, caption: "כל הדרך עד A החיכוך מושך אחורה. כמה עבודה הוא עושה?" },
    { to: () => tA, pace: 0.6, caption: "הדחיפה נותנת אנרגיה והחיכוך לוקח. כמה מהר הגוף עובר ב-A?" },
    { to: () => tB, pace: 0.6, caption: "ב-A הכוח נעלם, ורק החיכוך נשאר. איפה הגוף ייעצר?" },
    { to: () => tB, pace: 0.6, caption: "ואם דוחפים קצת כלפי מעלה, בזווית? האם הגוף ייעצר לפני B, אחרי או בדיוק שם?" },
  ],
  draw: (P, mm, t, part) => {
    P.ground(0, -0.6, 9.6);
    P.line(0, -0.25, 0, 0.25, { tone: "line", w: 1.5 }); P.mono(0, -0.25, "x₀ = 0", { tone: "data", size: 11, dyPx: 14 });
    P.line(5, -0.25, 5, 0.25, { tone: "line", w: 1.5 }); P.mono(5, -0.25, "A", { tone: "data", size: 11, dyPx: 14 });
    const s = mm.state(t).b;
    P.block(s.x, 0.3, { wPx: 34, hPx: 26, label: "m" });
    if (t < tA - 1e-9) P.arrowPx(s.x + 0.25, 0.3, 14 + 3 * F(s.x), 0, { tone: "force", label: "F" });
    if (s.vx > 1e-9) P.arrowPx(s.x, 0.85, s.vx * 12, 0, { tone: "vel" });
    if (part === 0) askLabel(P, 2.5, 1.5, "W = ?", 0, 0);
    if (part === 1) askLabel(P, s.x, 0.3, "W_f = ?", -30, -30);
    if (part === 2 && t >= tA - 1e-9) askLabel(P, 5, 0.3, "v_A = ?", 0, -40);
    if (part === 3 && t >= tB - 1e-9) askLabel(P, xB, 0.3, "x_B = ?", 0, -40);
    if (part === 4 && t >= tB - 1e-9) askLabel(P, xB, 0.3, "x_C ? x_B", 0, -40);
  },
};
