import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2026 q2: Atwood's machine, released from rest; m1 goes down 1 m in the first second, so a = 2 m/s² and
 * m1/m2 = (g + a)/(g − a). The masses are drawn as equal boxes so that the picture does not give the ratio away.
 * Build 1: x = a·t²/2. Build 2: each mass from its own forces, with the tension of the string.
 */
const g = 10, a = 2, ratio = (g + a) / (g - a), m2 = 1, m1 = ratio * m2;
export const spec = storySpec({
  id: "bagrut-2026-q2",
  view: { x0: -1.3, x1: 1.3, y0: -0.1, y1: 2.9 },
  scale: 1,
  story: {
    init: { b1: body(0, 0, 0, 0), b2: body(0, 0, 0, 0) },
    phases: [
      { end: "oneSec", acc: { b1: [0, -a], b2: [0, a] }, dur: () => 1, force: () => { const T = (2 * m1 * m2 * g) / (m1 + m2); return { b1: [0, (T - m1 * g) / m1], b2: [0, (T - m2 * g) / m2] }; }, until: (_s, t) => t >= 1 - 1e-12 },
    ],
    record: { d: ["oneSec", (s) => -s.b1.y], ratio: ["oneSec", (s) => (g - s.b1.vy) / (g + s.b1.vy)] },
    tail: 0.2,
  },
  order: ["oneSec"],
  answers: { d: [1, 1e-6], ratio: [1.5, 1e-6] },
  parts: [
    { to: (m) => m.events.oneSec, pace: 2, caption: "שתי מסות תלויות על חוט שעובר מעל גלגלת. אילו כוחות פועלים על כל מסה?" },
    { to: (m) => m.events.oneSec, pace: 2, caption: "ביטוי (i): התאוצה גדולה מ-g כש-m₁ גדולה מ-m₂. איזה עיקרון פיזיקלי פוסל אותו?" },
    { to: (m) => m.events.oneSec, pace: 2, caption: "ביטוי (ii): מה היחידות שלו? איזה עיקרון פוסל אותו?" },
    { to: (m) => m.events.oneSec, pace: 2, caption: "מה התאוצה של המערכת, לפי m₁, m₂ ו-g?" },
    { to: (m) => m.events.oneSec, pace: 1.5, caption: "בשנייה הראשונה m₁ עוברת מטר אחד. מה היחס בין המסות?" },
    { to: (m) => m.events.oneSec, pace: 2, caption: "m₁ יורדת ו-m₂ עולה. למה גודל התאוצה של שתיהן שווה?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t), px = 0, py = 2.45, rr = 0.3;
    P.line(-1, 2.8, 1, 2.8, { tone: "line", w: 3 });
    P.line(px, 2.8, px, py, { tone: "line", w: 2 });
    P.pulley(px, py, 18);
    const y1 = 1.7 + s.b1.y, y2 = 0.7 + s.b2.y;
    P.line(px - rr, py, px - rr, y1 + 0.12, { tone: "line", w: 1.4 });
    P.line(px + rr, py, px + rr, y2 + 0.12, { tone: "line", w: 1.4 });
    P.block(px - rr, y1, { wPx: 34, hPx: 30, base: false, label: "m₁" });
    P.block(px + rr, y2, { wPx: 34, hPx: 30, base: false, label: "m₂", tone: "b2" });
    if (part === 0) { askLabel(P, px - rr, y1, "?", -36, 0); askLabel(P, px + rr, y2, "?", 36, 0); }
    if (part === 1 || part === 2 || part === 3 || part === 5) askLabel(P, px - rr, y1, "a ?", -40, 0);
    if (part === 4) { P.dim(px - rr - 0.35, 1.7, px - rr - 0.35, 0.7, "1 m", { tone: "data" }); askLabel(P, px, 0.2, "m₁ / m₂ = ?", 0, 0); }
  },
});
