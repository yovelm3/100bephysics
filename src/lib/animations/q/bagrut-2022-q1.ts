import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2022 q1: a car from rest along a straight road, following the v–t graph: 2 m/s² up to 6 s (12 m/s), then the
 * points of the graph (13, 13.5, 13.8, 14 m/s at 7–10 s), joined by straight pieces (a constant acceleration in each
 * second, the same straight pieces as the trapezoids of the solution), then 14 m/s to 13 s. Scenario b: at 14 m/s the
 * driver sees a ball, reacts after 0.75 s and brakes at 3.5 m/s² for 4 s: 38.5 m in all.
 */
const PTS: [number, number][] = [[0, 0], [6, 12], [7, 13], [8, 13.5], [9, 13.8], [10, 14], [13, 14]];
const accs = PTS.slice(1).map(([t, v], i) => [(v - PTS[i][1]) / (t - PTS[i][0]), t - PTS[i][0], t] as const);
const area = PTS.slice(1).reduce((s, [t, v], i) => s + ((t - PTS[i][0]) * (v + PTS[i][1])) / 2, 0);
export const spec = storySpec({
  id: "bagrut-2022-q1",
  view: { x0: -8, x1: 145, y0: -10, y1: 30 },
  scale: 130,
  scenarios: {
    a: { init: { c: body(0, 0) }, phases: accs.map(([a, d, t], i) => ({ end: `t${i}`, acc: { c: [a, 0] as [number, number] }, dur: () => d, force: () => ({ c: [a, 0] as [number, number] }), until: (_s: unknown, tt: number) => tt >= t - 1e-12 })), record: { x: [`t${accs.length - 1}`, (s) => s.c.x] } },
    b: { init: { c: body(0, 0, 14, 0) }, phases: [
      { end: "brake", acc: { c: [0, 0] }, dur: () => 0.75, force: () => ({ c: [0, 0] }), until: (_s, t) => t >= 0.75 - 1e-12 },
      { end: "stop", acc: { c: [-3.5, 0] }, dur: () => 4, force: (s) => ({ c: [s.c.vx > 0 ? -3.5 : 0, 0] }), until: (s) => s.c.vx <= 1e-9, jump: (s) => { s.c.vx = 0; } },
    ], record: { d: ["stop", (s) => s.c.x] } },
  },
  order: { a: accs.map((_, i) => `t${i}`), b: ["brake", "stop"] },
  answers: { "a.x": [area, 1e-3], "b.d": [38.5, 1e-3] },
  parts: [
    { to: (m) => m.events["a.t5"], pace: 2, holds: (m) => [{ at: m.events["a.t0"], label: "6 s" }, { at: m.events["a.t4"], label: "10 s" }], caption: "המכונית מאיצה, ואחר כך נוסעת במהירות קבועה. איך רואים בגרף איזה סוג תנועה יש בכל שלב?" },
    { to: (m) => m.events["a.t0"], pace: 2, caption: "בשש השניות הראשונות המכונית מאיצה הכי חזק. האם זה קרוב למה שהיצרנים מבטיחים?" },
    { to: (m) => m.events["a.t5"], pace: 2, caption: "כמה מטרים עברה המכונית ב-13 שניות? השטח מתחת לגרף יספר." },
    { to: (m) => m.events["b.stop"], pace: 1, holds: (m) => [{ at: m.events["b.brake"], label: "בלימה" }], caption: "הנהג רואה כדור, ורק אחרי רגע לוחץ על הבלם. כמה זמן נמשכת הבלימה?" },
    { to: (m) => m.events["b.stop"], pace: 1, holds: (m) => [{ at: m.events["b.brake"], label: "בלימה" }], caption: "גם בזמן התגובה המכונית ממשיכה לנסוע. כמה מטרים היא עוברת עד שהיא נעצרת?" },
    { to: (m) => m.events["b.stop"], pace: 1, caption: "אם נוסעים לאט יותר ב-10 קמ\"ש, האם מרחק הבלימה תמיד קטן פי שניים?" },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -8, 145);
    const c = m.state(t)[part >= 3 ? "b.c" : "a.c"];
    P.block(c.x, 1.2, { wPx: 40, hPx: 18, label: "" });
    if (c.vx > 1e-6) P.arrowPx(c.x, 5, c.vx * 3, 0, { tone: "vel", label: "v" });
    if (part >= 3) P.circle(55, 0.6, 5, { fill: "runner" });
    if (part === 0) askLabel(P, c.x, 1.2, "?", 0, -40);
    if (part === 1) askLabel(P, c.x, 1.2, "a = ?", 0, -40);
    if (part === 2) askLabel(P, 60, 15, "v̄ = ?", 0, 0);
    if (part === 3) askLabel(P, c.x, 1.2, "t = ?", 0, -40);
    if (part === 4 && t >= m.events["b.stop"] - 1e-9) askLabel(P, c.x / 2, 0, "Δx = ?", 0, 30);
    if (part === 5) askLabel(P, 20, 15, "d ?", 0, 0);
  },
});
