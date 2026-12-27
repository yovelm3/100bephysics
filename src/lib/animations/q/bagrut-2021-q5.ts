import { body, type State } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2021 q5: cart 1 (2 kg) at v₁ = 1.875 m/s hits cart 2 (4 kg, from the impulse 5 N·s and u₂ = 1.25 m/s) at rest,
 * head-on and elastic: u₁ = −0.625 m/s, u₂ = 1.25 m/s. Cart 2 then climbs BC (the rise is not given; the model uses
 * 5 cm on a 10° slope, long enough for the carts drawn in 3D) and goes on along CD at 0.75 m/s. The 1 ms collision is drawn as an instant.
 */
const g = 10, m1 = 2, m2 = 4, v1 = 1.875, u1 = ((m1 - m2) / (m1 + m2)) * v1, u2 = ((2 * m1) / (m1 + m2)) * v1;
const xB = 1.2, hC = 0.05, th = (10 * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th), Ls = hC / sn;
const dn = [-g * sn * c, -g * sn * sn] as [number, number];
const vC = Math.sqrt(u2 * u2 - 2 * g * hC);
const slope = (s: State) => { s.c2.vx = u2 * c; s.c2.vy = u2 * sn; };
const top = (s: State) => { const v = Math.hypot(s.c2.vx, s.c2.vy); s.c2.vx = v; s.c2.vy = 0; s.c2.y = hC; };
const tHit = (0.5 - 0.1) / v1, tB = (xB - 0.5) / u2, tS = (u2 - vC) / (g * sn);
/** The track for the 3D scene: the foot of BC, its rise and its angle. */
export const TRACK = { xB, hC, th };
const keep = (a: [number, number]) => ({ c1: [0, 0] as [number, number], c2: a });
export const spec = storySpec({
  id: "bagrut-2021-q5",
  view: { x0: -0.6, x1: 2.2, y0: -0.15, y1: 0.4 },
  scale: 1,
  story: {
    init: { c1: body(0.1, 0, v1, 0), c2: body(0.5, 0) },
    phases: [
      { end: "hit", acc: keep([0, 0]), dur: () => tHit, force: () => keep([0, 0]), until: (s) => s.c1.x >= s.c2.x, jump: (s) => { s.c1.vx = u1; s.c2.vx = u2; } },
      { end: "B", acc: keep([0, 0]), dur: () => tB, force: () => keep([0, 0]), until: (s) => s.c2.x >= xB, jump: slope },
      { end: "C", acc: keep(dn), dur: () => tS, force: () => keep(dn), until: (s) => s.c2.y >= hC, jump: top },
      { end: "D", acc: keep([0, 0]), dur: () => 0.5 / vC, force: () => keep([0, 0]), until: (s) => s.c2.x >= xB + Ls * c + 0.5 },
    ],
    record: { u1: ["hit", (s) => s.c1.vx], vC: ["C", (s) => s.c2.vx] },
  },
  order: ["hit", "B", "C", "D"],
  answers: { u1: [u1, 1e-6], vC: [vC, 1e-3] },
  parts: [
    { to: (m) => m.events.B, pace: 0.6, holds: (m) => [{ at: m.events.hit, label: "התנגשות" }], caption: "בהתנגשות קרונית 1 דוחפת את קרונית 2 באלפית שנייה. מה מייצג השטח מתחת לגרף הכוח?" },
    { to: (m) => m.events.B, pace: 0.6, holds: (m) => [{ at: m.events.hit, label: "התנגשות" }], caption: "הדחיפה נתנה לקרונית 2 מהירות. כמה כבדה היא?" },
    { to: (m) => m.events.B, pace: 0.6, holds: (m) => [{ at: m.events.hit, label: "התנגשות" }], caption: "התנגשות אלסטית: מה נשמר, ואיך זה עוזר למצוא את המהירות של קרונית 1?" },
    { to: (m) => m.events.B, pace: 0.6, holds: (m) => [{ at: m.events.hit, label: "התנגשות" }], caption: "באותו רגע גם קרונית 2 דוחפת את קרונית 1. לאיזה כיוון, ובאיזה גודל?" },
    { to: (m) => m.events.D, pace: 0.6, caption: "קרונית 2 עולה בעלייה וממשיכה למעלה. איך המהירות שלה משתנה בדרך?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t);
    P.ground(0, -0.6, xB);
    P.line(xB, 0, xB + Ls * c, hC, { tone: "line", w: 2 });
    P.line(xB + Ls * c, hC, 2.2, hC, { tone: "line", w: 2 });
    P.mono(xB, 0, "B", { tone: "data", size: 12, dyPx: 16 });
    P.mono(xB + Ls * c, hC, "C", { tone: "data", size: 12, dyPx: -10 });
    P.cart(s.c1.x - 0.08, s.c1.y, { wPx: 40, label: "1" });
    P.cart(s.c2.x + 0.1, s.c2.y, { wPx: 48, tone: "runner", label: "2" });
    if (Math.abs(s.c1.vx) > 1e-6) P.arrowPx(s.c1.x - 0.08, 0.18, s.c1.vx * 30, 0, { tone: "vel", label: "v₁" });
    if (Math.hypot(s.c2.vx, s.c2.vy) > 1e-6) P.arrowPx(s.c2.x + 0.1, s.c2.y + 0.2, s.c2.vx * 30, -s.c2.vy * 30, { tone: "vel", label: "v₂" });
    if (part === 0 && t >= m.events.hit - 1e-9) askLabel(P, 0.5, 0.1, "J = ?", 0, -60);
    if (part === 1) askLabel(P, s.c2.x + 0.1, 0, "m₂ = ?", -20, -60);
    if (part === 2) askLabel(P, 0.2, 0, "v₁ = ?", -20, -60);
    if (part === 3 && t >= m.events.hit - 1e-9) askLabel(P, 0.5, 0.1, "F₂₁(t) ?", -30, -60);
    if (part === 4) askLabel(P, 1.7, 0.3, "v(t) ?", 0, 0);
  },
});
