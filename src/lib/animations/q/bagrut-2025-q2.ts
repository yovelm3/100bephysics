import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2025 q2: a small body on a tilting slope. Parts א–ג: at rest (drawn still at the top). Part ד: α3 = 22°, μk = 0.24,
 * from rest at h = 0.3 m: it slides L = h / sin α3 down with a = g(sin α3 − μk cos α3). x: distance down the slope.
 * Part ה (pushed up first) is shown with the same slide down, the downward half of the story.
 */
const g = 10, mu = 0.24, al = (22 * Math.PI) / 180, h = 0.3, L = h / Math.sin(al);
const a = g * (Math.sin(al) - mu * Math.cos(al));
export const spec = storySpec({
  id: "bagrut-2025-q2",
  view: { x0: -0.15, x1: 0.95, y0: -0.12, y1: 0.48 },
  scale: L,
  story: {
    init: { b: body(0, 0, 0, 0) },
    phases: [
      // build 2: forces along the slope per kg: gravity's part g·sin α, kinetic friction μk·N/m = μk·g·cos α (up the slope)
      { end: "bottom", acc: { b: [a, 0] }, dur: () => Math.sqrt((2 * L) / a), force: () => { const N = g * Math.cos(al); return { b: [g * Math.sin(al) - mu * N, 0] }; }, until: (s) => s.b.x >= L },
    ],
    record: { v: ["bottom", (s) => s.b.vx] },
  },
  order: ["bottom"],
  answers: { v: [1.5607289742554706, 1e-3] },
  parts: [
    { to: () => 0.05, pace: 1, hideClock: true, caption: "הגוף במנוחה על המישור המשופע. אילו כוחות פועלים עליו, ומי מפעיל כל כוח?" },
    { to: () => 0.05, pace: 1, hideClock: true, caption: "מקטינים את זווית השיפוע. מה קורה לכוח החיכוך הסטטי?" },
    { to: () => 0.05, pace: 1, hideClock: true, caption: "בזווית α₂ הגוף על סף תנועה. מה שתי משוואות הכוחות?" },
    { to: () => 0.05, pace: 1, hideClock: true, caption: "מה הזווית α₂, לפי נתוני השאלה?" },
    { to: (m) => m.events.bottom, pace: 2, caption: "בזווית 22° הגוף מחליק מגובה 0.3 מטר. מה המהירות שלו בתחתית?" },
    { to: (m) => m.events.bottom, pace: 2, caption: "בעלייה ובירידה החיכוך פועל לכיוונים שונים. איזה גרף מתאר את גודל התאוצה?" },
  ],
  draw: (P, m, t, part) => {
    const base = L * Math.cos(al);
    P.poly([[0, 0], [0, h], [base, 0]], { tone: "line", fill: "soft", w: 2 });
    P.ground(0, -0.12, 0.95);
    P.mono(-0.02, h / 2, "h", { tone: "data", size: 12, anchor: "end" });
    const x = part >= 4 ? m.state(t).b.x : 0.06;
    const px = x * Math.cos(al), py = h - x * Math.sin(al);
    const nx = Math.sin(al) * 0.025, ny = Math.cos(al) * 0.025;
    P.block(px + nx, py + ny, { wPx: 26, hPx: 18, angle: -al, label: "m" });
    if (part === 0) askLabel(P, px, py, "?", 0, -36);
    if (part === 1) askLabel(P, px, py, "fₛ ?", 0, -36);
    if (part === 2) askLabel(P, px, py, "ΣF = 0 ?", 0, -36);
    if (part === 3) askLabel(P, base, 0, "α₂ = ?", -40, -10);
    if (part === 4 && t >= m.events.bottom - 1e-9) askLabel(P, base, 0, "v = ?", -10, -30);
    if (part === 5) askLabel(P, px, py, "a ?", 0, -36);
  },
});
