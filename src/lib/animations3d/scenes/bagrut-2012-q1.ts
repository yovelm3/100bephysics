import { spec as base } from "../../animations/q/bagrut-2012-q1";
import type { Graph3, Item, Panel3, Row3, Scene3D, V3 } from "../types";
import { aboveGround, ask, compact, heb, moving, SKETCH_NOTE } from "./_kit";

/**
 * 2012 q1 in 3D (batch 10): on a bare planet two astronauts, Alice and Coral, let a ball fall beside a measuring board
 * and record its place every 0.08 s. The ball's middle is the verified model's point (`base.formula()`: the motion of the
 * trend line of the question's own measurements, y down from the top of the board). A mark stays on the board at each
 * recorded place, once the ball has passed it, so the growing gaps between the marks are seen.
 * Rule 2: the ball is drawn 24 cm across (the question gives no size).
 * Arrows: the speeds are asked (א, ב): the velocity points down from the ball and grows with it, in proportion to the
 * fastest moment only (`moving`, no scale and no number). ד asks what the slope means: no acceleration arrow anywhere.
 * Text never moves: the arrow has no label and every badge has a fixed place.
 */
const k = 1, TOP = 3, R = 0.12, T = [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48];
/** The ball's middle: the model's height above the ground. */
export const ballAt = (h: number): V3 => [0, h, 0];
const TABLE: Row3 = { table: { rows: [
  { head: "t\\,(\\text{s})", cells: ["0", "0.08", "0.16", "0.24", "0.32", "0.4", "0.48"] },
  { head: "y\\,(\\text{m})", cells: ["0.016", "0.150", "0.430", "0.810", "1.400", "2.000", "2.840"] },
  { head: "v\\,(\\text{m/s})", cells: ["", "", "", "", "", "", ""] },
] } };
const given: Row3[] = [{ heb: "נפילה חופשית על כוכב לכת. הציר", tex: "y", then: "חיובי כלפי מטה." }, { heb: "המהירות ברגע", tex: "t = 0", then: "לא בהכרח אפס." }, TABLE];
const panel = (q: Row3[], more: Partial<Panel3> = {}): Panel3 => ({ given, asked: q, legend: [{ tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף" }], ...more });
const AXES: Graph3 = { title: "מערכת הצירים שלכם", x: { label: "t\\,(\\text{s})", max: 0.5, ticks: [0.08, 0.24, 0.4] }, y: { label: "v\\,(\\text{m/s})", min: 0, max: 10, ticks: [] }, lines: [] };

export const scene: Scene3D = {
  id: base.id,
  world: "planet",
  fx: {},
  base,
  k,
  scale: {},
  axis: { dir: [0, -1, 0] },
  views: {
    flat: { target: [0, 1.5, 0], dir: [0, 0, 1], span: [3, 3.4] },
    persp: { target: [0, 1.5, 0], dir: [0.1, 0.06, 1], span: [3, 3.4] },
  },
  allowNumbers: ["0.016", "0.150", "0.430", "0.810", "1.400", "2.000", "2.840", "0.48"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, 0], size: [40, 30], rough: true },
    // the measuring board behind the ball, and the arm that held it
    { kind: "box", id: "board", at: [0, 1.6, -0.35], size: [0.5, 3.2, 0.05], tone: "soft", look: "paper" },
    { kind: "box", id: "arm", at: [0, TOP + 0.26, -0.18], size: [0.08, 0.05, 0.4], tone: "soft", look: "steel" },
    { kind: "actor", id: "alice", at: [-1.0, 0, -0.15], facing: 1, height: 1.75, pose: "stand", character: "astronaut" },
    { kind: "actor", id: "coral", at: [1.0, 0, -0.15], facing: -1, height: 1.7, pose: "stand", character: "astronaut" },
  ],
  frame: (m, t, part) => {
    const h = m.state(t).b.x, items: Item[] = [];
    for (const [i, ti] of T.entries()) if (t >= ti - 1e-9) {
      const y = m.state(ti).b.x, now = (part === 0 && i === 3) || (part === 1 && [1, 2, 4, 5].includes(i));
      items.push({ kind: "box", id: `mark${i}`, at: [0, y, -0.31], size: [0.46, 0.035, 0.02], tone: now ? "ask" : "data" });
    }
    const v = moving(scene, m, part, ["b"], "v", [0, h - R, 0.02], [0, -1 * Math.abs(m.state(t).b.vx), 0], 0.8);
    items.push(...compact([
      { kind: "sphere", id: "ball", at: ballAt(h), r: R, tone: "paint" },
      v && aboveGround(v, 0.02),
    ]));
    const BADGE: V3 = [-1.0, 2.75, 0];
    if (part === 0) items.push(ask("ask", BADGE, "v(0.24\\,\\text{s}) = ?", [0, 0]));
    if (part === 1) items.push(ask("ask", BADGE, "v = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "v(t)\\;?", [0, 0]));
    if (part === 3) items.push({ kind: "label", id: "ask", at: BADGE, label: heb("מה אומר השיפוע?", "ask"), offsetPx: [0, 0] });
    if (part === 4) items.push(ask("ask", BADGE, "\\dfrac{M}{M_E} = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "כל 0.08 שניות נרשם המקום של הגוף. מהירות ברגע מסוים קרובה מאוד למהירות הממוצעת בין הרישום שלפניו לרישום שאחריו.",
      panel: panel([{ heb: "המהירות בקירוב ברגע", tex: "t = 0.24\\,\\text{s}", then: ":" }]),
    },
    {
      caption: "אותו רעיון, ארבע פעמים. שימו לב איך הרווחים בין הסימונים גדלים: מה זה אומר על המהירות?",
      panel: panel([{ heb: "המהירות ברגעים", tex: "0.08,\\ 0.16,\\ 0.32,\\ 0.4\\,\\text{s}" }]),
    },
    {
      note: SKETCH_NOTE,
      caption: "עכשיו יש לכם חמש נקודות של מהירות וזמן. סמנו אותן, והעבירו קו ישר אחד שעובר קרוב לכולן, ולא קו שבור ביניהן.",
      panel: panel([{ heb: "דיאגרמת פיזור של המהירות לפי הזמן, עם קו מגמה." }], { drawOn: AXES }),
      afterGraph: { title: "המהירות לפי הזמן", x: { label: "t\\,(\\text{s})", max: 0.5, ticks: [0.08, 0.24, 0.4] }, y: { label: "v\\,(\\text{m/s})", min: 0, max: 10, ticks: [5] }, lines: [{ pts: [[0.08, 2.5875], [0.16, 4.125], [0.24, 6.0625], [0.32, 7.4375], [0.4, 9]], tone: "vel", dots: true }, { pts: [[0, 1.0025], [0.48, 10.68]].map(([x, y]) => [x, Math.min(y, 10)] as [number, number]), tone: "data" }] },
    },
    {
      caption: "קחו שתי נקודות על קו המגמה, רחוקות זו מזו. שינוי של מהירות חלקי שינוי של זמן: איזה גודל פיזיקלי זה?",
      panel: panel([{ heb: "השיפוע של קו המגמה, ומה הוא מייצג." }]),
    },
    {
      caption: "התאוצה של גוף נופל נקבעת לפי המסה של הכוכב והרדיוס שלו. כאן הרדיוס זהה לזה של כדור הארץ, אז מי גורם להבדל?",
      panel: panel([{ heb: "היחס בין מסת כוכב הלכת", tex: "M", then: "למסת כדור הארץ" }, { tex: "M_E", then: ", כשהרדיוסים שווים." }]),
    },
  ],
};
