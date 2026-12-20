import { body } from "../engine";
import { askLabel, fallPhase, storySpec } from "../kits";

/**
 * 2026 q1: a ball bouncing up from a table, photographed every 0.04 s (table A in the question). The model uses the
 * trend line of the students' v(t) graph (table B): v0 ≈ 3.09 m/s up and a ≈ −10.33 m/s² (least squares over the six
 * velocities), up positive, the table at y = 0. The strobe dots are the measured heights of table A.
 */
const TA = [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.28, 0.32, 0.36, 0.4];
const YA = [0, 0.11, 0.2, 0.29, 0.35, 0.4, 0.43, 0.45, 0.45, 0.43, 0.4];
const TB = [0.08, 0.12, 0.2, 0.28, 0.32, 0.36];
const VB = TB.map((t) => { const i = TA.indexOf(t); return (YA[i + 1] - YA[i - 1]) / 0.08; });
const tm = TB.reduce((a, b) => a + b) / 6, vm = VB.reduce((a, b) => a + b) / 6;
const a = TB.reduce((s, t, i) => s + (t - tm) * (VB[i] - vm), 0) / TB.reduce((s, t) => s + (t - tm) ** 2, 0);
const v0 = vm - a * tm;
export const spec = storySpec({
  id: "bagrut-2026-q1",
  view: { x0: -0.45, x1: 0.45, y0: -0.08, y1: 0.6 },
  scale: 0.5,
  story: {
    init: { b: body(0, 0, 0, v0) },
    phases: [
      { end: "top", acc: { b: [0, a] }, dur: (s) => -s.b.vy / a, force: () => ({ b: [0, a] }), until: (s) => s.b.vy <= 0 },
      fallPhase({ end: "land", body: "b", ay: a, toY: 0 }),
    ],
    record: { vLand: ["land", (s) => -s.b.vy], yTop: ["top", (s) => s.b.y] },
  },
  order: ["top", "land"],
  answers: { vLand: [3.0911016949152543, 1e-3], yTop: [v0 * v0 / (2 * -a), 1e-6] },
  parts: [
    { to: () => 0.12, pace: 8, caption: "הכדור עולה מהשולחן, ומצלמים אותו כל 0.04 שנייה. מה המהירות שלו ברגע 0.08 שנייה?" },
    { to: () => 0.4, pace: 5, caption: "בכל רגע בטבלה ב: מה המהירות, לפי המדידה שלפניו והמדידה שאחריו?" },
    { to: () => 0.4, pace: 5, caption: "איך נראות המהירויות על גרף, ואיזה קו עובר הכי קרוב לכולן?" },
    { to: () => 0.12, pace: 8, caption: "קו המגמה ברגע אפס: באיזו מהירות הכדור עזב את השולחן?" },
    { to: (m) => m.events.land, pace: 5, caption: "השיפוע של קו המגמה: מה התאוצה של הכדור, בגודל ובכיוון?" },
    { to: (m) => m.events.top, pace: 5, caption: "אם יש התנגדות אוויר קבועה: איזה גרף מהירות-זמן מתאים לכדור?" },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -0.4, 0.4);
    P.line(0.2, 0, 0.2, 0.5, { tone: "line", w: 2 });
    for (let k = 1; k <= 5; k++) { P.line(0.2, k * 0.1, 0.23, k * 0.1, { tone: "line", w: 1 }); P.mono(0.25, k * 0.1, (k / 10).toFixed(1), { tone: "data", size: 10, anchor: "start" }); }
    TA.forEach((tt, i) => { if (tt <= t + 1e-9) P.circle(-0.15, YA[i], 3, { fill: "data" }); });
    const b = m.state(t).b;
    P.ball(0, b.y, { rPx: 8 });
    if (part === 0 && t >= 0.08 - 1e-9) askLabel(P, 0, YA[2], "v(0.08) = ?", -20, -16);
    if (part === 1 || part === 2) askLabel(P, 0, b.y, "v(t) ?", -20, -16);
    if (part === 3) askLabel(P, 0, 0, "v₀ = ?", -20, -16);
    if (part === 4) askLabel(P, 0, b.y, "a = ?", -20, -16);
    if (part === 5) askLabel(P, 0, b.y, "v(t) ?", -20, -16);
  },
});
