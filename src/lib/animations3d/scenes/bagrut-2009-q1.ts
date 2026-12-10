import { spec as base } from "../../animations/q/bagrut-2009-q1";
import type { Scene3D } from "../types";
import { ask, at2, compact, exact, heb, partFrom, tex, trail } from "./_kit";

/**
 * 2009 q1 in 3D: A thrown up at 40 m/s from a 45 m roof, B up at 55 m/s from the foot, at the same moment (g = 10).
 * Both move only up and down (V has no horizontal part). Every position is the verified model's.
 * Parts: א height of passing · ב equal velocity vectors? · ג equal speeds, when? · ד a of A relative to y* (attached to B)
 * · ה V of A relative to y* at the throw · ו y* of A as time goes on.
 */
const k = 1 / 16, g = 10;
const P = (x: number, y: number) => at2(k, x, y);

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  // 1 m/s → 0.07 units (55 m/s ≈ 3.9 units); 1 m/s² → 0.12 units
  scale: { vel: 0.07, acc: 0.12 },
  views: {
    flat: { target: P(10, 82), dir: [0, 0, 1], span: [200 * k, 180 * k] },
    persp: { target: P(10, 70), dir: [0.75, 0.32, 1], span: [190 * k, 170 * k] },
  },
  allowNumbers: ["0"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [10 * k, 0], size: [210 * k, 90 * k], rough: true, grid: 10 * k },
    // the building (45 m), as in the question's drawing: A is thrown from its roof edge, B from its foot
    { kind: "box", id: "building", at: P(45, 22.5), size: [50 * k, 45 * k, 30 * k], tone: "soft", look: "building" },
    { kind: "dim", id: "h45", from: P(76, 0), to: P(76, 45), text: "45\\,\\text{m}", tone: "data" },
    // the positive direction of the whole system: up
    { kind: "arrow", id: "plus", from: P(-70, 60), vec: [0, 30 * k, 0], tone: "text", label: tex("+", "text") },
    { kind: "label", id: "plusHeb", at: P(-70, 60), label: heb("כיוון חיובי", "text"), offsetPx: [0, 18] },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), a = s.a, b = s.b;
    const from = partFrom(scene, m, part);
    const named = part === 1 || part === 2;
    const items = compact([
      { kind: "sphere", id: "A", at: P(a.x, a.y), r: 3 * k, tone: "body", look: "ball", label: tex("A", "text") },
      { kind: "sphere", id: "B", at: P(b.x, b.y), r: 3 * k, tone: "b2", look: "ball", label: tex("B", "text") },
      trail("trailA", m, "a", from, t, (x, y) => P(x, y)),
      trail("trailB", m, "b", from, t, (x, y) => P(x, y)),
      // the throw speeds are data: shown at the throw
      part === 0 && t < 0.35 && { kind: "label", id: "d40", at: P(a.x, a.y), label: tex("40\\,\\text{m/s}", "data"), offsetPx: [40, -10] },
      part === 0 && t < 0.35 && { kind: "label", id: "d55", at: P(b.x, b.y), label: tex("55\\,\\text{m/s}", "data"), offsetPx: [-40, -10] },
      // velocity arrows in proportion (not asked as a value in any part): beside each ball, vertical only
      part !== 3 && part !== 5 && Math.abs(a.vy) > 1e-6 && exact(scene, "VA", P(a.x + 5, a.y), [0, a.vy, 0], "vel", "vel", named ? "\\vec V_A" : "\\vec V"),
      part !== 3 && part !== 5 && Math.abs(b.vy) > 1e-6 && exact(scene, "VB", P(b.x - 5, b.y), [0, b.vy, 0], "vel", "vel", named ? "\\vec V_B" : "\\vec V"),
    ]);
    if (part === 0) {
      items.push({ kind: "line", id: "level", pts: [P(-40, a.y), P(40, a.y)], tone: "line", dashed: true });
      if (t >= m.events.pass - 1e-9) items.push(ask("askH", P(30, a.y), "h = ?", [30, -14]));
    }
    if (part === 1) items.push(ask("askVec", P(-60, 100), "\\vec V_A = \\vec V_B\\;?", [0, 0]));
    if (part === 2) items.push(ask("askMag", P(-60, 100), "|\\vec V_A| = |\\vec V_B|\\;?\\quad t = ?", [0, 0]));
    if (part >= 3) {
      // the axis attached to ball B: its origin is always at B (y* = 0), positive up
      const ax = b.x - 22;
      items.push(
        { kind: "arrow", id: "yStar", from: P(ax, b.y - 4), vec: [0, 46 * k, 0], tone: "b2", label: tex("y^*", "b2") },
        { kind: "line", id: "yStar0", pts: [P(ax - 4, b.y), P(b.x, b.y)], tone: "b2" },
        { kind: "label", id: "yStar0L", at: P(ax - 4, b.y), label: tex("y^* = 0", "b2"), offsetPx: [-34, 0] },
      );
      if (part === 3) {
        items.push(exact(scene, "gA", P(a.x + 5, a.y), [0, -g, 0], "acc", "acc", "\\vec g"), exact(scene, "gB", P(b.x - 5, b.y), [0, -g, 0], "acc", "acc", "\\vec g"));
        items.push(ask("askA", P(a.x, a.y), "a^* = ?", [44, -20]));
      }
      if (part === 4) {
        items.push({ kind: "label", id: "dVA", at: P(a.x, a.y), label: tex("V_A = 40\\,\\text{m/s}", "data"), offsetPx: [70, 18] });
        items.push({ kind: "label", id: "dVB", at: P(b.x, b.y), label: tex("V_B = 55\\,\\text{m/s}", "data"), offsetPx: [80, -30] });
        items.push(ask("askV", P(a.x, a.y), "V_A^* = ?", [70, -26]));
      }
      if (part === 5) {
        items.push({ kind: "line", id: "yStarA", pts: [P(ax, b.y), P(ax, a.y), P(a.x, a.y)], tone: "ask", dashed: true });
        if (t < m.events.pass - 1e-9) items.push(ask("askY", P(ax, (a.y + b.y) / 2), "y^*_A(t)\\;?", [-40, 0]));
      }
    }
    return items;
  },
};
