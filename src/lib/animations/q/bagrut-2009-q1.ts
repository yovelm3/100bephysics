import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2009 q1: A up from a 45 m roof at 40 m/s, B up from the foot at 55 m/s, at the same moment; they pass at 120 m.
 * Pilot of the upgraded standard: each part shows its own data when it acts, stops at its key moments, and shows the
 * physics that matters for it (never a computed value).
 */
const g = 10;
const yPass = 120;
export const spec = storySpec({
  id: "bagrut-2009-q1",
  view: { x0: -90, x1: 110, y0: -14, y1: 185 },
  scale: 160,
  story: {
    init: { a: body(12, 45, 0, 40), b: body(-30, 0, 0, 55) },
    phases: [
      { end: "pass", acc: { a: [0, -g], b: [0, -g] }, dur: (s) => (s.a.y - s.b.y) / (s.b.vy - s.a.vy), force: () => ({ a: [0, -g], b: [0, -g] }), until: (s) => s.b.y >= s.a.y },
      { end: "topA", acc: { a: [0, -g], b: [0, -g] }, dur: (s) => s.a.vy / g, force: () => ({ a: [0, -g], b: [0, -g] }), until: (s) => s.a.vy <= 0 },
      { end: "sameSpeed", acc: { a: [0, -g], b: [0, -g] }, dur: (s) => (s.b.vy + s.a.vy) / (2 * g), force: () => ({ a: [0, -g], b: [0, -g] }), until: (s) => s.b.vy <= -s.a.vy },
    ],
    record: { yPass: ["pass", (s) => s.a.y] },
  },
  order: ["pass", "topA", "sameSpeed"],
  answers: { yPass: [yPass, 1e-6], sameSpeed: [4.75, 1e-9] },
  parts: [
    { to: (m) => m.events.pass, pace: 0.6, caption: "שני הכדורים נזרקים באותו רגע, ו-B מהיר יותר. באיזה גובה הם חולפים זה ליד זה?",
      holds: (m) => [{ at: m.events.pass, label: "חולפים זה ליד זה: אותו גובה" }] },
    { to: (m) => m.events.topA + 0.6, pace: 0.6, caption: "וקטורים שווים = אותו גודל וגם אותו כיוון. האם יש רגע שבו שני החצים זהים?",
      holds: (m) => [{ at: m.events.topA, label: "A בשיא: המהירות שלו מתהפכת" }] },
    { to: (m) => m.events.sameSpeed + 0.3, pace: 0.6, hideClock: true, caption: "עכשיו רק הגודל: מתי אורכי שני החצים שווים? (הכיוון לא משנה כאן.)",
      holds: (m) => [{ at: m.events.topA, label: "A מתחיל לרדת" }] },
    { to: (m) => m.events.pass, pace: 0.6, caption: "ציר y* צמוד לכדור B: הראשית תמיד בכדור B (שם y* = 0). לשני הכדורים אותה תאוצה כלפי מטה. מה התאוצה של A ביחס לציר הזה?",
      holds: () => [{ at: 0.6, label: "ראשית הציר בכדור B, והציר זז יחד איתו" }, { at: 2, label: "משווים את התאוצות של שני הכדורים ביחס לקרקע" }] },
    { to: () => 0.25, pace: 0.6, caption: "ברגע הזריקה: A עולה ב-40 ו-B עולה ב-55. מה המהירות של A ביחס לציר שצמוד ל-B?",
      holds: () => [{ at: 0.01, label: "רגע הזריקה: שני הכדורים נזרקים כלפי מעלה" }] },
    { to: (m) => m.events.pass, pace: 0.6, caption: "המקום של A ביחס לציר שצמוד ל-B: איך הוא משתנה עם הזמן, עד שהכדורים נפגשים?",
      holds: (m) => [{ at: m.events.pass, label: "הכדורים נפגשים: המקום של A על הציר מתאפס" }] },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -80, 100);
    P.poly([[20, 0], [70, 0], [70, 45], [20, 45]]);
    P.dim(78, 0, 78, 45, "45 m", { offPx: -12 });
    // the positive direction of the whole system: up (owner's rule for every throw)
    P.arrow(102, 60, 102, 90, { tone: "text", w: 2 });
    P.heb(102, 60, "כיוון חיובי", { tone: "text", size: 12, dyPx: 16 });
    P.mono(102, 90, "+", { tone: "text", size: 16, dxPx: 12, dyPx: 4 });
    const s = m.state(t);
    const met = Math.abs(t - m.events.pass) < 1e-6;
    // what is asked sits in one free spot on the left, away from the balls, arrows and axis
    const ask = (text: string) => askLabel(P, -90, 110, text, -175, 0);
    // the throw speeds are data: shown at the throw, beside the arrows
    if (t < 0.35 && part === 0) {
      P.mono(12, 45, "40 m/s", { tone: "data", size: 12, dxPx: 24, dyPx: -30, anchor: "start" });
      P.mono(-30, 0, "55 m/s", { tone: "data", size: 12, dxPx: -24, dyPx: -30, anchor: "end" });
    }
    P.ball(s.a.x, s.a.y, { label: "A" });
    P.ball(s.b.x, s.b.y, { tone: "b2", label: "B" });
    const vScale = 1.1;
    if (part !== 3 && part !== 5) {
      const named = part === 1 || part === 2;
      P.arrowPx(s.a.x + 8, s.a.y + 4, 0, -s.a.vy * vScale, { tone: "vel" });
      P.arrowPx(s.b.x - 8, s.b.y + 4, 0, -s.b.vy * vScale, { tone: "vel" });
      if (named) { P.mono(s.a.x, s.a.y, "VA", { tone: "vel", size: 12, dxPx: 22, dyPx: -4, anchor: "start" }); P.mono(s.b.x, s.b.y, "VB", { tone: "vel", size: 12, dxPx: -22, dyPx: -4, anchor: "end" }); }
    }
    if (part === 0) {
      // the two heights, compared on one line
      P.line(-50, s.a.y, 34, s.a.y, { tone: "idle", w: 1, dash: "4 4" });
      if (met) P.mono(-9, s.a.y, "Ya = Yb", { tone: "runner", size: 15, dyPx: 26, anchor: "middle", weight: 700 });
      if (t >= m.events.pass - 1e-9) askLabel(P, 34, s.a.y, "h = ?", 14, 4);
    }
    if (part === 1) ask("VA = VB ?");
    if (part === 2) ask("|VA| = |VB| ?  t = ?");
    if (part >= 3) {
      // the axis attached to ball B: its origin is always at B (y* = 0), positive up
      const ax = s.b.x - 30;
      // in the graph part the axis reaches past A's height, so the measured distance lies on it
      const top = s.b.y + (part === 5 ? Math.max(36, s.a.y - s.b.y + 12) : 36);
      P.arrow(ax, s.b.y - 4, ax, top, { tone: "b2", w: 2.6 });
      P.line(ax - 4, s.b.y, s.b.x - 6, s.b.y, { tone: "b2", w: 1.6 });
      P.mono(ax, top, "y*", { tone: "b2", size: 14, dxPx: -8, dyPx: 4, anchor: "end" });
      P.mono(ax, s.b.y, "y* = 0", { tone: "b2", size: 12, dxPx: -8, dyPx: -7, anchor: "end" });
      if (part === 3) {
        // g drawn above each ball, pointing down to it, so it stays inside the picture
        for (const b of [s.a, s.b]) {
          P.arrow(b.x + 10, b.y + 18, b.x + 10, b.y + 4, { tone: "force", w: 2 });
          P.mono(b.x + 10, b.y + 18, "g", { tone: "force", size: 12, dxPx: 8, anchor: "start" });
        }
        ask("a*A = ?");
      }
      if (part === 4) {
        P.mono(12, 45, "VA = 40 m/s", { tone: "data", size: 12, dxPx: 24, dyPx: -30, anchor: "start" });
        P.mono(-30, 0, "VB = 55 m/s", { tone: "data", size: 12, dyPx: 24, anchor: "middle" });
        ask("V*A = ?");
      }
      if (part === 5) {
        P.line(ax, s.b.y, ax, s.a.y, { tone: "ask", w: 2.5, dash: "4 3" }); P.line(ax, s.a.y, s.a.x - 6, s.a.y, { tone: "ask", w: 1, dash: "2 3" });
        if (met) P.mono(-9, s.a.y, "y*A = 0", { tone: "runner", size: 15, dyPx: 26, anchor: "middle", weight: 700 });
        else ask("y*A(t) = ?");
      }
    }
  },
});
