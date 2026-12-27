import { body, type State } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2023 q2: A (3 kg) above B (1 kg, from T = m_B·g = 10 N at rest), tied by a string with a force sensor; F₁ pulls A up.
 * The sensor graph: 10 N up to 0.3 s, 12 N to 0.8 s, 10 N to 1.2 s. Build 1 uses the accelerations of the solution
 * (0, 2, 0 m/s²); build 2 takes the acceleration of B from the tension of the graph, a = (T − m_B·g)/m_B.
 */
const mA = 3, mB = 1, g = 10, gap = 0.45;
const T = (t: number) => (t >= 0.3 - 1e-9 && t < 0.8 - 1e-9 ? 12 : 10);
const aOf = (t: number) => (T(t) - mB * g) / mB;
const Fof = (t: number) => (mA + mB) * (g + aOf(t));
const both = (ay: number) => ({ a: [0, ay] as [number, number], b: [0, ay] as [number, number] });
const f = (_s: State, t: number) => both(aOf(t));
export const spec = storySpec({
  id: "bagrut-2023-q2",
  view: { x0: -0.9, x1: 0.9, y0: -0.25, y1: 1.6 },
  scale: 1,
  story: {
    init: { a: body(0, gap), b: body(0, 0) },
    phases: [
      { end: "go", acc: both(0), dur: () => 0.3, force: f, until: (_s, t) => t >= 0.3 - 1e-12 },
      { end: "even", acc: both(2), dur: () => 0.5, force: f, until: (_s, t) => t >= 0.8 - 1e-12 },
      { end: "end", acc: both(0), dur: () => 0.4, force: f, until: (_s, t) => t >= 1.2 - 1e-12 },
    ],
    record: { v: ["even", (s) => s.b.vy], h: ["end", (s) => s.b.y] },
    dt: 1e-4,
  },
  order: ["go", "even", "end"],
  answers: { v: [1, 1e-6], h: [0.25 + 0.4, 1e-6] },
  parts: [
    { to: (m) => m.events.end, pace: 0.6, caption: "כוח F₁ מושך את A, והחוט מושך את B. אילו כוחות פועלים על כל גוף?" },
    { to: (m) => m.events.end, pace: 0.6, caption: "שני הגופים קשורים, ולכן יש להם אותה תאוצה. איך מוצאים אותה משני הגופים יחד?" },
    { to: (m) => m.events.go, pace: 0.6, caption: "עד 0.3 שניות המערכת במנוחה. מה מודד החיישן אז?" },
    { to: (m) => m.events.end, pace: 0.6, holds: (m) => [{ at: m.events.go, label: "0.3 s" }, { at: m.events.even, label: "0.8 s" }], caption: "המתיחות משתנה פעמיים. מה קורה לכוח F₁ בכל פרק זמן?" },
    { to: (m) => m.events.end, pace: 0.6, caption: "אחרי 0.8 שניות המתיחות חוזרת ל-10 ניוטון. האם הגופים נעצרים?" },
    { to: (m) => m.events.end, pace: 0.6, caption: "מחליפים את B ואת החוט בכוח F₂, ומקבלים אותה תאוצה. מה גדול יותר, F₂ או הכובד של B?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t);
    P.line(s.b.x, s.b.y + 0.07, s.a.x, s.a.y - 0.07, { tone: "line", w: 1.5 });
    P.block(0, (s.a.y + s.b.y) / 2, { wPx: 8, hPx: 20, tone: "line" });
    P.heb(0, (s.a.y + s.b.y) / 2, "חיישן", { tone: "text", size: 12, anchor: "start", dxPx: 12 });
    P.block(s.a.x, s.a.y, { wPx: 40, hPx: 30, label: "A" });
    P.block(s.b.x, s.b.y, { wPx: 40, hPx: 30, label: "B" });
    P.arrowPx(s.a.x, s.a.y + 0.08, 0, -Fof(t) * 1.6, { tone: "force", label: "F₁" });
    if (Math.abs(s.b.vy) > 1e-6) P.arrowPx(-0.25, s.b.y, 0, -s.b.vy * 40, { tone: "vel", label: "v" });
    P.arrowPx(0.65, 1.2, 0, -30, { tone: "data", label: "+" });
    if (part === 0) askLabel(P, 0.3, s.a.y, "כוחות?", 0, 0);
    if (part === 1) askLabel(P, 0.3, s.a.y, "a = ?", 0, 0);
    if (part === 2) askLabel(P, 0.3, s.b.y, "m_B = ?", 0, 0);
    if (part === 3) askLabel(P, 0.1, s.a.y + 0.15, "F₁ = ?", 0, -40);
    if (part === 4) askLabel(P, -0.6, s.b.y, "?", 0, 0);
    if (part === 5) askLabel(P, 0.3, s.b.y, "F₂ ? m_Bg", 0, 0);
  },
});
