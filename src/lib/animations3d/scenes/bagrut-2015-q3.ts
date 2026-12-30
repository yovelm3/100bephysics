import { spec as base } from "../../animations/q/bagrut-2015-q3";
import type { Graph3, Item, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, heb, SKETCH_NOTE, tex } from "./_kit";

/**
 * 2015 q3 in 3D (batch 5): Tami stands on a bathroom scale inside an elevator, seen from inside the cabin (the cabin
 * does not move in the picture, as in the 2D spec: its direction and its speed are asked in ד and ה). The scale's
 * display shows what the question's graph shows at each moment (50, 47.5, 50, 52.5, 50 kg in the stretches A to E),
 * and the side graph's cursor runs with the same clock. The verified model (`base.formula()`) holds the elevator's
 * motion; nothing in the picture shows it.
 * Tami is a Rocketbox person (`filmer`), her feet on the scale's top. Real sizes (the cabin 1.6 m wide, 2.4 m high).
 * Arrows: none. א asks which force the scale shows and ג asks the acceleration, so no force or acceleration arrow is
 * drawn; the velocity is asked (ד, ה), so it is never drawn. Text never moves: the display stands still (its number
 * changes, as the scale's own reading), and every badge stands still.
 */
const k = 1, W = 1.6, D = 1.4, H = 2.4, SC = 0.06, FL = 0.04;
/** The scale's reading at time t (the question's graph), in kg. */
export const reading = (t: number) => (t < 3 ? 50 : t < 5 ? 47.5 : t < 9 ? 50 : t < 11 ? 52.5 : 50);
const show = (r: number) => (r === 47.5 ? "47.5" : r === 52.5 ? "52.5" : "50");

const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 15, ticks: [5, 10, 15] },
  y: { label: "(\\text{kg})", min: 0, max: 60, ticks: [10, 20, 30, 40, 50] },
  lines: [{ pts: [[0, 50], [3, 50], [3, 47.5], [5, 47.5], [5, 50], [9, 50], [9, 52.5], [11, 52.5], [11, 50], [13, 50]], tone: "body", name: "הוריית המאזניים" }],
  title: "הגרף בשאלה (הקטעים A עד E):",
};
const EMPTY: Graph3 = { x: { label: "t\\,(\\text{s})", max: 15, ticks: [5, 10, 15] }, y: { label: "|v|", min: 0, max: 1 }, lines: [], title: "מערכת צירים לשרטוט:" };
const given: Row3[] = [
  { heb: "תמי עומדת על מאזני רצפה במעלית. המעלית יוצאת ממנוחה ונעצרת בקומה אחרת." },
  { heb: "הגרף: מה הראו המאזניים בכל רגע. בקטעים A, C, E התאוצה אפס." },
];
const panel = (q: Row3[], more?: Partial<Panel3>): Panel3 => ({ given, asked: q, legend: [], graph: GRAPH, ...more });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 1.2, 0], dir: [0, 0, 1], span: [W + 0.3, H + 0.2] },
    persp: { target: [0, 1.2, 0], dir: [0.12, 0.08, 1], span: [W + 0.3, H + 0.2] },
  },
  // the cabin's walls hold Tami; the fit counts a person a full height below the feet too, which left half the picture empty
  unframed: ["tami"],
  // the scale's readings, from the question's graph (and its axes' numbers)
  allowNumbers: ["47.5", "52.5", "50", "5", "10", "15", "20", "30", "40"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [5, 3], rough: false },
    // the cabin stands on the lab floor: its own floor is a raised slab (never in the floor's plane)
    { kind: "box", id: "cabinFloor", at: [0, FL / 2, 0], size: [W, FL, D], tone: "soft", look: "steel" },
    { kind: "box", id: "back", at: [0, H / 2, -D / 2], size: [W, H, 0.04], tone: "soft", look: "steel" },
    { kind: "box", id: "left", at: [-W / 2, H / 2, 0], size: [0.04, H, D], tone: "soft", look: "steel" },
    { kind: "box", id: "right", at: [W / 2, H / 2, 0], size: [0.04, H, D], tone: "soft", look: "steel" },
    { kind: "box", id: "ceiling", at: [0, H, 0], size: [W, 0.04, D], tone: "soft", look: "steel" },
    { kind: "box", id: "rail", at: [0, 0.95, -D / 2 + 0.05], size: [W - 0.2, 0.03, 0.03], tone: "line", look: "steel" },
    // the buttons' panel on the right wall
    { kind: "box", id: "buttons", at: [W / 2 - 0.03, 1.25, -0.3], size: [0.02, 0.36, 0.14], tone: "line", look: "steel" },
    // the bathroom scale: a low white box with a display
    { kind: "box", id: "scale", at: [0, FL + SC / 2, 0.1], size: [0.34, SC, 0.32], tone: "soft", look: "paper" },
    { kind: "actor", id: "tami", at: [0, FL + SC, 0.1], facing: "z", height: 1.62, pose: "stand", character: "filmer" },
  ],
  frame: (_m, t, part) => {
    const items: Item[] = [
      { kind: "label", id: "display", at: [0.32, FL + SC, 0.32] as V3, label: tex(`${show(reading(t))}\\,\\text{kg}`, "data"), offsetPx: [36, 0] },
    ];
    const BADGE: V3 = [0, H - 0.22, 0];
    const Q: [string, boolean][] = [["איזה כוח מראים המאזניים?", true], ["מנוחה, מהירות קבועה או משתנה?", true], ["a_B,\\ a_D = ?", false], ["עלתה או ירדה?", true], ["|v|(t)", false]];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "המאזניים מודדים בכמה כוח דוחפים אותם. ולפי החוק השלישי, באותו גודל הם דוחפים בחזרה את תמי. מי מבין שלושת הכוחות זה?",
      panel: panel([{ heb: "איזה משלושת הכוחות על תמי מראים המאזניים?" }]),
    },
    {
      continuous: true,
      caption: "כשההוריה שווה למסה של תמי, הכוחות עליה מאוזנים. ומה אומר חוק ראשון על מי שהכוחות עליו מאוזנים? האם זה אומר שהיא בהכרח עומדת?",
      panel: panel([{ heb: "מה מצב המעלית בכל קטע, A עד E: מנוחה, מהירות קבועה או מהירות משתנה?" }]),
    },
    {
      continuous: true,
      caption: "ההבדל בין ההוריה לבין המסה של תמי הוא הכוח השקול עליה. כתבו את החוק השני בקטע B ובקטע D.",
      panel: panel([{ heb: "גודל התאוצה של המעלית בקטע B ובקטע D:", tex: "a_B,\\ a_D = ?" }]),
    },
    {
      continuous: true,
      caption: "המעלית יצאה ממנוחה. בקטע B המאזניים מראים פחות: לאן מכוונת התאוצה? אם יוצאים ממנוחה עם תאוצה כזו, לאן מתחילים לנוע?",
      panel: panel([{ heb: "האם המעלית עלתה, ירדה, או שאי אפשר לדעת?" }]),
    },
    {
      continuous: true,
      note: SKETCH_NOTE,
      caption: "בקטע A המעלית במנוחה, בקטע C המהירות קבועה, ובסוף היא נעצרת. איך נראה הגרף כשהתאוצה קבועה, וכשהיא אפס?",
      panel: panel([{ heb: "גרף של גודל המהירות של המעלית מ-0 עד 13 שניות" }], { drawOn: EMPTY }),
    },
  ],
};
