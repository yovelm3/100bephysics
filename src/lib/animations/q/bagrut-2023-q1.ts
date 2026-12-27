import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2023 q1: a smooth incline at 30° (g·sinα = 5 m/s², from the slope of the graphs), K at the bottom. Distances s are
 * along the incline from K, positive up. Trial 1: from A (s = 0.125 m) at 1 m/s up; it stops 0.1 m higher at
 * t = 0.2 s and slides back to K at t = 0.5 s. Trial 2: from B (s = 1.271 m) at 0.5 m/s down; it reaches K at 0.62 s.
 */
const th = Math.PI / 6, a = 5, c = Math.cos(th), sn = Math.sin(th);
const sA = 0.125, sTop = 0.225, T2 = 0.62, sB = 0.5 * T2 + 0.5 * a * T2 * T2;
const acc = { b: [-a * c, -a * sn] as [number, number] };
const P0 = (s: number, v: number) => ({ b: body(s * c, s * sn, v * c, v * sn) });
export const spec = storySpec({
  id: "bagrut-2023-q1",
  view: { x0: -0.15, x1: 1.35, y0: -0.12, y1: 0.75 },
  scale: 1,
  scenarios: {
    a: { init: P0(sA, 1), phases: [
      { end: "top", acc, dur: () => 1 / a, force: () => acc, until: (s) => s.b.vy <= 0 },
      { end: "K", acc, dur: () => Math.sqrt((2 * sTop) / a), force: () => acc, until: (s) => s.b.y <= 0 },
    ], record: { up: ["top", (s) => Math.hypot(s.b.x, s.b.y) - sA] } },
    b: { init: P0(sB, -0.5), phases: [
      { end: "K", acc, dur: () => T2, force: () => acc, until: (s) => s.b.y <= 0 },
    ], record: { AB: ["K", () => sB - sA] } },
  },
  order: { a: ["top", "K"], b: ["K"] },
  answers: { "a.up": [0.1, 1e-3], "b.AB": [sB - sA, 1e-6] },
  parts: [
    { to: (m) => m.events["a.K"], pace: 0.25, caption: "בניסוי הראשון הגוף עולה, נעצר לרגע ומחליק חזרה עד K. לאן הכיוון החיובי?" },
    { to: (m) => m.events["a.K"], pace: 0.25, holds: (m) => [{ at: m.events["a.top"], label: "v = 0" }], caption: "מהשיא ועד K: איזה שטח בגרף מתאים לדרך הזו?" },
    { to: (m) => m.events["a.K"], pace: 0.25, caption: "כמה רחוקה נקודת ההתחלה A מהתחתית K?" },
    { to: (m) => m.events["b.K"], pace: 0.25, caption: "בניסוי השני הגוף יוצא מ-B במורד, ומגיע ל-K אחרי 0.62 שניות. כמה רחוקה B מ-A?" },
    { to: (m) => m.events["a.K"], pace: 0.25, caption: "עם חיכוך: בעלייה החיכוך והכובד באותו כיוון, ובירידה בכיוונים הפוכים. מה זה עושה לשיפועים בגרף?" },
  ],
  draw: (P, m, t, part) => {
    const L = 1.4;
    P.poly([[0, 0], [L * c, L * sn], [L * c, 0]], { tone: "line", fill: "soft", w: 1.6, close: true });
    P.ground(0, -0.15, 1.35);
    P.mono(0, 0, "K", { tone: "data", size: 12, dyPx: 14 });
    P.mono(sA * c, sA * sn, "A", { tone: "data", size: 12, dxPx: -10, dyPx: -10 });
    if (part === 3) P.mono(sB * c, sB * sn, "B", { tone: "data", size: 12, dxPx: -10, dyPx: -10 });
    const s = m.state(t)[part === 3 ? "b.b" : "a.b"];
    P.block(s.x, s.y, { wPx: 26, hPx: 16, angle: -th, label: "" });
    const v = Math.hypot(s.vx, s.vy);
    if (v > 1e-6) P.arrowPx(s.x, s.y + 0.05, s.vx * 40, -s.vy * 40, { tone: "vel", label: "v" });
    P.arrowPx(1.0, 0.68, 30 * c, -30 * sn, { tone: "data", label: "+" });
    if (part === 1) askLabel(P, sA * c, sA * sn, "Δs = ?", 18, -40);
    if (part === 2) askLabel(P, sA * c / 2, sA * sn / 2, "AK = ?", -20, 24);
    if (part === 3) askLabel(P, sB * c, sB * sn, "AB = ?", -60, -20);
    if (part === 4) askLabel(P, 0.3, 0.6, "?", 0, 0);
  },
});
