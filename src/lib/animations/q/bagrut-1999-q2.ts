import { body } from "../engine";
import { askSpan, askLabel, storySpec } from "../kits";

/**
 * 1999 q2: A (3 kg) and B (2 kg) over a pulley, held at rest 3.5 m above the floor until t = 2 s; from 2 s to 4 s a
 * person pushes B down with 15 N; at 4 s the person lets go. B comes closest to the floor 0.5 m above it.
 */
const g = 10, mA = 3, mB = 2, P0 = 15, H = 3.5;
// build 2: each body with the string tension T (A up positive: T − mA·g = mA·aA; B: T − mB·g − push = mB·aB; aB = −aA)
const tied = (push: number): Record<string, [number, number]> => {
  const T = (mA * (mB * g + push) + mA * mB * g) / (mA + mB);
  return { A: [0, (T - mA * g) / mA], B: [0, (T - mB * g - push) / mB] };
};
const a1 = (mB * g + P0 - mA * g) / (mA + mB), a2 = (mA * g - mB * g) / (mA + mB);
export const spec = storySpec({
  id: "bagrut-1999-q2",
  view: { x0: -6, x1: 6, y0: -0.4, y1: 8.4 },
  scale: 8,
  story: {
    init: { A: body(0.5, H, 0, 0), B: body(-0.5, H, 0, 0) },
    phases: [
      { end: "push", acc: {}, dur: () => 2, force: () => ({}), until: (_s, t) => t >= 2 - 1e-12 },
      { end: "letGo", acc: { A: [0, a1], B: [0, -a1] }, dur: () => 2, force: () => tied(P0), until: (_s, t) => t >= 4 - 1e-12 },
      { end: "lowest", acc: { A: [0, -a2], B: [0, a2] }, dur: (s) => -s.B.vy / a2, force: () => tied(0), until: (s) => s.B.vy >= 0 },
      { end: "Afloor", acc: { A: [0, -a2], B: [0, a2] }, dur: (s) => Math.sqrt((2 * s.A.y) / a2), force: () => tied(0), until: (s) => s.A.y <= 0, jump: (s) => { s.A.vy = 0; s.B.vy = 0; } },
    ],
    record: { aPush: ["letGo", (s) => -s.B.vy / 2], aFree: ["lowest", (s) => 0 * s.B.y + a2], yMin: ["lowest", (s) => s.B.y] },
  },
  order: ["push", "letGo", "lowest", "Afloor"],
  answers: { aPush: [1, 1e-9], yMin: [0.5, 1e-9] },
  parts: [
    { to: () => 2, pace: 1, caption: "אדם מחזיק את B, ושני הגופים במנוחה. מה המתיחות בחוט?",
      holds: () => [{ at: 1.2, label: "החוק הראשון של ניוטון: מנוחה, הכוחות על כל גוף מתאזנים", secs: 1.8 }] },
    { from: () => 1.6, to: () => 4, pace: 1, caption: "מ-t = 2 s האדם דוחף את B כלפי מטה ב-15 N. מה גודל התאוצה?",
      holds: () => [{ at: 2, label: "היד מתחילה לדחוף: החוק השני של ניוטון, יש תאוצה", where: [-0.5, H] }] },
    { from: () => 1.6, to: () => 4, pace: 1, caption: "באותו זמן, מה המתיחות בחוט?" },
    { from: () => 3.6, to: (m) => m.events.lowest, pace: 1, caption: "ב-t = 4 s האדם עוזב. B עוד נע למטה, אבל משהו משתנה. מה התאוצה עכשיו?",
      holds: (m) => [{ at: 4, label: "היד עוזבת: נשארים רק המתיחות והכובד, והתאוצה מתהפכת", where: [-0.5, m.state(4).B.y] }] },
    { to: (m) => m.events.lowest + 0.4, pace: 1, caption: "B יורד, מאט ונעצר לרגע. מה המרחק הקטן ביותר בין B לרצפה?",
      holds: (m) => [{ at: 4, label: "היד עוזבת", where: [-0.5, m.state(4).B.y] }, { at: m.events.lowest, label: "B נעצר לרגע: הכי קרוב לרצפה", where: [-0.5, m.state(m.events.lowest).B.y] }] },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -5.5, 5.5);
    P.line(-2, 8.3, 2, 8.3, { tone: "line", w: 3 });
    P.line(0, 8.3, 0, 8.1, { tone: "line", w: 1.4 });
    P.pulley(0, 7.85, 18);
    const s = m.state(t);
    // as in the question's drawing: B on the left, A on the right
    const xA = 0.5, xB = -0.5;
    P.line(xA, 7.85, xA, s.A.y + 0.45, { tone: "line", w: 1.4 });
    P.line(xB, 7.85, xB, s.B.y + 0.4, { tone: "line", w: 1.4 });
    P.block(xA, s.A.y, { wPx: 30, hPx: 32, label: "A" });
    P.block(xB, s.B.y, { wPx: 26, hPx: 28, label: "B", tone: "b2" });
    // the masses are data: next to the bodies
    P.mono(xA, s.A.y, "3 kg", { tone: "data", size: 11, dxPx: 26, anchor: "start" });
    P.mono(xB, s.B.y, "2 kg", { tone: "data", size: 11, dxPx: -20, dyPx: 24, anchor: "end" });
    // the positive direction differs per body, by the system's motion: A up, B down
    P.arrowPx(xA + 1.0, s.A.y - 0.2, 0, -24, { tone: "text", w: 1.6, label: "+" });
    P.arrowPx(xB - 0.9, s.B.y + 0.3, 0, 24, { tone: "text", w: 1.6, label: "+" });
    if (t < 2) {
      // a person on a stand holds B at rest
      const px = -2.3, feet = H - 0.55;
      P.poly([[px - 0.55, 0], [px + 0.55, 0], [px + 0.55, feet], [px - 0.55, feet]], { tone: "line", fill: "soft", w: 1.4 });
      P.person(px, feet, t, { facing: 1 });
      P.line(px + 0.2, feet + 0.54, xB - 0.3, s.B.y, { tone: "runner", w: 2.2 });
      if (part === 0) P.heb(px, feet, "אדם מחזיק את B", { tone: "runner", size: 12, dyPx: -54 });
    } else if (t < 4) {
      // a hand on top of B pushes it down with 15 N
      const hx = P.sx(xB), hy = P.sy(s.B.y) - 22;
      P.path([[hx - 9, hy], [hx + 9, hy], [hx + 9, hy - 7], [hx - 9, hy - 7], [hx - 9, hy]], { tone: "runner", w: 2.2 });
      for (const fx of [-6, -2, 2, 6]) P.path([[hx + fx, hy], [hx + fx, hy + 5]], { tone: "runner", w: 2 });
      P.path([[hx, hy - 7], [hx - 26, hy - 34]], { tone: "runner", w: 3 });
      P.arrowPx(xB, s.B.y + 0.2, -40, 0, { tone: "runner", label: "F = 15 N" });
    }
    // the height at the start is data (parts that need it)
    if ((part === 0 || part === 4) && t < 0.8) P.dim(1.9, 0, 1.9, H, "3.5 m", { offPx: 0 });
    for (const [b, x] of [[s.A, 2.4], [s.B, -2.0]] as const) if (Math.abs(b.vy) > 0.05 && part !== 3) P.arrowPx(x, b.y + 0.3, 0, -b.vy * 14, { tone: "vel", label: "V" });
    // the acceleration's direction: what changes when the push stops (no value)
    if (part === 1 || part === 2 || part === 3) {
      const up = t < 4 ? 1 : -1;
      if (t >= 2) { P.arrowPx(3.1, s.A.y, 0, -up * 26, { tone: "force", label: "a" }); P.arrowPx(-2.6, s.B.y, 0, up * 26, { tone: "force", label: "a" }); }
    }
    if (part === 3 && t >= 4) {
      // the forces on each body once the hand is gone: tension up, weight down (lengths in proportion, no values)
      const T = (2 * mA * mB * g) / (mA + mB), k = 1.3;
      P.arrowPx(xA, s.A.y + 0.4, 0, -T * k, { tone: "force", label: "T" });
      P.arrowPx(xA, s.A.y - 0.4, 0, mA * g * k, { tone: "force", label: "m₁g" });
      P.arrowPx(xB, s.B.y + 0.35, 0, -T * k, { tone: "force", label: "T" });
      P.arrowPx(xB, s.B.y - 0.35, 0, mB * g * k, { tone: "force", label: "m₂g" });
    }
    if (part === 0) { P.arrowPx(xA, s.A.y + 0.5, 0, -26, { tone: "ask", label: "T" }); P.arrowPx(xB, s.B.y + 0.45, 0, -26, { tone: "ask", label: "T" }); askLabel(P, 0, 6.6, "T = ?", 30, 0); }
    if (part === 1 && t >= 2) askLabel(P, xA, s.A.y, "a = ?", 70, -10);
    if (part === 2 && t >= 2) askLabel(P, xA, s.A.y, "T = ?", 70, -10);
    if (part === 3 && t >= 4) askLabel(P, xA, s.A.y, "a = ?", 70, -10);
    if (part === 4 && t >= m.events.lowest - 1e-9) askSpan(P, -2.4, 0, s.B.y, "d = ?", 0);
  },
});
