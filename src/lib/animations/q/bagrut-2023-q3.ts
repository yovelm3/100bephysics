import { body, type State } from "../engine";
type Acc = Record<string, [number, number]>;
import { askLabel, storySpec } from "../kits";

/**
 * 2023 q3: a drone flies level at 6 m, 3 m/s, and drops three balls 0.5 s apart (t = 0, 0.5, 1 s). Each ball keeps
 * the drone's horizontal speed and falls freely: it hits the ground √1.2 ≈ 1.095 s after its release, 3.286 m further,
 * and the hits are 1.5 m apart. Part ה (scenario c): the same speed tilted α below the horizon; α is not given, the
 * drawing uses 20°, the same example as the solution's check.
 */
const H = 6, V = 3, g = 10, tf = Math.sqrt((2 * H) / g), al = (20 * Math.PI) / 180;
const rel = [0, 0.5, 1];
const fall = (s: State, t: number): Acc => {
  const out: Acc = { d: [0, 0] };
  rel.forEach((r, i) => { const k = `b${i + 1}`; out[k] = [0, t >= r - 1e-9 && s[k].y > 0 ? -g : 0]; });
  return out;
};
const A = (falling: number[]): Acc => ({ d: [0, 0], b1: [0, falling.includes(1) ? -g : 0], b2: [0, falling.includes(2) ? -g : 0], b3: [0, falling.includes(3) ? -g : 0] });
const land = (k: string) => (s: State) => { s[k].vx = 0; s[k].vy = 0; s[k].y = 0; };
const init = { d: body(0, H, V, 0), b1: body(0, H, V, 0), b2: body(0, H, V, 0), b3: body(0, H, V, 0) };
const vy0 = V * Math.sin(al), tc = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g * H)) / g;
export const spec = storySpec({
  id: "bagrut-2023-q3",
  view: { x0: -0.8, x1: 10.5, y0: -0.6, y1: 7.6 },
  scale: 6,
  scenarios: {
    a: { init, phases: [
      { end: "r2", acc: A([1]), dur: () => 0.5, force: fall, until: (_s, t) => t >= 0.5 - 1e-12 },
      { end: "r3", acc: A([1, 2]), dur: () => 0.5, force: fall, until: (_s, t) => t >= 1 - 1e-12 },
      { end: "h1", acc: A([1, 2, 3]), dur: () => tf - 1, force: fall, until: (s) => s.b1.y <= 0, jump: land("b1") },
      { end: "h2", acc: A([2, 3]), dur: () => 0.5, force: fall, until: (s) => s.b2.y <= 0, jump: land("b2") },
      { end: "h3", acc: A([3]), dur: () => 0.5, force: fall, until: (s) => s.b3.y <= 0, jump: land("b3") },
    ], record: { x1: ["h1", (s) => s.b1.x], gap: ["h2", (s) => s.b2.x - s.b1.x], v: ["h1", (s) => s.d.vx] } },
    c: { init: { d: body(0, H, V * Math.cos(al), -vy0), b: body(0, H, V * Math.cos(al), -vy0) }, phases: [
      { end: "hit", acc: { d: [0, 0], b: [0, -g] }, dur: () => tc, force: () => ({ d: [0, 0], b: [0, -g] }), until: (s) => s.b.y <= 0 },
    ], record: { v: ["hit", (s) => Math.hypot(s.b.vx, s.b.vy)] } },
  },
  order: { a: ["r2", "r3", "h1", "h2", "h3"], c: ["hit"] },
  answers: { "a.x1": [V * tf, 1e-3], "a.gap": [1.5, 1e-3], "c.v": [Math.sqrt(V * V + 2 * g * H), 1e-3] },
  parts: [
    { to: (m) => m.events["a.h1"], pace: 1, caption: "הכדור הראשון משתחרר מגובה 6 מטרים. כמה זמן הוא באוויר?" },
    { to: (m) => m.events["a.h1"], pace: 1, holds: (m) => [{ at: m.events["a.h1"], label: "פגיעה" }], caption: "ברגע הפגיעה למהירות יש שני רכיבים. איך מחברים אותם?" },
    { to: (m) => m.events["a.h3"], pace: 1, caption: "כל הכדורים נופלים אותו זמן. כמה רחוק זה מזה הם פוגעים בקרקע?" },
    { to: (m) => m.events["a.r3"], pace: 1, holds: (m) => [{ at: m.events["a.r3"], label: "השלישי משתחרר" }], caption: "ברגע שהכדור השלישי משתחרר: איפה כל הכדורים ביחס לרחפן?" },
    { to: (m) => m.events["c.hit"], pace: 1, caption: "עכשיו הרחפן נע באלכסון כלפי מטה. האם הכדור פוגע בקרקע מהר יותר?" },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -0.8, 10.5);
    const st = m.state(t);
    const sc = part === 4 ? "c" : "a";
    const d = st[`${sc}.d`];
    P.block(d.x, d.y + 0.25, { wPx: 40, hPx: 10, label: "" });
    P.line(d.x - 0.6, d.y + 0.45, d.x + 0.6, d.y + 0.45, { tone: "line", w: 2 });
    P.arrowPx(d.x + 0.4, d.y + 0.7, d.vx * 10, -d.vy * 10, { tone: "vel", label: "v" });
    const balls = sc === "a" ? ["b1", "b2", "b3"] : ["b"];
    for (const k of balls) {
      const b = st[`${sc}.${k}`];
      P.circle(b.x, b.y, 5, { fill: "body" });
    }
    if (part === 0) askLabel(P, 0.3, 3, "t = ?", 0, 0);
    if (part === 1 && t >= m.events["a.h1"] - 1e-9) askLabel(P, st["a.b1"].x, 0, "v = ?", 10, -30);
    if (part === 2 && t >= m.events["a.h2"] - 1e-9) askLabel(P, st["a.b1"].x, 0, "Δx = ?", 0, 30);
    if (part === 3) askLabel(P, d.x, d.y, "?", 30, 40);
    if (part === 4 && t >= m.events["c.hit"] - 1e-9) askLabel(P, st["c.b"].x, 0, "v = ?", 10, -30);
  },
});
