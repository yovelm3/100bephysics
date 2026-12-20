import { body, simulate, type AnimSpec, type Model, type State } from "../engine";
import { askLabel, joinSpecs } from "../kits";
import { disk, radialSpec } from "./_space";
import { keplerSpec } from "./_kepler";

/**
 * 2026 q6: an imaginary planet: M = (slope of g* against 1/r²)/G = (9.5 / 2.4·10⁻¹⁴)/G, R = 1/√(2.4·10⁻¹⁴) m.
 * Part א: a satellite on an ellipse with the planet at the focus P (the ellipse's size is not given: drawn with the far
 * point at 5R and the near point at 1.6R, mirrored so that P is on the left as in the question). Parts ב–ג: two satellites on circles R1 = 2R and R2 = 2R1 (the radii are not
 * given; only their ratio). Parts ד–ה: a body leaving the surface at the escape speed, followed up to 5R.
 */
const G = 6.67e-11, gm = 9.5 / 2.4e-14, R = 1 / Math.sqrt(2.4e-14), M = gm / G;
const ell = keplerSpec({
  id: "bagrut-2026-q6", gm, rA: 5 * R, rP: 1.6 * R,
  view: { x0: -4 * R, x1: 8 * R, y0: -4.2 * R, y1: 4.2 * R },
  parts: [{ to: (m) => m.events.apo, pace: 10 / (2 * Math.PI * Math.sqrt((3.3 * R) ** 3 / gm)), hideClock: true, caption: "הלוויין עובר מ-A ל-B ומ-B ל-C באותו זמן. באיזו נקודה נמצא כוכב הלכת: P, O או Q?" }],
  draw: (P, m, t) => {
    const a = 3.3 * R, e = 3.4 / 6.6, b = a * Math.sqrt(1 - e * e), c = a * e;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 120; i++) { const E = (2 * Math.PI * i) / 120; pts.push([-a * (Math.cos(E) - e), b * Math.sin(E)]); }
    P.poly(pts, { tone: "line", fill: "none", w: 1.6 });
    for (const [x, lab] of [[0, "P"], [c, "O"], [2 * c, "Q"]] as [number, string][]) { P.circle(x, 0, 3, { fill: "data" }); P.mono(x, 0, lab, { tone: "data", size: 12, dyPx: 18 }); }
    const s = m.state(t).b;
    P.circle(-s.x, s.y, 6, { fill: "body" });
    askLabel(P, c, b, "P, O, Q ?", 0, -20);
  },
});
/** Two satellites on circles R1 and R2 = 2R1. Build 1: angle ω·t with ω = √(GM/r³). Build 2: gravity step by step. */
const R1 = 2 * R, R2 = 2 * R1, T1 = 2 * Math.PI * Math.sqrt(R1 ** 3 / gm), T2 = 2 * Math.PI * Math.sqrt(R2 ** 3 / gm);
const twoFormula = (): Model => ({
  state: (tq: number): State => {
    const t = Math.min(Math.max(tq, 0), T2), w1 = (2 * Math.PI) / T1, w2 = (2 * Math.PI) / T2;
    return { s1: body(R1 * Math.cos(w1 * t), R1 * Math.sin(w1 * t), -w1 * R1 * Math.sin(w1 * t), w1 * R1 * Math.cos(w1 * t)), s2: body(R2 * Math.cos(w2 * t), R2 * Math.sin(w2 * t), -w2 * R2 * Math.sin(w2 * t), w2 * R2 * Math.cos(w2 * t)) };
  },
  events: { lap1: T1, lap2: T2 },
  values: { kRatio: R2 / R1, fRatio: (R1 / R2) ** 2, k1: gm / R1, k2: gm / R2 },
});
const twoSim = (): Model => {
  let py1 = 0, py2 = 0;
  const res = simulate({
    init: { s1: body(R1, 0, 0, Math.sqrt(gm / R1)), s2: body(R2, 0, 0, Math.sqrt(gm / R2)) },
    accel: (s) => {
      py1 = s.s1.y; py2 = s.s2.y;
      const f = (b: { x: number; y: number }) => { const r = Math.hypot(b.x, b.y), k = -gm / r ** 3; return { ax: k * b.x, ay: k * b.y }; };
      return { s1: f(s.s1), s2: f(s.s2) };
    },
    events: [
      { name: "lap1", when: (s, t) => t > T1 / 2 && py1 < 0 && s.s1.y >= 0, record: (s) => ({ k1: Math.hypot(s.s1.vx, s.s1.vy) ** 2 }) },
      { name: "lap2", when: (s, t) => t > T2 / 2 && py2 < 0 && s.s2.y >= 0, stop: true, record: (s) => ({ k2: Math.hypot(s.s2.vx, s.s2.vy) ** 2 }) },
    ],
    tMax: T2 * 1.05, dt: T1 / 4e4, sampleDt: T2 / 3000,
  });
  res.model.values.kRatio = res.model.values.k1 / res.model.values.k2;
  res.model.values.fRatio = (R1 / R2) ** 2;
  return res.model;
};
const ask2 = ["E_k ?", "E ?", "F ?", "M = ?"];
const two: AnimSpec = {
  id: "bagrut-2026-q6",
  view: { x0: -6.5 * R, x1: 6.5 * R, y0: -4.6 * R, y1: 4.6 * R },
  formula: twoFormula, simulation: twoSim, order: ["lap1", "lap2"], scale: R2, tolTime: T2 * 1e-3, relTol: 3e-3,
  answers: { kRatio: [2, 1e-9] },
  parts: ["האנרגיה הקינטית של שני הלוויינים: האם היא זהה?", "האנרגיה המכנית הכוללת: של איזה לוויין היא גדולה יותר?", "האם כוח הכבידה על הלוויין הרחוק גדול פי 2?", "שדה הכבידה יורד עם המרחק מהכוכב. מה המסה של כוכב הלכת?"].map((caption) => ({ to: (m: Model) => m.events.lap2, pace: 12 / T2, hideClock: true, caption })),
  draw: (P, m, t, part) => {
    disk(P, 0, 0, R);
    P.ring(0, 0, R1, { tone: "idle", w: 1, dash: "4 4" });
    P.ring(0, 0, R2, { tone: "idle", w: 1, dash: "4 4" });
    const s = m.state(t);
    P.circle(s.s1.x, s.s1.y, 6, { fill: "body" }); P.mono(s.s1.x, s.s1.y, "R₁", { tone: "data", size: 11, dxPx: 10, dyPx: -8 });
    P.circle(s.s2.x, s.s2.y, 6, { fill: "b2" }); P.mono(s.s2.x, s.s2.y, "R₂", { tone: "data", size: 11, dxPx: 10, dyPx: -8 });
    if (part < 3) askLabel(P, s.s2.x, s.s2.y, ask2[part], 0, -26); else askLabel(P, 0, 0, ask2[part], 0, -26);
  },
};
const esc = radialSpec({
  id: "bagrut-2026-q6", R, gm, r0: R, v0: Math.sqrt((2 * gm) / R), r1: 5 * R,
  answers: { "v@far": [Math.sqrt((2 * gm) / (3 * R)), 1] },
  points: { far: 3 * R },
  parts: [
    { caption: "גוף יוצא מפני הכוכב ולא חוזר לעולם. מה מהירות המילוט, לפי M ו-R?", ask: "v = ?", at: "planet" },
    { caption: "הקו בגרף נגמר על פני הכוכב. מה הרדיוס של כוכב הלכת?", ask: "R = ?", at: "planet" },
  ],
});
export const spec = joinSpecs("bagrut-2026-q6", [{ key: "e", spec: ell, parts: [0] }, { key: "o", spec: two, parts: [0, 1, 2, 3] }, { key: "r", spec: esc, parts: [0, 1] }]);
void M;
