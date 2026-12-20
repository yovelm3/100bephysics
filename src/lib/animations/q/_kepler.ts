import { body, simulate, type AnimSpec, type Model, type Painter, type PartAnim, type State } from "../engine";

/**
 * A satellite on an ellipse around a planet at the origin (the right-hand focus on the drawing is not used: the planet
 * is at x = 0). It starts at the far point (apocenter, on the left, x = −rA) and goes down and around.
 * Build 1: Kepler's equation (mean anomaly → eccentric anomaly). Build 2: Newton's law of gravitation, step by step.
 * Events: peri (the near point, half a period), apo (back at the start, one period).
 */
export function keplerSpec(o: { id: string; gm: number; rA: number; rP: number; parts: PartAnim[]; view: AnimSpec["view"]; draw: (P: Painter, m: Model, t: number, part: number) => void; answers?: AnimSpec["answers"] }): AnimSpec {
  const a = (o.rA + o.rP) / 2, e = (o.rA - o.rP) / (o.rA + o.rP), b = a * Math.sqrt(1 - e * e);
  const n = Math.sqrt(o.gm / a ** 3), T = (2 * Math.PI) / n;
  const vA = Math.sqrt(o.gm * (2 / o.rA - 1 / a));
  const formula = (): Model => {
    const state = (tq: number): State => {
      const t = Math.min(Math.max(tq, 0), T), M = Math.PI + n * t;
      let E = M;
      for (let i = 0; i < 50; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      const Ed = n / (1 - e * Math.cos(E));
      return { b: body(a * (Math.cos(E) - e), b * Math.sin(E), -a * Math.sin(E) * Ed, b * Math.cos(E) * Ed) };
    };
    return { state, events: { peri: T / 2, apo: T }, values: { vA, vP: (vA * o.rA) / o.rP } };
  };
  const simulation = (): Model => {
    const res = simulate({
      init: { b: body(-o.rA, 0, 0, -vA) },
      accel: (s) => { const r = Math.hypot(s.b.x, s.b.y), k = -o.gm / r ** 3; return { b: { ax: k * s.b.x, ay: k * s.b.y } }; },
      events: [
        { name: "peri", when: (s) => s.b.x > 0 && s.b.y >= 0, record: (s) => ({ vP: Math.hypot(s.b.vx, s.b.vy) }) },
        { name: "apo", when: (s, _t, f) => f.has("peri") && s.b.x < 0 && s.b.y <= 0, stop: true },
      ],
      tMax: T * 1.05,
      dt: T / 4e5,
      sampleDt: T / 2000,
    });
    res.model.values.vA = vA;
    return res.model;
  };
  return { id: o.id, view: o.view, formula, simulation, order: ["peri", "apo"], scale: o.rA, tolTime: T * 1e-3, relTol: 2e-3, answers: o.answers, parts: o.parts, draw: o.draw };
}
