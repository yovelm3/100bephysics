import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2021 q2: a pulley hung from the ceiling, A (3 kg) and B (2 kg) on one rope; B on the floor, A held 1 m up (the height
 * is not given and does not matter). Released: a = (m_A − m_B)g/(m_A + m_B) = 2 m/s², A down and B up, until A hits
 * the floor after 1 s. T₁ = 24 N and T₂ = 48 N in that time.
 */
const g = 10, mA = 3, mB = 2, a = ((mA - mB) / (mA + mB)) * g, h = 1, yP = 2.2;
export const spec = storySpec({
  id: "bagrut-2021-q2",
  view: { x0: -1.4, x1: 1.4, y0: -0.2, y1: 2.6 },
  scale: 2.4,
  story: {
    init: { A: body(0.25, h), B: body(-0.25, 0) },
    phases: [
      { end: "rest", acc: { A: [0, 0], B: [0, 0] }, dur: () => 0.5, force: () => ({ A: [0, 0], B: [0, 0] }), until: (_s, t) => t >= 0.5 - 1e-12 },
      { end: "hit", acc: { A: [0, -a], B: [0, a] }, dur: () => Math.sqrt((2 * h) / a), force: () => ({ A: [0, -a], B: [0, a] }), until: (s) => s.A.y <= 0 },
    ],
    record: { a: ["hit", (s) => -s.A.vy / Math.sqrt((2 * h) / a)], sum: ["hit", (s) => s.A.y + s.B.y] },
  },
  order: ["rest", "hit"],
  answers: { a: [a, 1e-3], sum: [h, 1e-3] },
  parts: [
    { to: (m) => m.events.rest, pace: 1, caption: "B נוגע ברצפה אבל לא לוחץ עליה. מי מחזיק אותו?" },
    { to: (m) => m.events.rest, pace: 1, caption: "החוט התחתון מושך את הגלגלת למטה משני הצדדים. מה מחזיק אותה למעלה?" },
    { to: (m) => m.events.rest, pace: 1, caption: "הכול במנוחה. כמה חזק החוט העליון צריך למשוך?" },
    { to: (m) => m.events.hit, pace: 0.5, holds: (m) => [{ at: m.events.rest, label: "משחררים" }], caption: "A יורד ו-B עולה, באותו חוט. מי מאיץ יותר?" },
    { to: (m) => m.events.hit, pace: 0.5, caption: "אותה תאוצה, מסות שונות. על מי הכוח השקול גדול יותר?" },
    { to: (m) => m.events.hit, pace: 0.5, caption: "שני הגופים תלויים על אותו חוט. האם הוא מושך אחד מהם חזק יותר?" },
    { to: (m) => m.events.hit, pace: 0.5, caption: "A כבד יותר ומושך את המערכת. איך מוצאים את התאוצה מהמסות?" },
    { to: (m) => m.events.hit, pace: 0.5, caption: "עכשיו עם המסות: כמה מהר A מאיץ, ולאן?" },
    { to: (m) => m.events.hit, pace: 0.5, caption: "בזמן התנועה החוט התחתון מושך פחות מבמנוחה? ומה עם החוט העליון?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t);
    P.ground(0, -1.2, 1.2);
    P.line(-0.6, 2.5, 0.6, 2.5, { tone: "line", w: 3 });
    P.line(0, 2.5, 0, yP, { tone: part === 2 || part === 8 ? "ask" : "line", w: 1.6 });
    P.pulley(0, yP, 14);
    P.line(0.25, yP, 0.25, s.A.y + 0.12, { tone: "line", w: 1.4 });
    P.line(-0.25, yP, -0.25, s.B.y + 0.12, { tone: "line", w: 1.4 });
    P.block(0.25, s.A.y, { wPx: 28, hPx: 26, label: "A" });
    P.block(-0.25, s.B.y, { wPx: 28, hPx: 24, tone: "runner", label: "B" });
    if (Math.abs(s.A.vy) > 1e-6) { P.arrowPx(0.7, s.A.y + 0.1, 0, -s.A.vy * 25, { tone: "vel", label: "v_A" }); P.arrowPx(-0.7, s.B.y + 0.1, 0, -s.B.vy * 25, { tone: "vel", label: "v_B" }); }
    if (part === 0) askLabel(P, -0.25, 0.1, "כוחות?", -90, -20);
    if (part === 1) askLabel(P, 0, yP, "כוחות?", 20, -10);
    if (part === 2) askLabel(P, 0, 2.35, "T₂ = ?", 14, 0);
    if (part === 3) askLabel(P, 0, 1.4, "a_A ? a_B", 30, 0);
    if (part === 4) askLabel(P, 0, 1.4, "ΣF_A ? ΣF_B", 30, 0);
    if (part === 5) askLabel(P, 0, 1.4, "T_A ? T_B", 30, 0);
    if (part === 6 || part === 7) askLabel(P, 0.25, s.A.y, "a = ?", 24, 0);
    if (part === 8) askLabel(P, 0, 2.35, "T₂ = ?", 14, 0);
  },
});
