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
  view: { x0: -9, x1: 9, y0: -1.2, y1: 11.9 },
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
    { from: () => 1.6, to: () => 4, pace: 1, caption: "מ-t = 2 s האדם דוחף את B כלפי מטה ב-15 N. מה התאוצה ומה המתיחות בחוט?",
      holds: () => [{ at: 2, label: "היד מתחילה לדחוף: החוק השני של ניוטון, יש תאוצה" }] },
    { from: () => 3.6, to: () => 4.5, pace: 1, caption: "ב-t = 4 s האדם עוזב. B עוד נע למטה, אבל משהו משתנה. מה התאוצה עכשיו?",
      holds: (m) => [{ at: 4, label: "היד עוזבת: נשארים רק המתיחות והכובד, והתאוצה מתהפכת" }] },
    { to: (m) => m.events.lowest + 0.4, pace: 1, caption: "B יורד, מאט ונעצר לרגע. מה המרחק הקטן ביותר בין B לרצפה?",
      holds: (m) => [{ at: 4, label: "היד עוזבת" }, { at: m.events.lowest, label: "B נעצר לרגע: הכי קרוב לרצפה" }] },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -8.5, 8.5);
    // the pulley is high enough that the force arrows on A never reach it
    P.line(-2, 10.45, 2, 10.45, { tone: "line", w: 3 });
    P.line(0, 10.45, 0, 10.2, { tone: "line", w: 1.4 });
    P.pulley(0, 9.8, 18);
    const s = m.state(t);
    // as in the question's drawing: B on the left, A on the right
    const xA = 0.77, xB = -0.77;
    P.line(xA, 9.8, xA, s.A.y + 1.3, { tone: "line", w: 1.4 });
    P.line(xB, 9.8, xB, s.B.y + 1.15, { tone: "line", w: 1.4 });
    P.block(xA, s.A.y, { wPx: 30, hPx: 32, label: "A" });
    P.block(xB, s.B.y, { wPx: 26, hPx: 28, label: "B", tone: "b2" });
    // the masses are data: next to the bodies
    P.mono(xA, s.A.y, "3 kg", { tone: "data", size: 11, dxPx: 22, dyPx: -12, anchor: "start" });
    P.mono(xB, s.B.y, "2 kg", { tone: "data", size: 11, dxPx: -20, dyPx: -10, anchor: "end" });
    // each kind of arrow has its own column beside the bodies: positive direction, velocity, acceleration
    const COL = { plus: 82, v: 112, a: 146 };
    const col = (x: number, y: number, side: 1 | -1, off: number, len: number, o: { tone: "text" | "vel" | "force"; w?: number; label: string }) => {
      const X = P.sx(x) + side * off, Y = P.sy(y) - 28;
      P.arrowScreen(X, Y + len / 2, X, Y - len / 2, o);
      P.textPx(X, len > 0 ? Y - len / 2 - 6 : Y - len / 2 + 18, o.label, { tone: o.tone, size: 13, weight: 700 });
    };
    // the positive direction differs per body, by the system's motion: A up, B down
    if (part > 0 && t >= 2) {
      col(xA, s.A.y, 1, COL.plus, 24, { tone: "text", w: 1.6, label: "+" });
      col(xB, s.B.y, -1, COL.plus, -24, { tone: "text", w: 1.6, label: "+" });
    }
    // part a is about the rest before the push: the person stays to its last frame
    if (t < 2 || part === 0) {
      // a person on a stand holds B at rest
      const px = -5.2, feet = H - 0.75;
      P.poly([[px - 0.6, 0], [px + 0.6, 0], [px + 0.6, feet], [px - 0.6, feet]], { tone: "line", fill: "soft", w: 1.4 });
      P.person(px, feet, t, { facing: 1 });
      P.line(px + 0.3, s.B.y + 0.1, xB - 0.55, s.B.y + 0.1, { tone: "runner", w: 2.2 });
      if (part === 0) P.heb(px, feet, "אדם מחזיק את B", { tone: "runner", size: 12, dyPx: -62 });
    } else if (t < 4) {
      // a hand on top of B pushes it down with 15 N: the force arrow points down
      const hx = P.sx(xB), hy = P.sy(s.B.y) - 28;
      P.path([[hx - 9, hy], [hx + 9, hy], [hx + 9, hy - 7], [hx - 9, hy - 7], [hx - 9, hy]], { tone: "runner", w: 2.2 });
      for (const fx of [-6, -2, 2, 6]) P.path([[hx + fx, hy], [hx + fx, hy + 5]], { tone: "runner", w: 2 });
      P.path([[hx - 9, hy - 4], [hx - 46, hy - 4]], { tone: "runner", w: 3 });
      P.arrowScreen(hx - 30, hy - 46, hx - 30, hy - 12, { tone: "runner", w: 3 });
      P.textPx(hx - 40, hy - 28, "F = 15 N", { tone: "runner", size: 13, anchor: "end", weight: 700 });
    }
    // the height at the start is data (parts that need it)
    if ((part === 0 || part === 3) && t < 0.8) P.dim(6, 0, 6, H, "3.5 m", { offPx: 0 });
    // velocity: up is drawn up (A), down is drawn down (B)
    if (part !== 2) for (const [b, x, side] of [[s.A, xA, 1], [s.B, xB, -1]] as const) if (Math.abs(b.vy) > 0.2) col(x, b.y, side, COL.v, b.vy * 14, { tone: "vel", label: "V" });
    // the acceleration's direction: what changes when the push stops (no value)
    if ((part === 1 || part === 2) && t >= 2) {
      const up = t < 4 ? 1 : -1;
      col(xA, s.A.y, 1, COL.a, up * 28, { tone: "force", label: "a" });
      col(xB, s.B.y, -1, COL.a, -up * 28, { tone: "force", label: "a" });
    }
    // a vertical force from a screen point, its letter beside the tip so the string never crosses it
    const force = (x: number, yPx: number, len: number, label: string, side: 1 | -1, tone: "force" | "ask") => {
      const X = P.sx(x);
      P.arrowScreen(X, yPx, X, yPx - len, { tone });
      P.textPx(X + side * 9, yPx - len + (len > 0 ? 10 : -7), label, { tone, size: 13, anchor: side > 0 ? "start" : "end", weight: 700 });
    };
    const topA = P.sy(s.A.y) - 32, topB = P.sy(s.B.y) - 28;
    if (part === 2 && t >= 4) {
      // the forces on each body once the hand is gone: tension up, weight down from the center (lengths in proportion, no values)
      const T = (2 * mA * mB * g) / (mA + mB), k = 1.1;
      force(xA, topA, T * k, "T", 1, "force");
      force(xA, topA + 25, -mA * g * k, "m₁g", 1, "force");
      force(xB, topB, T * k, "T", -1, "force");
      force(xB, topB + 22, -mB * g * k, "m₂g", -1, "force");
    }
    const ask = (text: string) => askLabel(P, 4.6, 8.8, text, 0, 0);
    if (part === 0) { force(xA, topA, 28, "T", 1, "ask"); force(xB, topB, 28, "T", -1, "ask"); ask("T = ?"); }
    if (part === 1 && t >= 2) ask("a = ?, T = ?");
    if (part === 2 && t >= 4) ask("a = ?");
    if (part === 3 && t >= m.events.lowest - 1e-9) { askSpan(P, -7.6, 0, s.B.y, "", 0); P.textPx(P.sx(-7.6) + 8, P.sy(s.B.y) - 4, "d = ?", { tone: "ask", size: 14, anchor: "start", weight: 700 }); }
  },
});
