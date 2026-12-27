import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2020 q1: a lander on the Moon. From H = 105.01 m at −20 m/s it slows at +2 m/s² (engines) for 10 s, stops 5.01 m up
 * (1.67·2.45²/2), then falls freely at g_M = 1.67 m/s² and lands at t = 12.45 s.
 */
const gM = 1.67, a = 2, t1 = 10, tf = 2.45, dy = 0.5 * gM * tf * tf, H = 0.5 * t1 * 20 + dy;
export const spec = storySpec({
  id: "bagrut-2020-q1",
  view: { x0: -60, x1: 60, y0: -6, y1: 116 },
  scale: 110,
  story: {
    init: { L: body(0, H, 0, -20) },
    phases: [
      { end: "stop", acc: { L: [0, a] }, dur: () => t1, force: () => ({ L: [0, a] }), until: (s) => s.L.vy >= -1e-9, jump: (s) => { s.L.vy = 0; } },
      { end: "land", acc: { L: [0, -gM] }, dur: () => tf, force: () => ({ L: [0, -gM] }), until: (s) => s.L.y <= 0 },
    ],
    record: { y: ["stop", (s) => s.L.y], vl: ["land", (s) => -s.L.vy] },
  },
  order: ["stop", "land"],
  answers: { y: [dy, 1e-3], vl: [gM * tf, 1e-3] },
  parts: [
    { to: (m) => m.events.land, pace: 2, holds: (m) => [{ at: m.events.stop, label: "המנועים כבים" }], caption: "בסוף, מהגובה הנמוך, הגשושית נופלת. מה בדיוק פועל עליה עכשיו?" },
    { to: (m) => m.events.stop, pace: 2, caption: "בעשר השניות הראשונות הגשושית יורדת ומאטה. לאן הכוח השקול עליה?" },
    { to: (m) => m.events.stop, pace: 2, caption: "השיפוע של גרף המהירות הוא התאוצה. כמה חזק המנועים צריכים לדחוף?" },
    { to: (m) => m.events.land, pace: 2, holds: (m) => [{ at: m.events.stop, label: "v = 0" }], caption: "הגשושית עוצרת לרגע ואז נופלת חופשית עד הקרקע. באיזה גובה היא עצרה?" },
    { to: (m) => m.events.land, pace: 2, holds: (m) => [{ at: m.events.stop, label: "v = 0" }], caption: "כל הדרך מההתחלה ועד הקרקע: שטח מתחת לגרף ועוד הנפילה בסוף." },
    { to: (m) => m.events.land, pace: 2, holds: (m) => [{ at: m.events.stop, label: "v = 0" }], caption: "קודם מהר ואט, אחר כך לאט ומהר. איך ייראה גרף הגובה?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t).L;
    P.ground(0, -60, 60);
    P.block(0, s.y + 2, { wPx: 26, hPx: 20, label: "S" });
    if (Math.abs(s.vy) > 1e-6) P.arrowPx(14, s.y + 2, 0, -s.vy * 2.4, { tone: "vel", label: "v" });
    if (part >= 1 && part <= 2 && t < m.events.stop - 1e-9) P.arrowPx(-14, s.y, 0, -26, { tone: "force", label: "F" });
    if (part === 0) askLabel(P, 0, s.y, "?", 24, 0);
    if (part === 1) askLabel(P, 0, s.y, "כוחות?", 24, 0);
    if (part === 2) askLabel(P, -14, s.y, "F = ?", -30, -20);
    if (part === 3 && t >= m.events.stop - 1e-9) askLabel(P, 30, dy, "h = ?", 0, 0);
    if (part === 4) askLabel(P, 30, H, "H = ?", 0, 0);
    if (part === 5) askLabel(P, 30, 60, "y(t) ?", 0, 0);
  },
});
