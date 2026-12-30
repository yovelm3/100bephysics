import { spec as base } from "../../animations/q/bagrut-2024-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { impact, ask, asked, compact, exact, heb } from "./_kit";

/**
 * 2024 q4 in 3D (batch 5): two boxes on a smooth lab track move toward each other, A from the left at 3 m/s and B from
 * the right at 1.5 m/s; a motion sensor at the end of the track measures their speeds. Every place is the verified
 * model's (`base.formula()`): the boxes touch at 5 ms, push each other for 5 ms (straight lines in the sensor's graphs:
 * constant forces, a third-law pair) and part at 10 ms, A at 1 m/s and B at 5.5 m/s to the right. The model's a.x and
 * b.x are the faces that meet; in the contact they overlap by up to a few millimetres (the model's boxes are not rigid),
 * so a short buffer spring on A's front takes that overlap: A's box stands BUMP behind a.x, the buffer runs from it to
 * the contact place, and it is squeezed exactly by the model's overlap.
 * Rule 2 (documented enlargement): the boxes are drawn 3.5 cm cubes, both the same size (the mass of B is asked in ב,
 * so the picture never hints the ratio), and the buffer 6 mm; the faces the model moves are its own.
 * Time: the whole story is 15 ms; it plays 400 times slower (the 2D spec's pace), and ג to ה 800 times slower around
 * the contact.
 * Arrows: the velocities are data (the sensor's graphs): in proportion, growing and shrinking with each box. The force
 * of B on A is asked (ג, ד): exact direction, fixed length, only while they touch. ה asks whether the two impulses are
 * equal: no force arrows there (two equal fixed arrows would hint at it). Text never moves.
 */
const k = 1, W = 0.035, BUMP = 0.006, Y = W / 2;
/** The boxes' middles: A behind its buffer (its face at a.x − BUMP), B ahead of its face b.x. */
export const boxA = (ax: number): V3 => [ax - BUMP - W / 2, Y, 0];
export const boxB = (bx: number): V3 => [bx + W / 2, Y, 0];

const AXES = { x: { label: "t\\,(\\text{ms})", max: 15, ticks: [5, 10, 15] }, y: { label: "v\\,(\\text{m/s})", min: -2, max: 6, ticks: [-1, 1, 3, 5] } };
const G1: Graph3 = { ...AXES, lines: [{ pts: [[0, 3], [5, 3], [10, 1], [15, 1]], tone: "data" }], title: "גרף 1" };
const G2: Graph3 = { ...AXES, lines: [{ pts: [[0, -1.5], [5, -1.5], [10, 5.5], [15, 5.5]], tone: "data" }], title: "גרף 2" };

