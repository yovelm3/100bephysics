import { body } from "../engine";
import { askLabel, fallPhase, flash, joinSpecs, storySpec } from "../kits";

/**
 * 2013 q4. Sections א–ג: a tennis racket hits a 0.06 kg ball horizontally while it moves up at 5 m/s (the force graph
 * gives an impulse of about 2 N·s, so the ball leaves at 33.3 m/s horizontally). Section ד: a ball hits the floor at
 * 12 m/s and comes back up at 12 m/s; the impact with the floor is shown as a visible moment ("חבטה").
 */
const g = 10, m = 0.06, J = 2;
const racket = storySpec({
  id: "bagrut-2013-q4",
  view: { x0: -1.5, x1: 13.5, y0: -0.5, y1: 7 },
  scale: 12,
  story: {
    init: { b: body(0, 1, 0, 8) },
    phases: [
      { end: "hit", acc: { b: [0, -g] }, dur: () => 0.3, force: () => ({ b: [0, -g] }), until: (s) => s.b.vy <= 5, jump: (s) => { s.b.vx = J / m; } },
      { end: "end", acc: { b: [0, -g] }, dur: () => 0.3, force: () => ({ b: [0, -g] }), until: (_s, t, t0) => t - t0 >= 0.3 - 1e-12 },
    ],
    record: { v: ["hit", (s) => Math.hypot(s.b.vx, s.b.vy)] },
  },
  order: ["hit", "end"],
  answers: { v: [33.706247360261145, 1e-6] },
  parts: [
    { to: (mm) => mm.events.end, pace: 3, caption: "הראו שכשהמסה קבועה, קצב השינוי בתנע שווה ל-ma.", holds: (mm) => [{ at: mm.events.hit, label: "החבטה: הכוח פועל על הכדור" }] },
    { to: (mm) => mm.events.end, pace: 3, caption: "לפי גרף הכוח: מה השינוי בתנע של הכדור בחבטה?", holds: (mm) => [{ at: mm.events.hit, label: "החבטה: השינוי בתנע נוצר בזמן הזה" }] },
    { to: (mm) => mm.events.end, pace: 3, caption: "החבטה אופקית, כשהכדור עולה ב-5 m/s. מה המהירות שלו מיד אחרי החבטה?", holds: (mm) => [{ at: mm.events.hit, label: "מיד אחרי החבטה: הכדור יוצא בכיוון חדש" }] },
  ],
  draw: (P, mm, t, part) => {
    P.ground(0, -1.4, 13.4);
    const b = mm.state(t).b, after = t >= mm.events.hit - 1e-9;
    // the racket: rests behind the ball, swings in, strikes at the hit, then follows through
    const hitB = mm.state(mm.events.hit).b;
    if (t <= mm.events.hit + 0.12) {
      const gap = t < mm.events.hit ? Math.min(0.6, ((mm.events.hit - t) / 0.3) * 0.6) : (t - mm.events.hit) * 2;
      const hx = hitB.x - 1.1 - gap, hy = hitB.y;
      P.ring(hx, hy, 0.9, { tone: "text", w: 2.2 });
      P.poly([[hx, hy - 0.9], [hx - 0.45, hy - 2.1]], { close: false, fill: "none", tone: "text", w: 3 });
    }
    if (t >= mm.events.hit - 1e-9 && t < mm.events.hit + 0.4) flash(P, t, mm.events.hit, hitB.x, hitB.y + 1.4, "חבטה!", 0.3, "body");
    P.circle(b.x, b.y, 6, { fill: "runner" });
    P.arrowPx(b.x, b.y, Math.min(b.vx * 2.4, 90), -b.vy * 2.4, { tone: "vel", label: "v" });
    if (part === 1) askLabel(P, 2, 6, "Δp = ?", 0, 0);
    if (part === 2 && after) askLabel(P, b.x, b.y, "v = ?, θ = ?", 10, -30);
    if (part === 0) askLabel(P, 2, 6, "Δp/Δt = ma ?", 0, 0);
  },
});

// section ד: the ball falls from 7.2 m (12 m/s at the floor), bounces back up to the same height at 12 m/s
const H = 7.2, V = 12;
const bounce = storySpec({
  id: "bagrut-2013-q4",
  view: { x0: -2.5, x1: 6.5, y0: -0.6, y1: 8 },
  scale: H,
  story: {
    init: { b: body(0, H, 0, 0) },
    phases: [
      { ...fallPhase({ end: "impact", body: "b", toY: 0 }), jump: (st) => { st.b.vy = V; } },
      { end: "top", acc: { b: [0, -g] }, dur: () => V / g, force: () => ({ b: [0, -g] }), until: (s, t, t0) => t - t0 > 0.5 && s.b.vy <= 0 },
    ],
  },
  order: ["impact", "top"],
  parts: [{ to: (mm) => mm.events.top, pace: 2.5, caption: "כדור פוגע ברצפה ב-12 m/s וחוזר ב-12 m/s. איזה מההיגדים נכון?",
    holds: (mm) => [{ at: mm.events.impact, label: "חבטה ברצפה: מכאן המהירות מתהפכת" }, { at: mm.events.top, label: "חזרה לאותו גובה: מה השתנה בתנע?" }] }],
  draw: (P, mm, t) => {
    P.ground(0, -0.4, 5.5);
    const b = mm.state(t).b, impact = mm.events.impact, dt = t - impact;
    P.circle(b.x, Math.max(b.y, 0) + 0.25, 6, { fill: "runner" });
    P.arrowPx(0.6, b.y, 0, -b.vy * 2.4, { tone: "vel", label: "v" });
    if (t >= impact - 1e-9 && dt < 0.4) P.ring(0, 0, 0.5 + dt * 3, { tone: "ask", w: 2 });
    flash(P, t, impact, 2.4, 0.9, "חבטה!", 0.25, "body");
    if (t >= mm.events.top - 1e-9) askLabel(P, 2.2, 3, "(1) (2) (3) ?", 0, 0);
  },
});

export const spec = joinSpecs("bagrut-2013-q4", [
  { key: "racket", spec: racket, parts: [0, 1, 2] },
  { key: "bounce", spec: bounce, parts: [0] },
]);
