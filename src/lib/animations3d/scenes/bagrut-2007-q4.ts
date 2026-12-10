import { hA, loop, r, riseToG, spec as base, start, xA } from "../../animations/q/bagrut-2007-q4";
import type { Model } from "../../animations/engine";
import type { Item, Scene3D, V3 } from "../types";
import { ask, asked, at2, compact, exact, partFrom, tex, trail } from "./_kit";

/**
 * 2007 q4 in 3D: a frictionless track; a 0.2 kg body released at A, 1.2 m above C, enters a loop of r = 0.4 m
 * (C bottom, D and F the ends of the horizontal diameter, E the top). Part ה: released at B, 0.9 m above C.
 * The body's place and speed are the verified model's (energy conservation, checked against a step-by-step run).
 * The body rides on the track: its center is one body-radius from the track line, on the side the track pushes it.
 * Arrows: m·g and the centripetal acceleration v²/r in proportion; the track's force N is asked (at E in א, at F in ד),
 * so it always has the exact direction and a fixed length.
 */
const k = 4, g = 10, mass = 0.2, rb = 0.06;
const P = (x: number, y: number, z = 0) => at2(k, x, y, z);
const keyOf = (part: number) => (part === 4 ? "B:b" : "A:b");

/** The body's place, the unit direction of motion, the unit normal from the track toward the body, and the speed. */
function onTrack(m: Model, key: string, t: number) {
  const b = m.state(t)[key];
  let d: [number, number] = [b.vx, b.vy];
  if (Math.hypot(d[0], d[1]) < 1e-6) { const n = m.state(t + 1e-3)[key]; d = [n.x - b.x, n.y - b.y]; }
  const l = Math.hypot(d[0], d[1]) || 1, tx = d[0] / l, ty = d[1] / l;
  // the track pushes the body to the left of its motion: up on the ramp, toward the center inside the loop
  return { x: b.x, y: b.y, tx, ty, nx: -ty, ny: tx, v: Math.hypot(b.vx, b.vy) };
}

export const scene: Scene3D = {
  id: base.id,
  world: "indoor",
  base,
  k,
  // 1 N → 0.5 units (m·g = 2 N ≈ 1 unit); 1 m/s → 0.3 units; 1 m/s² → 0.045 units
  scale: { force: 0.5, vel: 0.3, acc: 0.045 },
  views: {
    flat: { target: P(-0.4, 0.62), dir: [0, 0, 1], span: [3.5 * k, 1.8 * k] },
    persp: { target: P(-0.35, 0.5), dir: [0.75, 0.42, 1], span: [3.3 * k, 1.9 * k] },
  },
  setting: () => {
    const pts: V3[] = [...start(hA), ...loop, ...riseToG().slice(1)].map(([x, y]) => P(x, y));
    const items: Item[] = [
      { kind: "ground", id: "ground", y: -0.02 * k, center: [-0.4 * k, 0], size: [3.6 * k, 1.6 * k], rough: true, grid: 0.2 * k },
      { kind: "track", id: "track", pts, width: 0.22 * k, smooth: true },
      { kind: "label", id: "ptA", at: P(xA, hA), label: tex("A", "data"), offsetPx: [-16, -10] },
      { kind: "label", id: "ptG", at: P(1.15, 0.85), label: tex("G", "data"), offsetPx: [16, 0] },
    ];
    for (const [lab, x, y] of [["C", 0, 0], ["D", r, r], ["E", 0, 2 * r], ["F", -r, r]] as const) {
      items.push({ kind: "label", id: `pt${lab}`, at: P(x, y), label: tex(lab, "data"), offsetPx: y === 0 ? [0, 18] : [(x / r) * 18, y === 2 * r ? -16 : 0] });
    }
    return items;
  },
  frame: (m, t, part) => {
    const key = keyOf(part), b = onTrack(m, key, t), from = partFrom(scene, m, part);
    const ev = (n: string) => m.events[`${part === 4 ? "B" : "A"}:${n}`];
    const c: V3 = P(b.x + rb * b.nx, b.y + rb * b.ny);
    const inLoop = part !== 4 && t >= ev("C") - 1e-9;
    const items: Item[] = compact([
      { kind: "sphere", id: "body", at: c, r: rb * k, tone: "body", look: "ball" },
      trail("trail", m, key, from, t, (x, y) => P(x, y, 0.07)),
      b.v > 0.05 && exact(scene, "V", c, [b.v * b.tx, b.v * b.ty, 0], "vel", "vel", "\\vec V"),
      t < 0.3 && part !== 4 && { kind: "label", id: "mass", at: c, label: tex("0.2\\,\\text{kg}", "data"), offsetPx: [0, -22] },
    ]);
    // inside the loop: unit vector from the body to the loop's center (0, r)
    const ux = -b.x, uy = r - b.y, ul = Math.hypot(ux, uy) || 1;
    const toCenter: V3 = [ux / ul, uy / ul, 0];
    const ac = (b.v * b.v) / r;
    if (part === 0 || part === 3) {
      items.push({ kind: "dim", id: "h12", from: P(-1.95, 0), to: P(-1.95, 1.2), text: "1.2\\,\\text{m}", tone: "data" });
      items.push({ kind: "line", id: "radius", pts: [P(0, r), P(r * 0.7071, r - r * 0.7071)], tone: "data" });
      items.push({ kind: "label", id: "rLab", at: P(0.08, r - 0.12), label: tex("r = 0.4\\,\\text{m}", "data"), offsetPx: [24, 6] });
      if (inLoop) items.push(exact(scene, "ac", c, [toCenter[0] * ac, toCenter[1] * ac, 0], "acc", "acc", "\\vec a_c"));
    }
    if (part === 0 && t >= ev("E") - 1e-9) {
      items.push(exact(scene, "W", c, [0, -mass * g, 0], "force", "force", "m\\vec g"));
      items.push(asked("N", P(0.05, 2 * r), [0, -1, 0], 1.1, "\\vec N"));
      items.push(ask("askN", c, "N = ?", [60, -30]));
    }
    if (part === 1) {
      if (inLoop) items.push(asked("N", c, toCenter, 1.1, "\\vec N", "force"));
      items.push(ask("askE", P(0.8, 1.15), "E = \\text{const}\\;?", [0, 0]));
    }
    if (part === 2) {
      items.push(exact(scene, "W", c, [0, -mass * g, 0], "force", "force", "m\\vec g"));
      // the part of the weight along the motion: against it on the way up from C to E
      const along = -mass * g * b.ty;
      items.push(exact(scene, "Wt", c, [along * b.tx, along * b.ty, 0], "force", "runner", "m\\vec g_{\\parallel}"));
      items.push(ask("askV", c, "|\\vec V|\\downarrow\\;?", [44, -26]));
    }
    if (part === 3 && t >= ev("F") - 1e-9) {
      // the force of the body on the track at F: away from the center (Newton's third law)
      items.push(asked("Nt", c, [-toCenter[0], -toCenter[1], 0], 1.1, "\\vec N'"));
      items.push(ask("askNt", c, "N' = ?", [-70, -26]));
    }
    if (part === 4) {
      const s0 = start(0.9)[0];
      items.push({ kind: "label", id: "ptB", at: P(s0[0], 0.9), label: tex("B", "data"), offsetPx: [-16, -8] });
      items.push({ kind: "dim", id: "h09", from: P(-1.75, 0), to: P(-1.75, 0.9), text: "0.9\\,\\text{m}", tone: "data" });
      if (t >= ev("end") - 1e-9) items.push(ask("askE", P(0, 2 * r), "E\\;?", [20, -18]));
    }
    return items;
  },
};