const given: Row3[] = [
  { heb: "משטח אופקי בלי חיכוך. הכיוון ימינה חיובי.", tex: "m_A = 0.14\\,\\text{kg}" },
  { heb: "המסה של B לא נתונה. החיישן מודד את המהירויות (הזמן במילישניות)." },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v_A,\\ \\vec v_B", heb: "המהירויות של התיבות" }];
const LEG_F: Legend3[] = [...LEG, { tone: "ask", tex: "\\vec F_{BA}", heb: "הכוח של B על A, בזמן המגע (האורך לא מראה את הגודל)" }];
const panel = (q: Row3[], legend = LEG): Panel3 => ({ given, asked: q, legend, graphs: [G1, G2] });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 5.5 m/s → 0.05 m: the velocities in proportion
  scale: { vel: 0.009 },
  axis: { dir: [1, 0, 0] },
  growing: ["vA", "vB"],
  views: {
    flat: { target: [0.01, 0.03, 0], dir: [0, 0, 1], span: [0.16, 0.08] },
    persp: { target: [0.01, 0.03, 0], dir: [0.12, 0.1, 1], span: [0.16, 0.08] },
  },
  // the sensor's graphs print 5, 10, 15 ms and −1, 1, 3, 5 m/s on their axes
  allowNumbers: ["5", "10", "15", "1", "3"],
  setting: () => [
    { kind: "track", id: "track", pts: [[-0.08, 0, 0], [0.12, 0, 0]], width: 0.06, smooth: true, floorY: -0.04 },
    { kind: "ground", id: "floor", y: -0.04, center: [0.02, 0], size: [0.8, 0.5], rough: false },
    // the motion sensor at the right end of the track
    { kind: "box", id: "sensor", at: [0.127, 0.016, 0], size: [0.014, 0.032, 0.03], tone: "soft", look: "steel" },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), a = s.a, b = s.b, A = boxA(a.x), B = boxB(b.x);
    const touching = b.x - a.x < 1e-9;
    const tip = touching ? b.x : a.x;
    const items: Item[] = compact([
      { kind: "box", id: "A", at: A, size: [W, W, W], tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
      { kind: "box", id: "B", at: B, size: [W, W, W], tone: "b2", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
      { kind: "spring", id: "buffer", from: [a.x - BUMP, Y, 0], to: [tip, Y, 0], coils: 5, radius: 0.006, wire: 0.0012, tone: "line" },
      Math.abs(a.vx) > 1e-6 && exact(scene, "vA", [A[0], W + 0.008, 0], [a.vx, 0, 0], "vel", "vel"),
      Math.abs(b.vx) > 1e-6 && exact(scene, "vB", [B[0], W + 0.008, 0], [b.vx, 0, 0], "vel", "vel"),
      (part === 2 || part === 3) && touching && asked("F", [A[0], Y, W / 2 + 0.002], [-1, 0, 0], 0.03),
    ]);
    const boom = impact(scene, m, part, "boom", [tip, Y, W / 2], t, m.events.touch, 0.024);
    if (boom) items.push(boom);
    const BADGE: V3 = [0.01, 0.075, 0];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: heb("איזה גרף של B?", "ask"), offsetPx: [0, 0] });
    if (part === 1) items.push(ask("ask", BADGE, "m_B = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "\\vec J_{BA} = ?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "\\bar F_{BA} = ?", [0, 0]));
    if (part === 4) items.push(ask("ask", BADGE, "J_{AB} \\;?\\; J_{BA}", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "A מגיעה משמאל ונעה ימינה, B מגיעה מימין ונעה שמאלה. בכיוון החיובי ימינה, איזה סימן יש למהירות של B לפני ההתנגשות?",
      panel: panel([{ heb: "איזה מהגרפים, 1 או 2, מציג את המהירות של B?" }]),
    },
    {
      caption: "על המערכת של שתי התיבות אין כוח חיצוני אופקי. מה נשמר מרגע לפני המגע ועד רגע אחריו? המהירויות כולן בגרפים.",
      panel: panel([{ heb: "המסה של B:", tex: "m_B = ?" }]),
    },
    {
      caption: "המתקף על A שווה לשינוי בתנע שלה. מה הייתה המהירות של A לפני המגע ומה אחריו? שימו לב לסימן.",
      panel: panel([{ heb: "המתקף (גודל וכיוון) של B על A:", tex: "\\vec J_{BA} = ?" }], LEG_F),
    },
    {
      caption: "המגע נמשך רק מהרגע שהקו של A מתחיל לרדת ועד שהוא נעשה ישר שוב. כמה אלפיות שנייה זה? הכוח הממוצע הוא המתקף חלקי הזמן הזה.",
      panel: panel([{ heb: "הכוח הממוצע (גודל וכיוון) של B על A:", tex: "\\bar F_{BA} = ?" }], LEG_F),
    },
    {
      caption: "בזמן המגע A דוחפת את B ו-B דוחפת את A, באותו פרק זמן בדיוק. מה אומר החוק השלישי של ניוטון על שני הכוחות?",
      panel: panel([{ heb: "מי צודק: תלמיד א' (על הגדולה פעל מתקף גדול יותר) או תלמיד ב' (מתקף באותו גודל)?" }]),
    },
  ],
};
