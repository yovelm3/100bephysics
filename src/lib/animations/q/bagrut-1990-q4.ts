import { body } from "../engine";
import { fallPhase, joinSpecs, storySpec } from "../kits";
import { shmSpec } from "./_shm";

/**
 * 1990 q4: 0.5 kg on a spring of 50 N/m (ω = 10 s⁻¹); at rest at O, 2 m above the floor; lifted 8 cm to A and let go.
 * Part ג: going down, it comes off the spring at O (0.8 m/s) and falls to the floor.
 */
const oscBase = shmSpec({
  id: "bagrut-1990-q4", k: 50, m: 0.5, A: 0.08, vertical: true, L0: 0.3, periods: 1, velLabel: "V",
  answers: { vmax: [0.8, 1e-3] },
  parts: [
    { caption: "המשקולת משוחררת ממנוחה ב-A, 8 ס\"מ מעל O. כמה זמן עד שהיא מגיעה לראשונה ל-O?", until: 0.25, clock: false,
      holds: (m) => [{ at: 0.001, label: "שוחררה ממנוחה בנקודה A, ומתחילה לרדת" }, { at: m.events.eq1, label: "מגיעה בפעם הראשונה לנקודה O" }] },
    { caption: "בין O ל-A, כשהיא עולה: מה הכיוון של הכוח השקול? שימו לב איך המהירות משתנה בקטע הזה.", from: 0.7, until: 1,
      holds: (m) => [{ at: m.events.eq2, label: "עוברת בנקודה O כלפי מעלה" }, { at: 0.875 * m.values.T, label: "בין O ל-A, בעלייה: איך משתנה המהירות?" }, { at: m.events.turn2, label: "נעצרת לרגע בנקודה A" }] },
  ],
  extra: (P, _y, t, part) => {
    // data in one free spot on the right; A is 8 cm above O
    P.mono(0.24, -0.08, "K = 50 N/m", { tone: "data", size: 11, anchor: "start" });
    P.mono(0.24, -0.15, "m = 0.5 kg", { tone: "data", size: 11, anchor: "start" });
    P.line(-0.12, -0.22, -0.075, -0.22, { tone: "idle", w: 1, dash: "3 3" }); P.mono(-0.126, -0.22, "A", { tone: "data", size: 11, anchor: "end" });
    if (part === 0 && t < 0.05) P.dim(-0.21, -0.3, -0.21, -0.22, "8 cm", { offPx: 0 });
    // the positive direction: up
    P.arrow(-0.42, -0.2, -0.42, -0.08, { tone: "text", w: 2 }); P.mono(-0.42, -0.08, "+y", { tone: "text", size: 12, dyPx: -8 });
    // what is asked, under the data
    P.textPx(P.sx(0.24), P.sy(-0.38), part === 0 ? "t = ?" : "ΣF ?", { tone: "ask", size: 15, anchor: "start", weight: 700 });
  },
});
// a little more room at the top, so the pause banner never covers the ceiling
const osc = { ...oscBase, view: { ...oscBase.view, y1: 0.31 } };
const fall = storySpec({
  id: "bagrut-1990-q4",
  view: { x0: -2.2, x1: 2.2, y0: -0.15, y1: 2.65 },
  scale: 2,
  story: { init: { b: body(0, 2, 0, -0.8) }, phases: [fallPhase({ end: "floor", body: "b", toY: 0 })] },
  order: ["floor"],
  answers: { floor: [0.5574950980203691, 1e-6] },
  parts: [{ to: (m) => m.events.floor, pace: 2, hideClock: true, caption: "באחת התנודות, בדרך למטה, המשקולת ניתקת מהקפיץ ב-O, 2 m מעל הרצפה. כמה זמן עד שהיא מגיעה לרצפה?",
    holds: (m) => [{ at: 0.001, label: "ניתקת בנקודה O, בדרך למטה" }, { at: 0.28, label: "החוק השני של ניוטון: רק כוח הכובד, ויש תאוצה" }, { at: m.events.floor, label: "פוגעת ברצפה" }] }],
  draw: (P, m, t) => {
    P.ground(0, -2, 2);
    P.line(-0.6, 2, 0.6, 2, { tone: "idle", w: 1, dash: "3 3" }); P.mono(-0.68, 2, "O", { tone: "data", size: 11, anchor: "end", dyPx: 4 });
    const b = m.state(t).b;
    P.block(0, b.y, { wPx: 26, hPx: 22 });
    P.dim(1.1, 0, 1.1, 2, "2 m", { offPx: 0 });
    // the positive direction: up
    P.arrow(1.7, 0.7, 1.7, 1.3, { tone: "text", w: 2 }); P.mono(1.7, 1.3, "+y", { tone: "text", size: 12, dyPx: -8 });
    const x = P.sx(0), cy = P.sy(b.y) - 11;
    // the velocity, beside the block: it ends at the block's height, so it never goes under the floor
    const len = -b.vy * 11;
    P.arrowScreen(x + 28, cy - len, x + 28, cy, { tone: "vel", w: 3 });
    P.textPx(x + 40, cy + 4, "V", { tone: "vel", size: 14, anchor: "start", weight: 700 });
    // the only force after leaving the spring
    if (b.y > 0.45) { P.arrowScreen(x, cy, x, cy + 40, { tone: "force", w: 3 }); P.textPx(x - 10, cy + 40, "mg", { tone: "force", size: 13, anchor: "end", weight: 700 }); }
    if (t >= m.events.floor - 1e-9) P.textPx(P.sx(-1.5), P.sy(1.1), "t = ?", { tone: "ask", size: 15, anchor: "start", weight: 700 });
  },
});
export const spec = joinSpecs("bagrut-1990-q4", [{ key: "osc", spec: osc, parts: [0, 1] }, { key: "fall", spec: fall, parts: [0] }]);
