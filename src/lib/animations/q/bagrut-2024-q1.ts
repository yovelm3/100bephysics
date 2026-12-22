import { body, type State } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2024 q1: two cars leave x = 0 at t = 0, to the right. A: 12 m/s, a = −0.4 m/s² all the way to the stop at the bus
 * station (t = 30 s, x = 180 m). B: from rest, a = 0.8 m/s² until t = 10 s (8 m/s at x = 40 m), then a constant
 * braking that stops it at the same station: 140 m at an average 4 m/s takes 35 s, so it stops at t = 45 s.
 */
const aA = -0.4, aB = 0.8, XS = 180, aB2 = -(8 * 8) / (2 * (XS - 40));
const acc = (s: State, t: number) => ({ a: [t < 30 && s.a.vx > 0 ? aA : 0, 0] as [number, number], b: [t < 10 ? aB : aB2, 0] as [number, number] });
export const spec = storySpec({
  id: "bagrut-2024-q1",
  view: { x0: -12, x1: 200, y0: -30, y1: 40 },
  scale: 260,
  story: {
    init: { a: body(0, 14, 12, 0), b: body(0, -6) },
    phases: [
      { end: "t10", acc: { a: [aA, 0], b: [aB, 0] }, dur: () => 10, force: acc, until: (_s, t) => t >= 10 - 1e-12 },
      { end: "stopA", acc: { a: [aA, 0], b: [aB2, 0] }, dur: () => 20, force: acc, until: (s) => s.a.vx <= 0, jump: (s) => { s.a.vx = 0; } },
      { end: "stopB", acc: { a: [0, 0], b: [aB2, 0] }, dur: () => 15, force: acc, until: (s) => s.b.vx <= 0, jump: (s) => { s.b.vx = 0; } },
    ],
    record: { xa10: ["t10", (s) => s.a.x], xb10: ["t10", (s) => s.b.x], xs: ["stopA", (s) => s.a.x], xb: ["stopB", (s) => s.b.x] },
  },
  order: ["t10", "stopA", "stopB"],
  answers: { t10: [10, 1e-9], stopA: [30, 1e-6], stopB: [45, 1e-6], xa10: [100, 1e-6], xb10: [40, 1e-6], xs: [XS, 1e-6], xb: [XS, 1e-6] },
  parts: [
    { to: () => 10, pace: 0.5, caption: "בעשר השניות הראשונות א' מאטה ו-ב' מאיצה. איך רואים את התאוצה בגרף?" },
    { to: () => 10, pace: 0.5, caption: "ברגע עשר שניות: לאיזה כיוון נוסעת כל מכונית?" },
    { to: () => 10, pace: 0.5, caption: "ברגע עשר שניות: מי רחוקה יותר מנקודת היציאה?" },
    { to: () => 30, pace: 0.5, caption: "א' ממשיכה להאט באותו קצב עד שהיא עוצרת בתחנה. איפה התחנה?" },
    { to: () => 30, pace: 0.5, caption: "כמה זמן לקח ל-א' להגיע לתחנה?" },
    { to: () => 45, pace: 0.6, caption: "ב' בולמת מעשר שניות ועוצרת באותה תחנה. כמה זמן אחרי א'?" },
    { to: () => 45, pace: 0.6, caption: "ב' מטפטפת צבע בקצב קבוע. איפה הטיפות צפופות ואיפה מרווחות?" },
  ],
  draw: (P, m, t, part) => {
    P.line(-12, 0, 198, 0, { tone: "soft", w: 3, dash: "14 10" });
    P.line(0, -14, 0, 26, { tone: "line", w: 2 }); P.mono(0, -14, "x = 0", { tone: "data", size: 11, dyPx: 14 });
    if (part >= 3) { P.line(XS, -14, XS, 26, { tone: "line", w: 2 }); }
    const s = m.state(t);
    if (part === 6) for (let k = 0; k * 3 <= Math.min(t, 45) + 1e-9; k++) { const b = m.state(k * 3).b; P.circle(b.x, -14, 2.5, { fill: "line" }); }
    P.cart(s.a.x, 14, { tone: "b2", label: "א'" });
    P.cart(s.b.x, -6, { tone: "runner", label: "ב'" });
    if (s.a.vx > 1e-9) P.arrowPx(s.a.x, 30, s.a.vx * 3, 0, { tone: "vel" });
    if (s.b.vx > 1e-9) P.arrowPx(s.b.x, 8, s.b.vx * 3, 0, { tone: "vel" });
    if (part === 0) { askLabel(P, s.a.x, 14, "a = ?", 0, -40); askLabel(P, s.b.x, -6, "a = ?", 0, 30); }
    if (part === 1 && t >= 10 - 1e-9) askLabel(P, s.b.x, 14, "כיוון?", 0, -60);
    if (part === 2 && t >= 10 - 1e-9) askLabel(P, s.a.x, 14, "מי רחוקה יותר?", 0, -60);
    if (part === 3) askLabel(P, XS, 26, "x = ?", 0, -20);
    if (part === 4 && t >= 30 - 1e-9) askLabel(P, XS, 26, "t = ?", 0, -20);
    if (part === 5 && t >= 45 - 1e-9) askLabel(P, XS, -6, "Δt = ?", 0, 30);
    if (part === 6) askLabel(P, 90, -14, "איזה איור?", 0, 28);
  },
});
