import { spec as base } from "../../animations/q/bagrut-2015-q5";
import type { Item, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, tex } from "./_kit";

/**
 * 2015 q5 in 3D: the space station in a circular orbit 400 km above the equator (M = 5.98·10²⁴ kg, R = 6.37·10⁶ m).
 * Earth and the orbit are to the same scale (6.37 : 6.77). The orbit lies in the equator's plane (xz); the 2D model's
 * plane (x, y) maps to (x, −z), so seen from above the north pole the station moves counterclockwise, like Earth turns.
 * Earth is not turning in the picture: part ד says to neglect it. The angular velocity ω points along Earth's axis.
 * The station's acceleration is asked (א): exact direction (to the center), fixed length.
 */
const k = 1e-6, R = 6.37e6, r = 6.77e6;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  base,
  k,
  // the speed is the same all the way round: 1 m/s → 0.00022 units (7.7 km/s ≈ 1.7 units)
  scale: { vel: 0.00022 },
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.5 * r * k, 2.5 * r * k] },
    persp: { target: [0, 0, 0], dir: [0.25, 1.5, 0.8], span: [2.4 * r * k, 2.2 * r * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [
    { kind: "planet", id: "earth", r: R * k, spin: 0 },
    { kind: "ring", id: "orbit", center: [0, 0, 0], r: r * k, normal: "y", tone: "line", dashed: true },
    { kind: "label", id: "M", at: [0, -R * k, 0], label: tex("M = 5.98\\cdot10^{24}\\,\\text{kg}", "data"), offsetPx: [0, 22] },
    // Earth's radius (data) at its surface, and the height of the orbit (data) from the surface out to the orbit
    { kind: "label", id: "R", at: [-R * k * 0.7071, R * k * 0.7071, 0], label: tex("R = 6.37\\cdot10^6\\,\\text{m}", "data"), offsetPx: [-70, -14] },
    { kind: "dim", id: "hdim", from: [-R * k, 0, 0], to: [-r * k, 0, 0], text: "400\\,\\text{km}", tone: "data" },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b;
    const c = P(b.x, b.y);
    const from = base.parts[part].from?.(m) ?? 0;
    const pts: V3[] = [];
    if (t > from + 1e-9) for (let i = 0; i <= 120; i++) { const s = m.state(from + ((t - from) * i) / 120).b; pts.push(P(s.x, s.y)); }
    const toCenter: V3 = [-c[0], 0, -c[2]];
    const items: Item[] = compact([
      // the station is drawn far larger than to scale, so it can be seen
      { kind: "sphere", id: "station", at: c, r: 0.42, tone: "body", look: "station", dir: [b.vx, 0, -b.vy] },
      pts.length > 1 && { kind: "line", id: "trail", pts, tone: "body", dashed: true },
      exact(scene, "V", c, [b.vx, 0, -b.vy], "vel", "vel", "\\vec V"),
      // the axis of the station's angular velocity: through Earth's center, along the axis (north)
      { kind: "arrow", id: "omega", from: [0, R * k + 0.15, 0], vec: [0, 1.6, 0], tone: "acc", label: tex("\\vec\\omega", "acc") },
      { kind: "line", id: "axis", pts: [[0, -R * k - 0.5, 0], [0, R * k + 0.15, 0]], tone: "line", dashed: true },
    ]);
    items.push(asked("a", c, toCenter, 1.1, "\\vec a", part === 0 ? "ask" : "force"));
    if (part === 0) items.push(ask("askA", c, "a = ?", [26, -26]));
    if (part === 1) items.push(ask("askS", c, "?", [26, -26]));
    if (part === 2) items.push(ask("askW", c, "?", [26, -26]));
    if (part === 3) {
      // the point on the equator that the station passed over at t = 0 (Earth's turning neglected)
      items.push({ kind: "sphere", id: "spot", at: [R * k, 0, 0], r: 0.09, tone: "ask" });
      items.push(ask("askN", [R * k, 0, 0], "N = ?", [30, 24]));
    }
    if (part === 4) items.push(ask("askE", c, "E = \\text{const}\\;?", [30, -26]));
    return items;
  },
};
