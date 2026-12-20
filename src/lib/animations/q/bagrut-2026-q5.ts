import { askLabel, collision, joinSpecs, spinMotion } from "../kits";

/**
 * 2026 q5: seen from above: a body M on a smooth floor, tied by a string of length L to the wall; a bullet hits it at
 * right angles to the string and sticks. The question gives only letters, so the numbers are for the drawing only:
 * M = 1 kg, m = 0.02 kg, v = 100 m/s, L = 1 m (first case). Build: a plastic collision, then a circle of radius L at the
 * common speed u = m·v/(M + m), shown for a quarter turn (until it would reach the wall).
 * Drawing: the string's end is at (0, 1) on the wall (the line y = 1); the body starts at (0, 0).
 */
const M = 1, m = 0.02, v = 100, L = 1, u = (m * v) / (M + m);
const hit = collision({
  id: "bagrut-2026-q5",
  a: { m, x: -0.6, v, w: 0.02 },
  b: { m: M, x: 0, v: 0, w: 0.16 },
  kind: "plastic",
  k: 4e4,
  tEnd: 0.02,
  answers: { va: [u, 1e-6], vb: [u, 1e-6] },
  view: { x0: -0.9, x1: 1.4, y0: -0.4, y1: 1.2 },
  parts: [
    { to: (mm) => mm.events.end, pace: 60, hideClock: true, caption: "הקליע נתקע בגוף. האם האנרגיה המכנית נשמרת בהתנגשות?" },
    { to: (mm) => mm.events.end, pace: 60, hideClock: true, caption: "מה המהירות המשותפת מיד אחרי ההתנגשות, בכל אחד משלושת המקרים?" },
  ],
  draw: (P, mm, t, part) => {
    const s = mm.state(t);
    P.line(-0.9, L, 1.4, L, { tone: "line", w: 4 });
    P.line(s.b.x, 0, 0, L, { tone: "line", w: 1.3 });
    P.block(s.b.x, 0, { wPx: 30, hPx: 30, base: false, label: "M" });
    if (t < mm.events.stick) P.circle(s.a.x, 0, 3, { fill: "runner" });
    if (part === 0) askLabel(P, s.b.x, 0, "E ?", 0, -34);
    if (part === 1 && t >= mm.events.stick - 1e-9) askLabel(P, s.b.x, 0, "u = ?", 0, -34);
  },
});
const spin = spinMotion({
  id: "bagrut-2026-q5",
  r: L,
  period: (2 * Math.PI * L) / u,
  laps: 1,
  answers: { a: [u * u / L, 1e-6] },
  view: { x0: -0.9, x1: 1.4, y0: -0.4, y1: 1.2 },
  parts: [
    { to: (mm) => mm.events.lap1 / 4, pace: 1, caption: "הגוף והקליע נעים במעגל סביב נקודת הקשירה. מה המתיחות בחוט, בכל מקרה?" },
    { to: (mm) => mm.events.lap1 / 4, pace: 1, caption: "באיזה מקרה הסיכוי הכי גדול שהחוט ייקרע?" },
    { to: (mm) => mm.events.lap1 / 4, pace: 1, caption: "ברבע סיבוב, עד הקיר: האם התנע של הגוף והקליע נשמר?" },
  ],
  draw: (P, c, _m, _t, part) => {
    const x = c.z, y = L - c.x, vx = c.vz, vy = -c.vx; // the circle's center at (0, L), the start at (0, 0)
    P.line(-0.9, L, 1.4, L, { tone: "line", w: 4 });
    P.ring(0, L, L, { tone: "idle", w: 1, dash: "4 4" });
    P.line(x, y, 0, L, { tone: "line", w: 1.3 });
    P.block(x, y, { wPx: 30, hPx: 30, base: false, label: "M" });
    const vs = 40 / Math.hypot(vx, vy);
    P.arrowPx(x, y, vx * vs, -vy * vs, { tone: "vel", label: "u" });
    if (part === 0) askLabel(P, x / 2, (y + L) / 2, "T = ?", 20, 0);
    if (part === 1) askLabel(P, x / 2, (y + L) / 2, "T max ?", 20, 0);
    if (part === 2) askLabel(P, x, y, "p ?", 0, -34);
  },
});
export const spec = joinSpecs("bagrut-2026-q5", [{ key: "c", spec: hit, parts: [0, 1] }, { key: "s", spec: spin, parts: [0, 1, 2] }]);
