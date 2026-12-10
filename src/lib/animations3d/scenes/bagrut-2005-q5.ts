import { spec as base, w, yEq, yT } from "../../animations/q/bagrut-2005-q5";
import type { Item, Scene3D } from "../types";
import { ask, asked, at2, compact, exact, heb, partFrom, tex, trail } from "./_kit";

/**
 * 2005 q5 in 3D: a bungee jump from a beam 77 m above the ground; 60 kg, K = 100 N/m, a spring 45 m long.
 * Free fall for 45 m, then the spring acts both ways (it is a spring, not a rubber cord): the motion from the moment it is
 * taut is one harmonic oscillation about the point where K·Δx = m·g. Part ה runs from the lowest point (2 m) to the
 * highest point, exactly half a period later: π·√(m/K).
 * The spring is drawn as a helix with a fixed number of coils and a fixed wire thickness; only the pitch changes with the
 * length (while it is still loose, at the start, it bends sideways instead of being squeezed).
 * Parts: א meaning of K · ב the spring's length · ג ΣF at 2 m · ד height where ΣF = 0 · ה time up from lowest to highest.
 */
const k = 1 / 8, g = 10, mass = 60, K = 100, H = 77, L0 = 45;
const P = (x: number, y: number, z = 0) => at2(k, x, y, z);
const beamY = H, figH = 5; // the figure is drawn 5 m tall (not to scale) so it can be seen; the spring holds its waist

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  // 1 N → 0.0016 units (3000 N ≈ 4.8 units ≈ 38 m); 1 m/s → 0.1 units
  scale: { force: 0.0016, vel: 0.1 },
  views: {
    flat: { target: P(0, 40), dir: [0, 0, 1], span: [120 * k, 86 * k] },
    persp: { target: P(0, 38), dir: [0.8, 0.28, 1], span: [110 * k, 86 * k] },
  },
  allowNumbers: ["0"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, 0], size: [120 * k, 60 * k], rough: true, grid: 5 * k },
    // the beam and the tower that holds it: the spring's fixed end
    { kind: "box", id: "beam", at: P(-4, beamY + 0.75), size: [22 * k, 1.5 * k, 5 * k], tone: "line" },
    { kind: "box", id: "tower", at: P(-15, (beamY + 1.5) / 2), size: [2.5 * k, (beamY + 1.5) * k, 5 * k], tone: "line" },
    { kind: "dim", id: "h77", from: P(30, 0), to: P(30, H), text: "77\\,\\text{m}", tone: "data" },
  ],
  frame: (m, t, part) => {
    const s = m.state(t).b, y = s.y, from = partFrom(scene, m, part);
    const taut = t >= m.events.taut - 1e-9;
    const chord = beamY - y;
    // a loose spring (before it is taut) bends sideways so that its length stays L0: sag of a quadratic arc of length L0
    const slack = taut ? 0 : Math.sqrt(Math.max(0, (3 * chord * (L0 - chord)) / 8)) * k;
    const items: Item[] = compact([
      { kind: "spring", id: "spring", from: P(0, beamY), to: P(0, y), coils: 18, radius: 1.3 * k, wire: 0.28 * k, tone: "body", slack },
      { kind: "figure", id: "jumper", at: P(0, y - 0.55 * figH), facing: 1, height: figH * k, tone: "runner" },
      trail("trail", m, "b", from, t, (x, yy) => P(x + 11, yy)),
      Math.abs(s.vy) > 0.3 && exact(scene, "V", P(8, y), [0, s.vy, 0], "vel", "vel", "\\vec V"),
    ]);
    // forces on Yitzhak: the weight always; the spring's force K·(yT − y) from the moment it is taut (up when stretched)
    const Fe = taut ? K * (yT - y) : 0;
    if (part >= 1 && part <= 4) {
      // the two forces side by side (both can point down, near the top), so they never cover each other
      items.push(exact(scene, "W", P(-3, y), [0, -mass * g, 0], "force", "force", "m\\vec g"));
      if (Math.abs(Fe) > 1) items.push(exact(scene, "Fe", P(3, y), [0, Fe, 0], "force", "force", "\\vec F_e"));
    }
    if (part === 0) {
      items.push(ask("askK", P(0, (beamY + y) / 2), "K = 100\\,\\text{N/m}\\;?", [70, 0]));
      if (taut && y < yT) {
        items.push(exact(scene, "Fe", P(3, y), [0, Fe, 0], "force", "force", "\\vec F_e"));
        items.push({ kind: "line", id: "stretch", pts: [P(-10, yT), P(-10, y)], tone: "data", dashed: true });
        items.push({ kind: "label", id: "dx", at: P(-10, (yT + y) / 2), label: tex("\\Delta x", "data"), offsetPx: [-24, 0] });
      }
    }
    const low = t >= m.events.low - 1e-9;
    if (part === 1 && low) {
      items.push({ kind: "line", id: "L0span", pts: [P(-10, beamY), P(-10, yT)], tone: "ask", dashed: true });
      items.push(ask("askL0", P(-10, (beamY + yT) / 2), "L_0 = ?", [-40, 0]));
    }
    if ((part === 1 || part === 2) && low) items.push({ kind: "dim", id: "h2", from: P(12, 0), to: P(12, 2), text: "2\\,\\text{m}", tone: "data" });
    if (part === 2 && low) {
      // ΣF is asked: exact direction (up at the lowest point), fixed length
      items.push(asked("Fnet", P(6, y + 1), [0, Math.sign(Fe - mass * g) || 1, 0], 2.2, "\\Sigma\\vec F"));
      items.push(ask("askF", P(6, y), "\\Sigma F = ?", [60, -30]));
    }
    if (part === 3) items.push(ask("askH", P(0, 40), "\\Sigma F = 0:\\; h = ?", [90, 0]));
    if (part === 4) {
      // the center of the oscillation (no value is shown: it is the answer of ד)
      items.push({ kind: "line", id: "eqLine", pts: [P(-12, yEq), P(12, yEq)], tone: "line", dashed: true });
      items.push({ kind: "label", id: "eqHeb", at: P(-12, yEq), label: heb("מרכז התנודה", "text"), offsetPx: [-50, 0] });
      items.push({ kind: "label", id: "eqX", at: P(12, yEq), label: tex("x = 0", "text"), offsetPx: [30, 0] });
      if (t >= m.events.top - 1e-9) items.push(ask("askT", P(0, y), "t = ?", [40, -20]));
    }
    return items;
  },
  parts: [{}, {}, {}, {}, { holds: (m) => [{ at: m.events.eq + (2 * Math.PI) / w / 2, label: "עובר במרכז התנודה: המהירות הכי גדולה", where: [0, yEq] }] }],
};
