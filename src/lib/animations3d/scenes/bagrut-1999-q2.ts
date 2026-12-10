import { spec as base } from "../../animations/q/bagrut-1999-q2";
import type { Item, Scene3D } from "../types";
import { ask, asked, at2, compact, exact, partFrom, tex, trail } from "./_kit";

/**
 * 1999 q2 in 3D: A (m₁ = 3 kg) and B (m₂ = 2 kg) on a string over a pulley, held at rest 3.5 m above the floor by a
 * person until t = 2 s; from 2 s to 4 s the person pushes B down with 15 N; at 4 s the person lets go.
 * No incline and no friction in this question. Bodies' heights are the bottoms of the boxes (B's lowest point is the
 * asked distance to the floor). The pulley turns with the string: angle = (yA − 3.5 m) / r.
 * Parts: א T at rest · ב1 a while pushing · ב2 T while pushing · ג a after letting go · ד the smallest distance of B.
 * Each arrow is in proportion (scale × newtons), except the quantity that the question asks: exact direction, fixed length.
 */
const k = 1, g = 10, mA = 3, mB = 2, F = 15, H = 3.5, r = 0.5, yPulley = 7.85;
const P = (x: number, y: number, z = 0) => at2(k, x, y, z);
const xA = 0.5, xB = -0.5, hA = 0.5, hB = 0.42;
/** Tension from Newton's second law on each body (A up positive, B down positive): from the question's data only. */
const tension = (push: number) => (mA * (mB * g + push) + mA * mB * g) / (mA + mB);
const accel = (push: number) => (mB * g + push - mA * g) / (mA + mB); // B down positive (A up)

