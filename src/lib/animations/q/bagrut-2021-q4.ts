import { body, type State } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2021 q4: a 0.5 kg body pulled up a smooth slope (30°, A at 2 m, so AB = 4 m) by a force along it that is not
 * constant. F is not given; the model takes F that speeds the body up at 1 m/s² for the first 2 m and slows it at
 * 1 m/s² for the last 2 m, so it reaches A at rest (any such F gives the same works). Then it slides back from rest
 * (6.32 m/s at B) and stops on BC after 5 m, μ = 0.4.
 */
const g = 10, th = Math.PI / 6, h = 2, L = h / Math.sin(th), mu = 0.4, dec = mu * g;
const c = Math.cos(th), sn = Math.sin(th), up = (a: number) => [-a * c, a * sn] as [number, number];
const dn = [g * sn * c, -g * sn * sn] as [number, number];
const flat = (s: State) => { const v = Math.hypot(s.b.vx, s.b.vy); s.b.vx = v; s.b.vy = 0; s.b.y = 0; s.b.x = 0; };
const vB = Math.sqrt(2 * g * h);
export const spec = storySpec({
  id: "bagrut-2021-q4",
  view: { x0: -4.2, x1: 5.6, y0: -0.5, y1: 2.8 },
  scale: 1,
  story: {
    init: { b: body(0, 0) },
    phases: [
      { end: "mid", acc: { b: up(1) }, dur: () => 2, force: () => ({ b: up(1) }), until: (s) => s.b.y >= h / 2 },
      { end: "A", acc: { b: up(-1) }, dur: () => 2, force: () => ({ b: up(-1) }), until: (s) => s.b.vy <= 1e-9, jump: (s) => { s.b.vx = 0; s.b.vy = 0; } },
      { end: "B", acc: { b: dn }, dur: () => Math.sqrt((2 * L) / (g * sn)), force: () => ({ b: dn }), until: (s) => s.b.y <= 0, jump: flat },
      { end: "stop", acc: { b: [-dec, 0] }, dur: () => vB / dec, force: (s) => ({ b: [s.b.vx > 0 ? -dec : 0, 0] }), until: (s) => s.b.vx <= 1e-9, jump: (s) => { s.b.vx = 0; } },
    ],
    record: { yA: ["A", (s) => s.b.y], vB: ["B", (s) => s.b.vx], x: ["stop", (s) => s.b.x] },
  },
  order: ["mid", "A", "B", "stop"],
  answers: { yA: [h, 1e-3], vB: [vB, 1e-3], x: [(vB * vB) / (2 * dec), 1e-3] },
  parts: [
    { to: (m) => m.events.A, pace: 1, caption: "מושכים את הגוף במעלה המדרון. איזה כוח עובד, ואיזה לא?" },
    { to: (m) => m.events.A, pace: 1, caption: "הגוף מתחיל במנוחה ומגיע ל-A במנוחה. מה זה אומר על העבודה של כל הכוחות יחד?" },
    { to: (m) => m.events.A, pace: 1, caption: "הכוח F לא קבוע, ולכן אי אפשר לכפול כוח בדרך. איך בכל זאת מוצאים את העבודה שלו?" },
    { to: (m) => m.events.B, pace: 1, holds: (m) => [{ at: m.events.A, label: "A" }], caption: "עוזבים את הגוף והוא מחליק במדרון החלק. כמה מהר הוא חולף ב-B?" },
    { to: (m) => m.events.stop, pace: 1, caption: "על BC החיכוך לוקח אנרגיה בכל מטר. איך האנרגיה הקינטית תלויה במרחק?" },
    { to: (m) => m.events.stop, pace: 1, caption: "הגרף יורד בקו ישר. מה השיפוע אומר על החיכוך?" },
  ],
  draw: (P, m, t, part) => {
    const b = m.state(t).b;
    P.ground(0, -4.2, 5.6);
    P.line(-L * c - 0.1, h + 0.1 * Math.tan(th), 0, 0, { tone: "line", w: 2 });
    P.line(0, 0, 5.4, 0, { tone: "data", w: 3 });
    P.mono(-L * c, h, "A", { tone: "data", size: 12, dxPx: -12 });
    P.mono(0, 0, "B", { tone: "data", size: 12, dyPx: 16 });
    P.mono(5.4, 0, "C", { tone: "data", size: 12, dyPx: 16 });
    const onSlope = b.x < -1e-6;
    P.block(b.x, b.y, { wPx: 20, hPx: 16, angle: onSlope ? -th : 0, label: "m" });
    if (Math.hypot(b.vx, b.vy) > 1e-6) P.arrowPx(b.x, b.y + 0.5, b.vx * 6, -b.vy * 6, { tone: "vel", label: "v" });
    if (part === 0) askLabel(P, -2, 1.6, "W_N, W_G = ?", 0, 0);
    if (part === 1) askLabel(P, -2, 1.6, "W_total = ?", 0, 0);
    if (part === 2) askLabel(P, -2, 1.6, "W_F = ?", 0, 0);
    if (part === 3 && t >= m.events.B - 1e-9) askLabel(P, b.x, b.y, "v_B = ?", 10, -40);
    if (part === 4) askLabel(P, 2.5, 0, "E_k(x) ?", 0, 30);
    if (part === 5) askLabel(P, 2.5, 0, "μ_k = ?", 0, 30);
  },
});
