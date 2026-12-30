import { spec as base } from "../../animations/q/bagrut-2020-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import type { Model } from "../../animations/engine";
import { impact, ask, asked, compact, SKETCH_NOTE } from "./_kit";

/**
 * 2020 q4 in 3D (batch 9), in a lab: a box slides without friction into a force sensor on a wall and comes back. The
 * verified model (`base.formula()`): b.x is the box's front face, 0 where the sensor's pad stands before the hit. During
 * the 90 ms of contact the question's force pushes the box, so its face goes in up to 2 cm and comes out; the pad on its
 * spring moves with the face exactly (it is never in front of its rest place). א, ד and ה play the 100 ms of the
 * question's graph in slow motion, from the graph's t = 0 (10 ms before the touch); ב and ג play the whole story.
 * Real sizes: a 12 cm box, a sensor of 9 cm.
 * Arrows: the speed after the hit is asked (ג) and ב asks about p and J, so the velocity has a fixed length before and
 * after. ה asks for a constant force: its arrow on the box (exact direction, fixed length) only while they touch.
 * No force or acceleration arrow in the other parts: ב and ד ask for them. Text never moves.
 */
const k = 1, S = 0.12, HOUSE = 0.055, WALL = 0.13, PAD = 0.01, Y = S / 2;
/** The box's middle and the pad's front face, for the model's face `x`. */
export const boxAt = (x: number): V3 => [x - S / 2, Y, 0];
export const padFace = (x: number, touched: boolean) => (touched ? Math.max(0, x) : 0);
const M0: Model = base.formula();
/** The question's graph time (ms) at the story's time. */
export const graphMs = (t: number) => Math.min(100, Math.max(0, (t - M0.events.touch) * 1000 + 10));