export const scene: Scene3D = {
  id: base.id,
  world: "indoor",
  base,
  k,
  // 1 N → 0.045 units (33 N ≈ 1.5 m); 1 m/s → 0.6 units; 1 m/s² → 0.55 units
  scale: { force: 0.045, vel: 0.6, acc: 0.55 },
  views: {
    flat: { target: P(0, 4.1), dir: [0, 0, 1], span: [8.6, 9] },
    persp: { target: P(0, 3.9), dir: [0.85, 0.35, 1], span: [8, 8.6] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [9, 5], rough: true, grid: 0.5 },
    // the beam the pulley hangs from, and its axle
    { kind: "box", id: "beam", at: P(0, 8.42), size: [4.4, 0.24, 1.2], tone: "line" },
    { kind: "line", id: "axle", pts: [P(0, 8.3), P(0, yPulley)], tone: "line" },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), A = s.A, B = s.B;
    const from = partFrom(scene, m, part);
    const topA = A.y + hA, topB = B.y + hB, cA = A.y + hA / 2, cB = B.y + hB / 2;
    const pushing = t >= 2 - 1e-12 && t < 4 - 1e-12, holding = t < 2 - 1e-12;
    const items: Item[] = compact([
      { kind: "pulley", id: "pulley", at: P(0, yPulley), r, angle: (A.y - H) / r },
      // the string leaves the pulley's rim straight down on both sides
      { kind: "line", id: "strA", pts: [P(xA, yPulley), P(xA, topA)], tone: "text", width: 2 },
      { kind: "line", id: "strB", pts: [P(xB, yPulley), P(xB, topB)], tone: "text", width: 2 },
      { kind: "box", id: "A", at: P(xA, cA), size: [0.55, hA, 0.55], tone: "body", look: "crate", label: tex("A", "text") },
      { kind: "box", id: "B", at: P(xB, cB), size: [0.45, hB, 0.45], tone: "b2", look: "crate", label: tex("B", "text") },
      { kind: "label", id: "mA", at: P(xA + 0.3, cA), label: tex("m_1 = 3\\,\\text{kg}", "data"), offsetPx: [52, 0] },
      { kind: "label", id: "mB", at: P(xB - 0.25, cB), label: tex("m_2 = 2\\,\\text{kg}", "data"), offsetPx: [-52, 0] },
      // the positive direction differs per body, by the system's motion: A up, B down
      { kind: "arrow", id: "plusA", from: P(xA + 0.75, topA + 0.1), vec: [0, 0.45, 0], tone: "text", label: tex("+", "text") },
      { kind: "arrow", id: "plusB", from: P(xB - 0.7, B.y + 0.1), vec: [0, -0.45, 0], tone: "text", label: tex("+", "text") },
    ]);
    // the person: on a stand, holding B (until 2 s), then pushing B down (2 s to 4 s), then gone
    if (holding || pushing) {
      const sx = -2.3, feet = H - 0.55;
      items.push({ kind: "box", id: "stand", at: P(sx, feet / 2), size: [1.1, feet, 0.9], tone: "soft" });
      items.push({ kind: "figure", id: "person", at: P(sx, feet), facing: 1, height: 1.75, reach: holding ? P(xB - 0.23, cB) : P(xB, topB + 0.02), tone: "runner" });
    }
    if (pushing) items.push(exact(scene, "F", P(xB - 0.12, topB + 0.42), [0, -F, 0], "force", "runner", "\\vec F = 15\\,\\text{N}"));
    if ((part === 0 || part === 4) && t < 0.8) items.push({ kind: "dim", id: "h35", from: P(1.7, 0), to: P(1.7, H), text: "3.5\\,\\text{m}", tone: "data" });

    // weights: always in proportion (data: m·g)
    const showForces = part <= 3;
    if (showForces) {
      items.push(exact(scene, "WA", P(xA, A.y), [0, -mA * g, 0], "force", "force", "m_1\\vec g"));
      items.push(exact(scene, "WB", P(xB, B.y), [0, -mB * g, 0], "force", "force", "m_2\\vec g"));
    }
    // tension: asked in א (at rest) and in ב2 (while pushing); after the hand lets go it is not asked: in proportion
    const tFixed = 0.9;
    if (part === 0) {
      items.push(asked("TA", P(xA, topA), [0, 1, 0], tFixed, "\\vec T"), asked("TB", P(xB, topB), [0, 1, 0], tFixed, "\\vec T"));
      items.push(ask("askT", P(0, 6.6), "T = ?", [0, 0]));
    }
    if (part === 1 && t >= 2) items.push(asked("TA", P(xA, topA), [0, 1, 0], tFixed, "\\vec T", "force"), asked("TB", P(xB, topB), [0, 1, 0], tFixed, "\\vec T", "force"));
    if (part === 2 && t >= 2) {
      items.push(asked("TA", P(xA, topA), [0, 1, 0], tFixed, "\\vec T"), asked("TB", P(xB, topB), [0, 1, 0], tFixed, "\\vec T"));
      items.push(ask("askT", P(xA + 0.3, topA + 0.5), "T = ?", [60, -10]));
    }
    if (part === 3) {
      const T = pushing ? tension(F) : t >= 4 ? tension(0) : mA * g;
      items.push(exact(scene, "TA", P(xA, topA), [0, T, 0], "force", "force", "\\vec T"), exact(scene, "TB", P(xB, topB), [0, T, 0], "force", "force", "\\vec T"));
    }
    // acceleration: asked in ב1 (pushing) and in ג (after letting go): exact direction, fixed length; in ב2 it is known
    const aB = pushing ? accel(F) : t >= 4 ? accel(0) : 0; // B down positive
    if (part === 1 && t >= 2) {
      items.push(asked("aA", P(xA + 0.95, cA), [0, Math.sign(aB), 0], 0.7, "\\vec a"), asked("aB", P(xB - 0.95, cB), [0, -Math.sign(aB), 0], 0.7, "\\vec a"));
      items.push(ask("askA", P(xA + 0.3, topA + 0.5), "a = ?", [60, -10]));
    }
    if (part === 2 && t >= 2) items.push(exact(scene, "aA", P(xA + 0.95, cA), [0, aB, 0], "acc", "acc", "\\vec a"), exact(scene, "aB", P(xB - 0.95, cB), [0, -aB, 0], "acc", "acc", "\\vec a"));
    if (part === 3 && t >= 4 - 1e-12) {
      items.push(asked("aA", P(xA + 0.95, cA), [0, Math.sign(aB), 0], 0.7, "\\vec a"), asked("aB", P(xB - 0.95, cB), [0, -Math.sign(aB), 0], 0.7, "\\vec a"));
      items.push(ask("askA", P(xA + 0.3, topA + 0.5), "a = ?", [60, -10]));
    }
    // velocities in proportion (never asked here)
    if (part >= 1) {
      if (Math.abs(A.vy) > 0.02) items.push(exact(scene, "VA", P(xA + 1.5, cA), [0, A.vy, 0], "vel", "vel", "\\vec V"));
      if (Math.abs(B.vy) > 0.02) items.push(exact(scene, "VB", P(xB - 1.5, cB), [0, B.vy, 0], "vel", "vel", "\\vec V"));
    }
    if (part === 4) {
      const tr = trail("trailB", m, "B", from, t, (x, y) => P(x - 0.32, y));
      if (tr) items.push(tr);
      if (t >= m.events.lowest - 1e-9) {
        items.push({ kind: "line", id: "dSpan", pts: [P(xB - 0.4, 0), P(xB - 0.4, B.y)], tone: "ask", dashed: true });
        items.push(ask("askD", P(xB - 0.4, B.y / 2), "d = ?", [-44, 0]));
      }
    }
    return items;
  },
};
