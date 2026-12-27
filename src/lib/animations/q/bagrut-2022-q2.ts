import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2022 q2: trial 1, a box M on a smooth level track pulled by m₁ = M/3 over a pulley: a = g/4 (drawn with M = 0.9 kg,
 * the solution's example mass; the motion does not depend on it). Trial 2: the track tilted at α with sin α = 1/4
 * (14.48°); the box is pushed up at 1.5 m/s (the speed is not given, any speed shows the same acceleration), slows at
 * g/4, stops for a moment and slides back. Trial 3: the box with a body inside it, tied to its wall, slides down from
 * rest; both have the same acceleration g·sin α, so the string stays slack.
 */
const g = 10, a = g / 4, al = Math.asin(0.25), c = Math.cos(al), sn = Math.sin(al), v0 = 1.5, L = 0.8;
const down = [-a * c, -a * sn] as [number, number];
export const spec = storySpec({
  id: "bagrut-2022-q2",
  view: { x0: -0.2, x1: 1.4, y0: -0.25, y1: 0.55 },
  scale: 1,
  scenarios: {
    a: { init: { M: body(0.1, 0), m: body(1.05, -0.05) }, phases: [
      { end: "end", acc: { M: [a, 0], m: [0, -a] }, dur: () => 0.6, force: () => ({ M: [a, 0], m: [0, -a] }), until: (_s, t) => t >= 0.6 - 1e-12 },
    ], record: { a: ["end", (s) => s.M.vx / 0.6] } },
    d: { init: { M: body(0.05 * c, 0.05 * sn, v0 * c, v0 * sn) }, phases: [
      { end: "top", acc: { M: down }, dur: () => v0 / a, force: () => ({ M: down }), until: (s) => s.M.vx <= 0 },
      { end: "back", acc: { M: down }, dur: () => v0 / a, force: () => ({ M: down }), until: (s) => s.M.y <= 0.05 * sn },
    ], record: { s: ["top", (s) => Math.hypot(s.M.x, s.M.y)] } },
    f: { init: { M: body(L * c, L * sn), b: body(L * c, L * sn) }, phases: [
      { end: "low", acc: { M: down, b: down }, dur: () => Math.sqrt((2 * (L - 0.1)) / a), force: () => ({ M: down, b: down }), until: (s) => s.M.y <= 0.1 * sn },
    ], record: { gap: ["low", (s) => Math.hypot(s.M.x - s.b.x, s.M.y - s.b.y)] } },
  },
  order: { a: ["end"], d: ["top", "back"], f: ["low"] },
  answers: { "a.a": [a, 1e-6], "d.s": [0.05 + (v0 * v0) / (2 * a), 1e-3], "f.gap": [0, 1e-6] },
  parts: [
    { to: (m) => m.events["a.end"], pace: 0.6, caption: "המשקולת יורדת ומושכת את התיבה על המסילה החלקה. אילו כוחות פועלים על כל גוף?" },
    { to: (m) => m.events["a.end"], pace: 0.6, caption: "התאוצה היא רבע מתאוצת הכובד. מה זה אומר על היחס בין המסות?" },
    { to: (m) => m.events["a.end"], pace: 0.6, caption: "כשמחזיקים את התיבה, ואחרי שמשחררים: מתי החוט מתוח יותר?" },
    { to: (m) => m.events["d.back"], pace: 0.6, caption: "דוחפים את התיבה במעלה המסילה המשופעת, והיא מאטה ברבע מתאוצת הכובד. מה זווית השיפוע?" },
    { to: (m) => m.events["d.back"], pace: 0.6, holds: (m) => [{ at: m.events["d.top"], label: "v = 0" }], caption: "ברגע אחד התיבה עוצרת. האם באותו רגע גם התאוצה שלה אפס?" },
    { to: (m) => m.events["f.low"], pace: 0.6, caption: "גוף בתוך התיבה, קשור לדופן בחוט. שניהם מחליקים יחד. האם החוט מושך?" },
  ],
  draw: (P, m, t, part) => {
    const st = m.state(t);
    if (part <= 2) {
      P.line(-0.2, 0, 1.0, 0, { tone: "line", w: 3 });
      P.circle(1.02, 0.02, 7, { tone: "line" });
      const M = st["a.M"], w = st["a.m"];
      P.block(M.x, 0.05, { wPx: 44, hPx: 28, label: "M" });
      P.line(M.x + 0.07, 0.05, 1.02, 0.05, { tone: "line", w: 1.5 });
      P.line(1.045, 0.03, 1.045, w.y + 0.05, { tone: "line", w: 1.5 });
      P.block(1.045, w.y, { wPx: 24, hPx: 22, label: "m₁" });
      if (part === 0) askLabel(P, M.x, 0.05, "כוחות?", 0, -40);
      if (part === 1) askLabel(P, 1.045, w.y, "m₁ = ?", 20, 0);
      if (part === 2) askLabel(P, 1.045, 0.0, "T₁ / T₂ = ?", 20, -20);
    } else {
      P.ground(0, -0.2, 1.4);
      P.line(0, 0, 1.3 * c, 1.3 * sn, { tone: "line", w: 2.4 });
      P.mono(0.25, 0, "α", { tone: "data", size: 12, dyPx: -6 });
      const M = st[part === 5 ? "f.M" : "d.M"];
      P.block(M.x, M.y + 0.04, { wPx: 30, hPx: 20, angle: -al, label: part === 5 ? "" : "M" });
      if (part === 5) { const b = st["f.b"]; P.block(b.x, b.y + 0.035, { wPx: 12, hPx: 10, angle: -al, tone: "runner", label: "" }); }
      if (Math.hypot(M.vx, M.vy) > 1e-6) P.arrowPx(M.x, M.y + 0.14, M.vx * 30, -M.vy * 30, { tone: "vel", label: "v" });
      if (part === 3) askLabel(P, 0.25, 0, "α = ?", 10, -20);
      if (part === 4 && t >= m.events["d.top"] - 1e-9) askLabel(P, M.x, M.y, "a = ?", 0, -40);
      if (part === 5) askLabel(P, M.x, M.y, "T = ?", 0, -40);
    }
  },
});
