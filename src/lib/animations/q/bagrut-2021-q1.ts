import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2021 q1: car A passes x = 0 at 30 m/s and slows at 2 m/s² to a stop at 15 s, 225 m on. Car B starts from rest at
 * B (x = 450 m) towards A: −3 m/s² for 10 s (−30 m/s), then brakes at 6 m/s² and stops at 15 s at the same place.
 */
const xB = 450;
export const spec = storySpec({
  id: "bagrut-2021-q1",
  view: { x0: -30, x1: 490, y0: -40, y1: 80 },
  scale: 450,
  story: {
    init: { A: body(0, 0, 30, 0), B: body(xB, 0) },
    phases: [
      { end: "turn", acc: { A: [-2, 0], B: [-3, 0] }, dur: () => 10, force: () => ({ A: [-2, 0], B: [-3, 0] }), until: (_s, t) => t >= 10 - 1e-12 },
      { end: "stop", acc: { A: [-2, 0], B: [6, 0] }, dur: () => 5, force: () => ({ A: [-2, 0], B: [6, 0] }), until: (s) => s.A.vx <= 1e-9, jump: (s) => { s.A.vx = 0; s.B.vx = 0; } },
    ],
    record: { xA: ["stop", (s) => s.A.x], gap: ["stop", (s) => s.B.x - s.A.x] },
  },
  order: ["turn", "stop"],
  answers: { xA: [225, 1e-3], gap: [0, 1e-3] },
  parts: [
    { to: (m) => m.events.turn, pace: 4, caption: "A נוסעת ימינה ומאטה, B נוסעת שמאלה ומאיצה. לאיזה כיוון השינוי במהירות של כל אחת?" },
    { to: (m) => m.events.stop, pace: 4, caption: "בכל שנייה A מאבדת שני מטרים לשנייה. מתי היא תעצור?" },
    { to: (m) => m.events.stop, pace: 4, caption: "A נעצרת. כמה מטרים היא עברה מהנקודה A?" },
    { to: (m) => m.events.stop, pace: 4, holds: (m) => [{ at: m.events.turn, label: "10 s" }], caption: "אחרי עשר שניות B מתחילה לבלום, ועוצרת בדיוק איפה ומתי ש-A עוצרת. כמה חזק היא בולמת?" },
    { to: (m) => m.events.stop, pace: 4, caption: "שתי המכוניות נפגשות בנקודת העצירה. כמה רחוקות היו זו מזו בהתחלה?" },
    { to: (m) => m.events.stop, pace: 4, holds: (m) => [{ at: m.events.turn, label: "10 s" }], caption: "המהירות של A יורדת כל הזמן, ושל B קודם גדלה ואחר כך קטנה. איך זה ייראה בגרף?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t);
    P.ground(0, -30, 490);
    P.mono(0, 0, "A", { tone: "data", size: 12, dyPx: 16 });
    P.mono(xB, 0, "B", { tone: "data", size: 12, dyPx: 16 });
    P.block(s.A.x, 0, { wPx: 34, hPx: 16, label: "א" });
    P.block(s.B.x, 0, { wPx: 34, hPx: 16, tone: "runner", label: "ב" });
    if (Math.abs(s.A.vx) > 1e-6) P.arrowPx(s.A.x, 30, s.A.vx * 1.6, 0, { tone: "vel", label: "v_A" });
    if (Math.abs(s.B.vx) > 1e-6) P.arrowPx(s.B.x, 55, s.B.vx * 1.6, 0, { tone: "vel", label: "v_B" });
    P.arrowPx(440, 75, 30, 0, { tone: "data", label: "+x" });
    if (part === 0) askLabel(P, 200, 60, "a_A, a_B ?", 0, 0);
    if (part === 1 && t >= m.events.stop - 1e-9) askLabel(P, s.A.x, 0, "t = ?", -20, -50);
    if (part === 2 && t >= m.events.stop - 1e-9) askLabel(P, s.A.x / 2, 0, "Δx = ?", 0, 30);
    if (part === 3 && t >= m.events.turn - 1e-9) askLabel(P, s.B.x, 0, "a = ?", 10, -50);
    if (part === 4) askLabel(P, xB / 2, 0, "AB = ?", 0, 30);
    if (part === 5) askLabel(P, 200, 60, "v(t) ?", 0, 0);
  },
});
