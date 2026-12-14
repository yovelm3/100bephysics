import { spec as base } from "../../animations/q/bagrut-1984c-q2";
import type { Graph3, Item, Panel3, Scene3D } from "../types";
import { ask, compact, exact } from "./_kit";

/**
 * 1984 complement q2 in 3D: the acceleration is positive, then zero, then negative, and the body starts from rest. The
 * question gives no numbers, so the verified model (`base.formula()`) uses equal steps (±0.6 m/s², 1 s each): the body
 * speeds up, runs at a steady speed, and slows down to a stop.
 * Equal-time marks on the floor (every 0.25 s, like a strobe photo) show how the place changes; they are the motion
 * itself, not a graph. The question asks which x(t) graph fits; the animation draws none.
 * Arrows: the acceleration and the velocity are not asked, so both are in proportion.
 */
const k = 8;
export const CART = 0.22;
const STROBE = 0.25;
const SETTING: Item[] = [{ kind: "ground", id: "ground", y: 0, center: [0.6 * k, 0], size: [3 * k, 1.6 * k], rough: false }];

/** The question's acceleration graph (data): three steps, no numbers. */
export const GRAPH: Graph3 = {
  x: { label: "t", max: 3.3 },
  y: { label: "a", min: -1.2, max: 1.2 },
  lines: [
    { pts: [[0, 0.8], [1, 0.8]], tone: "acc" },
    { pts: [[1, 0], [2, 0]], tone: "acc" },
    { pts: [[2, -0.8], [3, -0.8]], tone: "acc" },
  ],
  title: "גרף התאוצה בשאלה:",
};
const panel: Panel3 = {
  given: [{ heb: "הגוף מתחיל לנוע ממנוחה." }, { heb: "התאוצה: חיובית, אחר כך אפס, ואחר כך שלילית (הגרף)." }],
  asked: [{ heb: "איזה מהגרפים א-ד מתאר את המקום", tex: "x(t)", then: "?" }],
  graph: GRAPH,
};

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  base,
  k,
  // 0.6 m/s → 1.5 units, 0.6 m/s² → 1.2 units
  scale: { vel: 2.5, acc: 2 },
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [0.6 * k, 0.3 * k, 0], dir: [0, 0, 1], span: [1.5 * k, 0.6 * k] },
    persp: { target: [0.6 * k, 0.3 * k, 0], dir: [0.12, 0.08, 1], span: [1.5 * k, 0.6 * k] },
  },
  allowNumbers: [],
  setting: () => SETTING,
  frame: (m, t) => {
    const b = m.state(t).b, top = 0.38 * CART;
    const items = compact([
      { kind: "vehicle", id: "cart", at: [b.x * k, 0, 0], len: CART * k, look: "cart", tone: "b2", facing: 1 },
      b.vx > 1e-6 && exact(scene, "v", [b.x * k - 0.6, (top + 0.12) * k, 0], [b.vx, 0, 0], "vel", "vel", "\\vec v"),
      Math.abs(b.a) > 1e-6 && t < 3 - 1e-9 && exact(scene, "a", [b.x * k - 0.6, (top + 0.26) * k, 0], [b.a, 0, 0], "acc", "acc", "\\vec a"),
      ask("askX", [b.x * k, top * k, 0], "x(t) = ?", [0, -90]),
    ]);
    // the place of the cart's middle every 0.25 s so far: marks on the floor
    for (let i = 0; i * STROBE <= t + 1e-9; i++) {
      const x = m.state(i * STROBE).b.x;
      items.push({ kind: "box", id: `mark${i}`, at: [x * k, 0.005, 0.2 * k], size: [0.012 * k, 0.01, 0.12 * k], tone: "soft", look: "road" });
    }
    return items;
  },
  parts: [
    {
      caption: "העגלה יוצאת ממנוחה. הסימנים על הרצפה נעשים בהפרשי זמן שווים: כשהם מתרחקים זה מזה היא מהירה יותר. איך המקום שלה משתנה בכל אחד משלושת השלבים?",
      panel,
    },
  ],
};
