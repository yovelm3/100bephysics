import { body, type Model, type Phase } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2020 q4: a 2 kg box at 0.8 m/s hits a force sensor on a wall. The story starts 0.4 m from the sensor (0.5 s), then
 * the force of the question's graph (in ms after the touch: 0 → 40 N from 0 to 10, 40 N to 30, down to 0 at 90) pushes
 * it back. The ramps are cut into short steps of constant force, each the ramp's mean over the step, so each step's
 * change in speed is exact: −2.2 N·s in all, and the box leaves at −0.3 m/s. Then 1 s more on the smooth floor.
 */
const m = 2, v0 = 0.8, d0 = 0.4, tA = d0 / v0;
const F = (u: number) => (u < 0 ? 0 : u < 0.01 ? 4000 * u : u < 0.03 ? 40 : u < 0.09 ? 40 * (1 - (u - 0.03) / 0.06) : 0);
const steps: [number, number][] = [];
for (let i = 0; i < 10; i++) steps.push([i * 0.001, (i + 1) * 0.001]);
steps.push([0.01, 0.03]);
for (let i = 0; i < 30; i++) steps.push([0.03 + i * 0.002, 0.03 + (i + 1) * 0.002]);
const mean = ([u0, u1]: [number, number]) => (F(u0 + 1e-12) + F(u1 - 1e-12)) / 2;
const push: Phase[] = steps.map((sp, i) => {
  const ax = -mean(sp) / m;
  return { end: i === steps.length - 1 ? "leave" : `c${i}`, acc: { b: [ax, 0] }, dur: () => sp[1] - sp[0], force: () => ({ b: [ax, 0] }), until: (_s, t) => t >= tA + sp[1] - 1e-12 };
});
/** t = 0 of the question's graph: 10 ms before the touch (the graph is flat until 10 ms). */
const ZERO = (mm: Model) => mm.events.touch - 0.01;
export const spec = storySpec({
  id: "bagrut-2020-q4",
  view: { x0: -0.6, x1: 0.2, y0: -0.1, y1: 0.3 },
  scale: 0.5,
  story: {
    init: { b: body(-d0, 0, v0, 0) },
    phases: [
      { end: "touch", acc: { b: [0, 0] }, dur: () => tA, force: () => ({ b: [0, 0] }), until: (s) => s.b.x >= 0 },
      ...push,
      { end: "away", acc: { b: [0, 0] }, dur: () => 1, force: () => ({ b: [0, 0] }), until: (_s, t) => t >= tA + 0.09 + 1 - 1e-12 },
    ],
    record: { v: ["leave", (s) => s.b.vx] },
  },
  order: ["touch", ...push.map((p) => p.end), "away"],
  answers: { v: [v0 - 2.2 / m, 1e-6] },
  parts: [
    { from: ZERO, to: (m) => m.events.leave, pace: 80, holds: (m) => [{ at: m.events.touch, label: "פגיעה" }], caption: "התיבה פוגעת בחיישן, והוא מודד כמה חזק היא לוחצת עליו בכל רגע. מה מספר השטח מתחת לגרף?" },
    { to: (m) => m.events.away, pace: 1, holds: (m) => [{ at: m.events.touch, label: "פגיעה" }], caption: "התיבה מגיעה ימינה וחוזרת שמאלה. איזה חץ ארוך יותר: התנע לפני, או המתקף?" },
    { to: (m) => m.events.away, pace: 1, caption: "המתקף שינה את התנע. כמה מהר התיבה חוזרת?" },
    { from: ZERO, to: (m) => m.events.leave, pace: 80, caption: "הקיר דוחף את התיבה שמאלה, וחזק יותר ככל שהכוח בגרף גדל. איך תיראה התאוצה?" },
    { from: ZERO, to: (m) => m.events.leave, pace: 80, caption: "אותו שינוי במהירות, באותו זמן, אבל עם כוח שלא משתנה. כמה חזק?" },
  ],
  draw: (P, mm, t, part) => {
    const s = mm.state(t).b, u = t - tA;
    P.ground(0, -0.6, 0.06);
    P.line(0.06, 0, 0.06, 0.25, { tone: "line", w: 3 });
    P.block(s.x - 0.05, 0.04, { wPx: 40, hPx: 30, label: "m" });
    if (Math.abs(s.vx) > 1e-6) P.arrowPx(s.x - 0.05, 0.16, s.vx * 60, 0, { tone: "vel", label: "v" });
    if (F(u) > 0 && part !== 0) P.arrowPx(s.x, 0.04, -F(u) * 1.2, 0, { tone: "force", label: "F" });
    if (part === 0) askLabel(P, 0, 0.2, "שטח = ?", -30, 0);
    if (part === 1) askLabel(P, -0.3, 0.22, "p ? J", 0, 0);
    if (part === 2 && t >= mm.events.leave) askLabel(P, s.x - 0.05, 0.04, "v = ?", -20, -30);
    if (part === 3) askLabel(P, -0.3, 0.22, "a(t) ?", 0, 0);
    if (part === 4) askLabel(P, -0.3, 0.22, "F = ?", 0, 0);
  },
});