const F: Graph3 = {
  title: "תרשים 2: הכוח שהחיישן מודד לפי הזמן",
  x: { label: "t\\,(\\text{ms})", max: 105, ticks: [10, 20, 40, 100], at: graphMs },
  y: { label: "F\\,(\\text{N})", min: 0, max: 48, ticks: [40] },
  lines: [{ pts: [[0, 0], [10, 0], [20, 40], [40, 40], [100, 0]], tone: "data", mark: true }],
};
const STILL_F: Graph3 = { ...F, cursor: false };
const given: Row3[] = [
  { heb: "משטח בלי חיכוך. הכיוון ימינה חיובי.", tex: "m = 2\\,\\text{kg}" },
  { heb: "לפני ההתנגשות התיבה נעה ימינה:", tex: "v = 0.8\\,\\text{m/s}" },
  { heb: "אחרי ההתנגשות היא נעה שמאלה. הזמן בגרף במילישניות." },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "כיוון המהירות של התיבה (האורך לא מראה את הגודל)" } as Legend3,
  F: { tone: "ask", tex: "\\vec F", heb: "הכוח הקבוע על התיבה (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (q: Row3[], graph: Graph3, legend: Legend3[] = [LEG.v]): Panel3 => ({ given, asked: q, legend, graph });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [-0.15, 0.1, 0], dir: [0, 0, 1], span: [0.75, 0.4] },
    persp: { target: [-0.15, 0.1, 0], dir: [-0.12, 0.1, 1], span: [0.75, 0.4] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: -0.12, center: [-0.15, 0], size: [2.6, 1.6], rough: false },
    { kind: "track", id: "track", pts: [[-0.56, 0, 0], [WALL, 0, 0]], width: 0.2, smooth: true, floorY: -0.12 },
    { kind: "box", id: "wall", at: [WALL + 0.02, 0.05, 0], size: [0.04, 0.34, 0.3], tone: "soft", look: "steel" },
    { kind: "box", id: "sensor", at: [(HOUSE + WALL) / 2, Y, 0], size: [WALL - HOUSE, 0.08, 0.08], tone: "soft", look: "steel" },
    { kind: "label", id: "nSensor", at: [(HOUSE + WALL) / 2, 0.13, 0], label: { heb: "חיישן כוח", tone: "data" }, offsetPx: [0, -6] },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, touched = t >= m.events.touch - 1e-9, pad = padFace(b.x, touched);
    const contact = touched && t < m.events.leave - 1e-9;
    const items: Item[] = compact([
      { kind: "box", id: "box", at: boxAt(b.x), size: [S, S, S], tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      { kind: "box", id: "pad", at: [pad + PAD / 2, Y, 0], size: [PAD, 0.06, 0.06], tone: "soft", look: "steel" },
      { kind: "spring", id: "plunger", from: [pad + PAD, Y, 0], to: [HOUSE, Y, 0], coils: 5, radius: 0.014, wire: 0.003, tone: "line" },
      !contact && Math.abs(b.vx) > 1e-9 && asked("v", [b.x - S / 2, S + 0.03, 0], [b.vx, 0, 0], 0.11, undefined, "vel"),
      part === 4 && contact && asked("F", [b.x, S + 0.03, 0], [-1, 0, 0], 0.11),
    ]);
    const boom = impact(scene, m, part, "boom", [pad, Y, S / 2], t, m.events.touch, 0.07);
    if (boom) items.push(boom);
    const BADGE: V3 = [-0.16, 0.25, 0];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "מה מבטא השטח?", tone: "ask" }, offsetPx: [0, 0] });
    else items.push(ask("ask", BADGE, ["", "\\vec p\\;?\\;\\vec J", "v' = ?", "a(t)\\;?", "F = ?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "החיישן מודד כמה חזק התיבה לוחצת עליו בכל רגע. איזה גודל מקבלים כשמכפילים כוח בזמן? ולאן התיבה דוחפת את החיישן?",
      panel: panel([{ heb: "מה מבטא השטח שמתחת לגרף, מה גודלו, ומה כיוונו?" }], F),
    },
    {
      caption: "התיבה מגיעה ימינה וחוזרת שמאלה. כדי שזה יקרה המתקף צריך קודם לאפס את התנע, ואז לתת לה תנע הפוך. איזה חץ ארוך יותר?",
      panel: panel([{ heb: "וקטור התנע של התיבה לפני ההתנגשות, ווקטור המתקף שפעל עליה. שמרו על היחס בין האורכים." }], STILL_F),
    },
    {
      caption: "המתקף שווה לשינוי בתנע: התנע אחרי פחות התנע לפני. שימו לב לסימן של המתקף שהקיר הפעיל על התיבה, כשהכיוון ימינה חיובי.",
      panel: panel([{ heb: "גודל המהירות של התיבה אחרי ההתנגשות:", tex: "v' = ?" }], STILL_F),
    },
    {
      caption: "בכל רגע התאוצה נקבעת לפי הכוח שהחיישן מפעיל על התיבה. לאן הוא פועל, ומה זה אומר על הסימן של התאוצה?",
      note: SKETCH_NOTE,
      panel: {
        given, legend: [LEG.v], graph: F,
        asked: [{ heb: "גרף של התאוצה לפי הזמן, מ-", tex: "t = 0", then: "ועד 100 מילישניות." }],
        drawOn: { title: "מערכת הצירים שלכם", x: { label: "t\\,(\\text{ms})", max: 105, ticks: [10, 20, 40, 100] }, y: { label: "a\\,(\\text{m/s}^2)", min: -10, max: 10, ticks: [] }, lines: [] },
      },
      afterGraph: { title: "תאוצת התיבה לפי הזמן", x: { label: "t\\,(\\text{ms})", max: 105, ticks: [10, 20, 40, 100] }, y: { label: "a\\,(\\text{m/s}^2)", min: -24, max: 6, ticks: [-20] }, lines: [{ pts: [[0, 0], [10, 0], [20, -20], [40, -20], [100, 0]], tone: "acc" }] },
    },
    {
      caption: "אותו שינוי במהירות פירושו אותו מתקף. הפעם הכוח לא משתנה, אז השטח מתחת לגרף הוא מלבן. כמה זמן נמשך המגע עצמו? הסתכלו מתי הכוח שונה מאפס.",
      panel: panel([{ heb: "כוח קבוע שגורם לאותו שינוי במהירות באותה התנגשות:", tex: "F = ?" }], F, [LEG.v, LEG.F]),
    },
  ],
};
