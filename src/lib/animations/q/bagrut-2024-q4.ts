import { body, type State } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2024 q4: box A (0.14 kg) at 3 m/s meets box B (0.04 kg, from momentum) at −1.5 m/s. From the sensor's graphs the
 * contact lasts from 5 ms to 10 ms with straight lines, so each box has a constant acceleration then: A from 3 to
 * 1 m/s, B from −1.5 to 5.5 m/s; the force pair is ±56 N (third law). Places are the boxes' facing sides (A's front
 * at 0 at t = 0); they touch at 5 ms and part at 10 ms (the gap's net change over the contact is zero).
 */
const mA = 0.14, mB = 0.04, F = (mA * (1 - 3)) / 5e-3, xB0 = 3 * 5e-3 + 1.5 * 5e-3;
const acc = (_s: State, t: number) => (t >= 5e-3 - 1e-12 && t < 10e-3 - 1e-12 ? { a: [F / mA, 0] as [number, number], b: [-F / mB, 0] as [number, number] } : { a: [0, 0] as [number, number], b: [0, 0] as [number, number] });
export const spec = storySpec({
  id: "bagrut-2024-q4",
  view: { x0: -0.02, x1: 0.08, y0: -0.02, y1: 0.03 },
  scale: 0.05,
  story: {
    init: { a: body(0, 0, 3, 0), b: body(xB0, 0, -1.5, 0) },
    phases: [
      { end: "touch", acc: { a: [0, 0], b: [0, 0] }, dur: () => 5e-3, force: acc, until: (s) => s.b.x - s.a.x <= 1e-12 },
      { end: "apart", acc: { a: [F / mA, 0], b: [-F / mB, 0] }, dur: () => 5e-3, force: acc, until: (_s, t) => t >= 10e-3 - 1e-12 },
      { end: "end", acc: { a: [0, 0], b: [0, 0] }, dur: () => 5e-3, force: acc, until: (_s, t) => t >= 15e-3 - 1e-12 },
    ],
    record: { uA: ["apart", (s) => s.a.vx], uB: ["apart", (s) => s.b.vx], gap: ["apart", (s) => s.b.x - s.a.x] },
  },
  order: ["touch", "apart", "end"],
  answers: { touch: [5e-3, 1e-7], apart: [10e-3, 1e-7], uA: [1, 1e-6], uB: [5.5, 1e-6], gap: [0, 1e-6] },
  parts: [
    { to: () => 15e-3, pace: 400, caption: "B מגיעה מימין ונעה שמאלה. איזה גרף שלה?" },
    { to: () => 15e-3, pace: 400, caption: "התנע של שתיהן יחד לפני ההתנגשות ואחריה. מה המסה של B?" },
    { from: () => 4e-3, to: () => 11e-3, pace: 800, caption: "בזמן המגע B דוחפת את A אחורה. כמה מתקף A מקבלת?" },
    { from: () => 4e-3, to: () => 11e-3, pace: 800, caption: "המגע נמשך רק כמה אלפיות שנייה. מה הכוח הממוצע?" },
    { from: () => 4e-3, to: () => 11e-3, pace: 800, caption: "הקטנה דוחפת את הגדולה, והגדולה את הקטנה. מי מקבלת יותר מתקף?" },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -0.02, 0.08);
    const s = m.state(t);
    P.block(s.a.x - 0.006, 0.006, { wPx: 40, hPx: 32, label: "A" });
    P.block(s.b.x + 0.005, 0.006, { wPx: 32, hPx: 28, tone: "b2", label: "B" });
    P.arrowPx(s.a.x - 0.006, 0.02, s.a.vx * 12, 0, { tone: "vel" });
    P.arrowPx(s.b.x + 0.005, 0.02, s.b.vx * 12, 0, { tone: "vel" });
    const touching = t >= 5e-3 - 1e-9 && t < 10e-3 - 1e-9;
    if (part === 0) askLabel(P, s.b.x + 0.005, 0.006, "גרף?", 0, -44);
    if (part === 1) askLabel(P, s.b.x + 0.005, 0.006, "m_B = ?", 0, -44);
    if (part === 2 && touching) askLabel(P, s.a.x - 0.006, 0.006, "J = ?", 0, -44);
    if (part === 3 && touching) askLabel(P, s.a.x - 0.006, 0.006, "F̄ = ?", 0, -44);
    if (part === 4 && touching) askLabel(P, (s.a.x + s.b.x) / 2, 0.006, "J_A ? J_B", 0, -60);
  },
});
