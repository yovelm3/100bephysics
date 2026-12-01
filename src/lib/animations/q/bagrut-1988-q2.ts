import { body } from "../engine";
import { askLabel, askWidth, fallPhase, storySpec } from "../kits";

/**
 * 1988 q2: a 0.5 kg lump thrown horizontally at 8 m/s from a 5 m roof lands after 1 s, 8 m away, in a 1.5 kg cart and
 * sticks: the horizontal momentum is shared (2 m/s); then friction (μ = 0.2) stops them after 1 m.
 */
const g = 10, mp = 0.5, mc = 1.5, mu = 0.2;
export const spec = storySpec({
  id: "bagrut-1988-q2",
  view: { x0: -2.5, x1: 11, y0: -2.3, y1: 6.2 },
  scale: 10,
  story: {
    init: { p: body(0, 5, 8, 0), c: body(8, 0, 0, 0) },
    phases: [
      { ...fallPhase({ end: "land", body: "p", toY: 0 }), jump: (s) => { const V = (mp * s.p.vx) / (mp + mc); s.p.vx = V; s.p.vy = 0; s.p.y = 0; s.c.vx = V; } },
      { end: "stop", acc: { p: [-mu * g, 0], c: [-mu * g, 0] }, dur: (s) => s.c.vx / (mu * g), force: () => ({ p: [-mu * g, 0], c: [-mu * g, 0] }), until: (s) => s.c.vx <= 0, jump: (s) => { s.c.vx = 0; s.p.vx = 0; } },
    ],
    record: { d: ["land", (s) => s.p.x], V: ["land", (s) => s.c.vx], dist: ["stop", (s) => s.c.x - 8] },
  },
  order: ["land", "stop"],
  answers: { d: [8, 1e-9], V: [2, 1e-9], dist: [1, 1e-9] },
  parts: [
    { to: (m) => m.events.land, pace: 1.5, caption: "הגוש נזרק אופקית מגובה 5 m. באיזה מרחק מהבניין הוא פוגע בקרונית? שימו לב לשני רכיבי המהירות.",
      holds: (m) => [{ at: m.events.land, label: "פוגע בקרונית", where: [8, 0.5] }] },
    { to: (m) => m.events.land, pace: 1.5, caption: "מה גודל המהירות של הגוש רגע לפני הפגיעה, ומה הזווית שלה עם האופק?",
      holds: (m) => [{ at: m.events.land, label: "רגע הפגיעה: לאן מכוון וקטור המהירות?", secs: 2 }] },
    { from: (m) => m.events.land - 0.25, to: (m) => m.events.land + 0.3, pace: 3, caption: "הגוש נדבק לקרונית. מה המהירות המשותפת מיד אחרי ההתנגשות? רק הרכיב האופקי ממשיך.",
      holds: (m) => [{ at: m.events.land, label: "הגוש נדבק לקרונית", where: [8, 0.5] }] },
    { from: (m) => m.events.land, to: (m) => m.events.stop + 0.2, pace: 1.5, caption: "החיכוך עם המשטח (μ = 0.2) מאט את הקרונית עם הגוש. איזה מרחק היא עוברת עד שהיא נעצרת?",
      holds: (m) => [{ at: m.events.stop, label: "נעצרת", where: [m.state(m.events.stop).c.x, 0.5] }] },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -2.4, 10.8);
    P.poly([[-2, 0], [0, 0], [0, 5], [-2, 5]]);
    const s = m.state(t), landed = t >= m.events.land - 1e-9;
    // data where it acts
    if (part <= 1) P.dim(-2.2, 0, -2.2, 5, "5 m", { offPx: 0 });
    if (t < 0.25) P.mono(0, 5, "8 m/s", { tone: "data", size: 12, dxPx: 10, dyPx: -20, anchor: "start" });
    if (part >= 2) { P.mono(8, 0, "1.5 kg", { tone: "data", size: 11, dxPx: -30, dyPx: 18, anchor: "end" }); if (!landed) P.mono(s.p.x, s.p.y, "0.5 kg", { tone: "data", size: 11, dxPx: 12, anchor: "start" }); }
    if (part === 3) P.mono(4.4, 0, "μ = 0.2", { tone: "data", size: 11, dyPx: 18 });
    P.cart(s.c.x, 0, { wPx: 50, tone: "b2" });
    P.circle(s.p.x, landed ? 0.55 : s.p.y + 0.1, 6, { fill: "runner" });
    if (!landed) {
      // the two parts of the velocity: horizontal stays, vertical grows
      if (part <= 1) {
        P.arrowPx(s.p.x, s.p.y + 0.1, s.p.vx * 5, 0, { tone: "vel", label: "Vx" });
        // at the throw there is no vertical part yet: each label appears once its arrow is long enough to stand apart
        P.arrowPx(s.p.x, s.p.y + 0.1, 0, -s.p.vy * 5, { tone: "vel", label: s.p.vy < -3 ? "Vy" : undefined });
        // part ב: the resultant velocity grows with Vy, and its direction tilts down
        if (part === 1 && s.p.vy < -5) {
          P.path([[P.sx(s.p.x) + s.p.vx * 5, P.sy(s.p.y + 0.1)], [P.sx(s.p.x) + s.p.vx * 5, P.sy(s.p.y + 0.1) - s.p.vy * 5]], { tone: "idle", w: 1, dash: "3 3" });
          P.arrowPx(s.p.x, s.p.y + 0.1, s.p.vx * 5, -s.p.vy * 5, { tone: "ask", w: 3, label: "V" });
        }
      }
      else P.arrowPx(s.p.x, s.p.y + 0.1, s.p.vx * 5, -s.p.vy * 5, { tone: "vel", label: "V" });
    } else if (s.c.vx > 0.02 && part !== 1) P.arrowPx(s.c.x, 1.2, s.c.vx * 18, 0, { tone: "vel", label: "V" });
    if (part === 3 && s.c.vx > 0.02) { P.arrowPx(s.c.x - 0.6, 0.35, -30, 0, { tone: "force", label: "fk" }); P.mono(s.c.x - 0.6, 0.35, "W(fk) < 0", { tone: "force", size: 11, dxPx: -18, dyPx: -14, anchor: "middle" }); }
    if (part === 0 && landed) askWidth(P, 0, 8, 0, "d = ?", 40);
    if (part === 1 && landed) askLabel(P, s.p.x, 0.6, "V = ?, θ = ?", -185, -78);
    if (part === 1 && landed && t - m.events.land < 0.02) {
      // the direction at the moment of impact: the angle with the horizontal (no value)
      const st = m.state(m.events.land - 1e-6).p, x0 = P.sx(st.x), y0 = P.sy(0.55);
      // the velocity arriving at the cart: the arrow ends at the lump, with the horizontal for the angle
      const k = 6, tx = x0 - st.vx * k, ty = y0 + st.vy * k;
      P.path([[tx - 10, y0], [x0 + 30, y0]], { tone: "idle", w: 1.2, dash: "4 3" });
      P.path([[tx, ty], [tx, y0]], { tone: "idle", w: 1, dash: "3 3" });
      P.arrowScreen(tx, ty, x0, y0, { tone: "ask", w: 4 });
      P.textPx((tx + x0) / 2 + 15, (ty + y0) / 2 - 4, "V", { tone: "ask", size: 14, weight: 700 });
      P.textPx(x0 - 34, y0 - 6, "θ", { tone: "ask", size: 14, weight: 700 });
    }
    if (part === 2 && landed) askLabel(P, s.c.x, 1.2, "V = ?", 20, -20);
    if (part === 3 && t >= m.events.stop - 1e-9) askWidth(P, 8, s.c.x, 0, "d = ?", 40);
  },
});
