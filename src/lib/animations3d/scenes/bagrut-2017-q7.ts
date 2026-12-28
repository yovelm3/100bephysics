import { spec as base } from "../../animations/q/bagrut-2017-q7";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, tex, moving } from "./_kit";

/**
 * 2017 q7 in 3D (batch 4): a lab cart (1.2 kg) on a smooth bench, a horizontal spring (30 N/m) to a fixed post on the
 * left. Pulled 10 cm to A and let go: it moves A → O → B → O. Every place is the verified model's (`base.formula()`,
 * x = A·cos ωt from equilibrium O, + to the right): the cart's middle is at L₀ + x, as in 2D (L₀ = 0.3 m, the post at
 * x = 0). The cart is to scale (16 cm), the points B, O, A are pins on the bench.
 * Arrows: the speed at O is asked (ד), so the velocity has the exact direction and a fixed length; ג asks the directions
 * of the velocity and of the acceleration from B to O, and ה whether the speed can be zero with an acceleration, so
 * those two parts show no arrow. No acceleration or force arrow anywhere (ד asks its size, ג its direction). Text never
 * moves: no labels on moving arrows (the legend names them), the pins' names and the badges stand still.
 */
const k = 1, L0 = 0.3, AMP = 0.1, LEN = 0.16, BENCH = 0;
const H = 0.38 * LEN;
/** The cart's middle at the bench (the model's point): L₀ + x. */
export const cartAt = (x: number): V3 => [L0 + x, BENCH, 0];

const given: Row3[] = [
  { heb: "מסת הקרונית:", tex: "1.2\\,\\text{kg}" },
  { heb: "קבוע הקפיץ:", tex: "30\\,\\text{N/m}" },
  { heb: "מזיזים מ-O ל-A, הקפיץ נמתח", tex: "10\\,\\text{cm}", then: "ומשחררים ממנוחה. בלי חיכוך." },
];
const givenC: Row3[] = [...given, { heb: "אחרי O הקרונית נעצרת לרגע ב-B, ואז חוזרת אל O." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של הקרונית (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = LEG): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  // ה asks whether the speed can be zero (in words in the question): 0 is its wording, not a value
  allowNumbers: ["0"],
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [0.25, 0.08, 0], dir: [0, 0, 1], span: [0.7, 0.3] },
    persp: { target: [0.25, 0.08, 0], dir: [0.15, 0.1, 1], span: [0.7, 0.3] },
  },
  setting: () => [
    { kind: "track", id: "bench", pts: [[-0.06, BENCH, 0], [0.62, BENCH, 0]], width: 0.18, smooth: true, floorY: -0.5 },
    { kind: "ground", id: "floor", y: -0.5, center: [0.3, 0], size: [3, 2], rough: false },
    { kind: "box", id: "post", at: [-0.02, 0.05, 0], size: [0.04, 0.1, 0.12], tone: "soft", look: "steel" },
    ...([["B", -AMP], ["O", 0], ["A", AMP]] as [string, number][]).map(([L, x]): Item => ({ kind: "pin", id: `p${L}`, at: [L0 + x, BENCH, 0.075], h: 0.022, tone: "data", label: tex(L, "data") })),
  ],
  frame: (m, t, part) => {
    const s = m.state(t).b, c = cartAt(s.x);
    const items: Item[] = compact([
      { kind: "spring", id: "spring", from: [0, H * 0.55, 0], to: [c[0] - LEN / 2, H * 0.55, 0], coils: 12, radius: 0.012, wire: 0.0025, tone: "line" },
      { kind: "vehicle", id: "cart", at: c, len: LEN, look: "cart", tone: "paint" },
      part !== 2 && part !== 4 && Math.abs(s.vx) > 1e-6 && (part === 0 ? asked("v", [c[0], H + 0.05, 0], [s.vx, 0, 0], 0.1, undefined, "vel") : moving(scene, m, part, ["b"], "v", [c[0], H + 0.05, 0], [s.vx, 0, 0], 0.1)),
    ]);
    items.push(ask("ask", [0.25, 0.22, 0], ["v,\\ a\\;?", "t = ?", "\\vec v,\\ \\vec a\\;?", "v,\\ a = ?", "v = 0,\\ a \\ne 0\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "כשהקרונית מתקרבת ל-O, הקפיץ פחות ופחות מתוח. מה זה אומר על הכוח שלו, ולכן על התאוצה?",
      panel: panel(given, [{ heb: "התנועה מ-A ל-O: מהירות קבועה, תאוצה קבועה, או תאוצה שמשתנה?" }]),
    },
    {
      caption: "מ-A עד O זה חלק מסיבוב שלם של התנודה. איזה חלק מזמן המחזור? ואת זמן המחזור מוצאים מהמסה ומקבוע הקפיץ.",
      panel: panel(given, [{ heb: "הזמן מהשחרור ב-A עד המעבר הראשון ב-O:", tex: "t = ?" }]),
    },
    {
      caption: "בדרך מ-B אל O: לאן הקרונית זזה? ולאן מושך אותה הקפיץ, כשהוא מכווץ? התאוצה תמיד בכיוון הכוח השקול.",
      panel: panel(givenC, [{ heb: "הכיוון של המהירות ושל התאוצה (אל B או אל O) בדרך מ-B אל O" }], []),
    },
    {
      caption: "ב-O הקפיץ רפוי. מה הכוח שלו שם, ולכן מה התאוצה? והמהירות: שם כל האנרגיה של הקפיץ כבר הפכה לקינטית.",
      panel: panel(given, [{ heb: "גודל המהירות וגודל התאוצה ב-O:", tex: "v,\\ a = ?" }]),
    },
    {
      caption: "איפה הקרונית נעצרת לרגע? ומה עושה הקפיץ בדיוק באותו רגע, כשהוא הכי מתוח או הכי מכווץ?",
      panel: panel(givenC, [{ heb: "האם יכול להיות שהמהירות אפס, והתאוצה לא אפס?" }], []),
    },
  ],
};
