import { body, simulate, type AnimSpec, type Model, type State } from "../engine";
import { askLabel, askSpan } from "../kits";

/**
 * 2005 q5: a bungee jump from a beam 77 m high; 60 kg, K = 100 N/m, the spring 45 m long; he turns at 2 m above the ground.
 * The question says a spring (not a rubber cord), so once it starts to stretch it acts both ways, also when it is
 * shorter than its own length (owner's decision, round 13): the way up from the lowest point is half an oscillation,
 * T/2 = π·√(m/K), and it ends at the highest point.
 * Build 1: free fall to the spring's length, then y = yEq + A·cos(ω(t − t1) + φ), ω = √(K/m).
 * Build 2: weight and the spring's force K·(yT − y) (from the moment it is taut), step by step.
 */
const g = 10, m = 60, K = 100, H = 77, L0 = 45;
export const yT = H - L0, w = Math.sqrt(K / m), yEq = yT - (m * g) / K;
const t1 = Math.sqrt((2 * L0) / g), v1 = -g * t1;
const C = yT - yEq, S = v1 / w;
const Amp = Math.hypot(C, S), ph = Math.atan2(-S, C); // y − yEq = Amp·cos(w·u + ph)
const uLow = (Math.PI - ph) / w, uBack = (2 * Math.PI - 2 * ph) / w; // back at the spring's length, going up
const tLow = t1 + uLow, tBack = t1 + uBack, tTop = tLow + Math.PI / w;
const formula = (): Model => {
  const state = (tq: number): State => {
    const t = Math.min(Math.max(tq, 0), tTop);
    if (t <= t1) return { b: body(0, H - 0.5 * g * t * t, 0, -g * t) };
    const u = t - t1; return { b: body(0, yEq + Amp * Math.cos(w * u + ph), 0, -Amp * w * Math.sin(w * u + ph)) };
  };
  return {
    state,
    events: { taut: t1, eq: t1 + (Math.PI / 2 - ph) / w, low: tLow, back: tBack, top: tTop },
    values: { yLow: yEq - Amp, Fnet: K * (yT - (yEq - Amp)) - m * g, up: tTop - tLow, yTop: yEq + Amp },
  };
};
const simulation = (): Model => {
  const res = simulate({
    init: { b: body(0, H, 0, 0) },
    accel: (s, _t, f) => ({ b: { ax: 0, ay: -g + (f.has("taut") ? (K * (yT - s.b.y)) / m : 0) } }),
    events: [
      { name: "taut", when: (s) => s.b.y <= yT },
      { name: "eq", when: (s) => s.b.y <= yEq },
      { name: "low", when: (s, _t, f) => f.has("taut") && s.b.vy >= 0, record: (s) => ({ yLow: s.b.y, Fnet: K * (yT - s.b.y) - m * g }) },
      { name: "back", when: (s, _t, f) => f.has("low") && s.b.y >= yT },
      { name: "top", when: (s, _t, f) => f.has("back") && s.b.vy <= 0, stop: true, record: (s) => ({ yTop: s.b.y }) },
    ],
    tMax: 20,
    dt: 1e-4,
  });
  res.model.values.up = res.model.events.top - res.model.events.low;
  return res.model;
};
export const spec: AnimSpec = {
  id: "bagrut-2005-q5",
  view: { x0: -60, x1: 60, y0: -3, y1: 82 },
  formula,
  simulation,
  order: ["taut", "eq", "low", "back", "top"],
  scale: 77,
  answers: { yLow: [2, 1e-6], Fnet: [2400, 1e-6], up: [2.4334672055841673, 1e-6] },
  parts: [
    { to: (mm) => mm.events.low, pace: 0.4, caption: "K = 100 N/m. מה המשמעות של הנתון הזה?" },
    { to: (mm) => mm.events.low, pace: 0.4, caption: "יצחק נופל וחוזר למעלה בגובה 2 m מעל הקרקע. מה האורך של הקפיץ הרפוי?" },
    { to: (mm) => mm.events.low, pace: 0.4, caption: "מה הכוח השקול על יצחק בגובה 2 m, בגודל ובכיוון?" },
    { to: (mm) => mm.events.low, pace: 0.4, caption: "באיזה גובה הכוח השקול עליו אפס?" },
    { from: (mm) => mm.events.low, to: (mm) => mm.events.top, pace: 0.4, hideClock: true, caption: "כמה זמן לוקח לו לעלות מהנקודה הנמוכה ביותר לנקודה הגבוהה ביותר?",
      holds: (mm) => [{ at: mm.events.top, label: "הנקודה הגבוהה ביותר: נעצר לרגע", where: [0, mm.state(mm.events.top).b.y] }] },
  ],
  draw: (P, mm, t, part) => {
    P.ground(0, -58, 58);
    P.line(-12, H, 6, H, { tone: "line", w: 5 });
    const b = mm.state(t).b;
    // the spring acts from the moment it is taut, also when it is shorter than its own length (on the way up)
    if (t >= t1) P.spring(0, H, 0, b.y + 1, { coils: 14, ampPx: 6 }); else P.poly([[0, H], [2.5, (H + b.y) / 2], [0, b.y + 1]], { close: false, fill: "none", tone: "line", w: 1.4 });
    P.circle(0, b.y, 7, { fill: "runner" });
    if (Math.abs(b.vy) > 0.5) P.arrowPx(5, b.y, 0, -b.vy * 1.6, { tone: "vel", label: "v" });
    P.dim(30, 0, 30, H, "77 m", { offPx: 0 });
    const low = t >= mm.events.low - 1e-9;
    if (part === 0) askLabel(P, 0, (H + b.y) / 2, "K = 100 ?", 14, 0);
    if (part === 1 && low) askSpan(P, -10, H, yT, "L₀ = ?", 0);
    if (part === 2 && low) askLabel(P, 0, b.y, "ΣF = ?", 14, -10);
    if (part === 3) askLabel(P, 0, 40, "ΣF = 0: h = ?", 30, 0);
    if (part === 4 && t >= mm.events.top - 1e-9) askLabel(P, 0, b.y, "t = ?", 14, 0);
  },
};
