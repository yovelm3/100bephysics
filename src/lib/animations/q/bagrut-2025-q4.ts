import { body } from "../engine";
import { askLabel, collision, joinSpecs, storySpec } from "../kits";

/**
 * 2025 q4: A (0.1 kg) and B (0.2 kg) move right together at 0.6 m/s with a compressed spring between them. The spring
 * lets go: A stops and B leaves at 0.9 m/s (momentum). The push is drawn as a constant force for 0.1 s (the duration
 * is not given; any short push gives the same speeds): F = mA·0.6/0.1 on A to the left and the same on B to the right.
 * Then B (0.9 m/s) hits C (0.6 kg, at rest) elastically: B comes back at 0.45 m/s and C leaves at 0.45 m/s.
 */
const mA = 0.1, mB = 0.2, mC = 0.6, v = 0.6, tau = 0.1, F = (mA * v) / tau;
const apart = storySpec({
  id: "bagrut-2025-q4",
  view: { x0: -0.2, x1: 1.6, y0: -0.25, y1: 0.45 },
  scale: 1,
  story: {
    init: { A: body(0, 0, v, 0), B: body(0.22, 0, v, 0) },
    phases: [
      { end: "release", acc: { A: [0, 0], B: [0, 0] }, dur: () => 0.8, force: () => ({ A: [0, 0], B: [0, 0] }), until: (_s, t) => t >= 0.8 - 1e-12 },
      // build 2: Newton's third law: the same force on both, opposite directions, until A stops
      { end: "apart", acc: { A: [-F / mA, 0], B: [F / mB, 0] }, dur: () => tau, force: () => ({ A: [-F / mA, 0], B: [F / mB, 0] }), until: (s) => s.A.vx <= 0 },
    ],
    record: { uB: ["apart", (s) => s.B.vx], WA: ["apart", (s) => 0.5 * mA * s.A.vx ** 2 - 0.5 * mA * v * v] },
    tail: 0.8,
  },
  order: ["release", "apart"],
  answers: { uB: [0.9, 1e-3], WA: [-0.018, 1e-4] },
  parts: [
    { to: (m) => m.events.release, pace: 1, caption: "A ו-B נעים יחד ימינה, עם קפיץ מכווץ ביניהם. למה הם מערכת סגורה?" },
    { to: (m) => m.events.apart + 0.8, pace: 1, caption: "הקפיץ משתחרר: A נעצר. מה המהירות של B מיד אחרי ההתנתקות?", holds: (m) => [{ at: m.events.apart, label: "A נעצר!" }] },
    { to: (m) => m.events.apart + 0.8, pace: 1, caption: "A עצר. כמה עבודה התבצעה עליו בזמן ההתנתקות?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t);
    P.ground(-0.09, -0.2, 1.6);
    if (t < m.events.apart) P.spring(s.A.x + 0.06, 0, s.B.x - 0.06, 0, { coils: 6, ampPx: 6 });
    P.block(s.A.x, 0, { wPx: 26, hPx: 22, label: "A" });
    P.block(s.B.x, 0, { wPx: 32, hPx: 26, label: "B", tone: "b2" });
    if (part === 0) askLabel(P, (s.A.x + s.B.x) / 2, 0, "?", 0, -34);
    if (part === 1 && t >= m.events.apart - 1e-9) askLabel(P, s.B.x, 0, "u_B = ?", 0, -34);
    if (part === 2 && t >= m.events.apart - 1e-9) askLabel(P, s.A.x, 0, "W = ?", 0, -34);
  },
});
const hit = collision({
  id: "bagrut-2025-q4",
  a: { m: mB, x: 0, v: 0.9, w: 0.12 },
  b: { m: mC, x: 0.7, v: 0, w: 0.16 },
  kind: "elastic",
  k: 400,
  tEnd: 1.6,
  answers: { va: [-0.45, 1e-3], vb: [0.45, 1e-3] },
  view: { x0: -0.3, x1: 1.6, y0: -0.25, y1: 0.45 },
  parts: [
    { to: (m) => m.events.end, pace: 1, caption: "B פוגע ב-C התנגשות אלסטית, וחוזר במחצית מהמהירות. מה המהירות של C אחרי ההתנגשות?", holds: (m) => [{ at: m.events.sep, label: "ההתנגשות נגמרה" }] },
    { to: (m) => m.events.end, pace: 1, caption: "B חוזר אחורה ו-C ממשיך. מה המסה של C?" },
  ],
  draw: (P, m, t, part) => {
    const s = m.state(t);
    P.ground(-0.09, -0.3, 1.6);
    P.block(s.a.x, 0, { wPx: 32, hPx: 26, label: "B", tone: "b2" });
    P.block(s.b.x, 0, { wPx: 38, hPx: 30, label: "C" });
    const after = t >= m.events.sep - 1e-9;
    if (part === 0 && after) askLabel(P, s.b.x, 0, "u_C = ?", 0, -36);
    if (part === 1) askLabel(P, s.b.x, 0, "m_C = ?", 0, -36);
  },
});
export const spec = joinSpecs("bagrut-2025-q4", [{ key: "s", spec: apart, parts: [0, 1, 2] }, { key: "c", spec: hit, parts: [0, 1] }]);
