import { spec as base } from "../../animations/q/bagrut-2019-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, compact, exact, measure, cornerPose } from "./_kit";

/**
 * 2019 q4 in 3D (batch 2), in a lab: a 2 kg box sent from A at 5 m/s up a smooth slope (drawn straight, 30°) to B,
 * 0.8 m high; on the level BD (4 m) a fan at D blows back with F = 2x N (x from B), so the box stops at C and comes back
 * to A. Every place is the verified model's (`base.formula()`): b.x is the distance along the track from A, the slope's
 * steady slowing to B, then x = 3·sin(t) on BD (it stops 3 m past B), then back down to A.
 * The box is drawn 0.45 m (a little larger than a lab box, rule 2, so it reads on a phone); its model point is the middle
 * of its bottom face, on the track. Arrows in proportion (newtons, m/s): the wind's force is data (the question's graph,
 * 2x N), drawn at its point of action (its tip on the face toward the fan). No part asks about the weight or the normal
 * force, and at this size their arrows would sink into the bench and the slope, so they are left out (less clutter). Text never moves: the arrows on the box carry no labels (named in the legend),
 * and the points A, B, D (and C once reached) are pins with their names in a fixed lane.
 */
const k = 1, th = Math.PI / 6, h = 0.8;
const Ls = h / Math.sin(th), Bx = Ls * Math.cos(th), Dx = Bx + 4;
export const S = 0.45;
const MODEL = base.formula();
const u = (x: number): V3 => (x < Ls ? [Math.cos(th), Math.sin(th), 0] : [1, 0, 0]);
/** The model's point on the track (the middle of the box's bottom face), at distance x from A. */
export const onTrack = (x: number): V3 => (x <= Ls ? [x * Math.cos(th), x * Math.sin(th), 0] : [Bx + (x - Ls), h, 0]);
/** The box, tipping over the edge at B. */
const pose = (x: number) => cornerPose([Bx, h, 0], x - Ls, S, th, 0);
export const boxCenter = (x: number): V3 => pose(x).center;
/** The wind's force (N) at distance x from A: none on the slope, 2·(x − B) on BD (the question's graph). */
export const wind = (x: number) => (x > Ls ? 2 * (x - Ls) : 0);

const given: Row3[] = [
  { heb: "מסת התיבה:", tex: "m = 2\\,\\text{kg}" },
  { heb: "הקטע האופקי:", tex: "BD = 4\\,\\text{m}", then: "בגובה" },
  { tex: "h = 0.8\\,\\text{m}" },
  { heb: "בלי חיכוך. הרוח פועלת רק מימין ל-B, והכוח שלה בגרף." },
];
const graph: Graph3 = {
  title: "הגרף שבשאלה: הכוח של הרוח לפי המרחק מ-B",
  // the cursor follows the box's distance from B (on the slope it stays at 0), from the verified model
  x: { label: "x (m)", max: 4.4, ticks: [4], at: (t) => Math.max(0, MODEL.state(t).b.x - Ls) },
  y: { label: "F (N)", min: 0, max: 9, ticks: [8] },
  lines: [{ pts: [[0, 0], [4, 8]], tone: "force" }],
};
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של התיבה (מעליה)" } as Legend3,
  F: { tone: "force", tex: "\\vec F(x)", heb: "הכוח של הרוח, על הצד שפונה למאוורר" } as Legend3,
};
const ALL = [LEG.v, LEG.F];
const panel = (a: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a, graph, legend: ALL });
const pin = (id: string, x: number, name: string): Item => ({ kind: "pin", id, at: add(onTrack(x), [0, 0, 0.55]), h: 0.3, tone: "data", label: { tex: name, tone: "data" } });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 6 N (at C) → 0.6 m, 5 m/s → 1 m: in proportion
  scale: { force: 0.1, vel: 0.2 },
  axis: { dir: [1, 0, 0] },
  // one picture for every part: the whole track from A to the fan
  fitWindow: (mm) => [0, mm.events.A],
  views: {
    flat: { target: [3, 0.8, 0], dir: [0, 0, 1], span: [7.6, 3.2] },
    persp: { target: [3, 0.8, 0], dir: [0.1, 0.06, 1], span: [7.6, 3.2] },
  },
  // the numbers printed on the question's graph (F reaches 8 N at D)
  allowNumbers: ["8"],
  growing: ["v"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [3, 0], size: [14, 8], rough: false },
    // the slope (a smooth track from A on the floor to B) and the level bench BD, 0.8 m high
    { kind: "track", id: "slope", pts: [[0, 0, 0], [Bx, h, 0]], width: 0.9, smooth: true, floorY: 0 },
    { kind: "box", id: "bench", at: [(Bx + Dx + 0.9) / 2, h / 2, 0], size: [Dx + 0.9 - Bx, h, 0.9], tone: "soft", look: "wood" },
    pin("pinA", 0, "A"), pin("pinB", Ls, "B"), pin("pinD", Ls + 4, "D"),
  ],
  frame: (mm, t, part) => {
    const b = mm.state(t).b, x = b.x, { center: c, n, tilt } = pose(x), uu = u(x), F = wind(x);
    const items: Item[] = compact([
      // the fan at D, its blades turning while it blows
      { kind: "fan", id: "fan", at: [Dx + 0.45, h + 0.62, 0], r: 0.48, facing: -1, spin: t * 9, standY: h },
      { kind: "box", id: "box", at: c, size: [S, S, S], rotZ: tilt, tone: "body", look: "crate" },
      // the box's own velocity, along the track, just above it, in proportion
      Math.abs(b.vx) > 1e-6 && exact(scene, "v", add(c, mul(n, S / 2 + 0.25)), mul(uu, b.vx), "vel", "vel"),
      // the wind pushes on the face toward the fan: the arrow's tip on that face, pointing away from the fan
      F > 1e-6 && exact(scene, "F", add(add(c, [S / 2, 0, 0]), [F * scene.scale.force!, 0, 0]), [-F, 0, 0], "force", "force"),
    ]);
    // the stop C: a pin where the box stopped, once it has (ב, ג; in ד and ה the box starts there or passes it)
    const atC = t >= mm.events.C - 1e-9;
    if (atC && part >= 1) items.push(pin("pinC", Ls + 3, "C"));
    const BADGE: V3 = [1.4, 2.5, 0];
    if (part === 0) items.push(ask("askV0", BADGE, "v_{0,\\,min} = ?", [0, 0]));
    if (part === 1) items.push(ask("askW", BADGE, "W_F\\;(B \\to C) = ?", [0, 0]));
    if (part === 2 && atC) items.push(...measure("bc", add(onTrack(Ls), [0, 0.05, 0.62]), add(onTrack(Ls + 3), [0, 0.05, 0.62]), "BC = ?", [0, 18]));
    if (part === 3) items.push(ask("askMotion", BADGE, "\\vec a\\;?\\;\\;\\; |\\vec v|\\;?", [0, 0]));
    if (part === 4) items.push(ask("askVA", BADGE, "v_A = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "'מהירות מזערית' היא תמיד מצב גבול: התיבה מגיעה ל-B בדיוק ונעצרת שם. עקבו אחרי האנרגיה: איזו אנרגיה יש לה ב-A, ולאיזו אנרגיה היא הופכת ב-B?",
      panel: { ...panel([{ heb: "המהירות המזערית ב-A כדי להגיע ל-B:", tex: "v_{0,\\,min} = ?" }]), legend: [ALL[0]] },
    },
    {
      continuous: true,
      caption: "הכוח של הרוח משתנה לאורך הדרך, אז אי אפשר פשוט לכפול כוח בדרך. אבל יש דרך שעובדת תמיד: משפט עבודה-אנרגיה. מה הייתה האנרגיה הקינטית ב-B, ומה היא ב-C?",
      panel: panel([{ heb: "העבודה של הרוח מ-B עד C:", tex: "W_F = ?" }], [{ heb: "בסעיף הזה:", tex: "V_0 = 5\\,\\text{m/s}" }]),
    },
    {
      continuous: true,
      caption: "עבודה של כוח משתנה מסתתרת בגרף כוח-מקום. עצרו שנייה: איזה חלק בגרף שווה לעבודה? את העבודה עצמה כבר מצאתם בסעיף הקודם.",
      panel: panel([{ heb: "המרחק בין C ל-B:", tex: "BC = ?" }], [{ heb: "בסעיף הזה:", tex: "V_0 = 5\\,\\text{m/s}" }]),
    },
    {
      continuous: true,
      caption: "שלוש שאלות, שלושה חצים לבדוק: האם יש כוח שקול? (אז יש תאוצה.) האם הוא משתנה בדרך? (אז התאוצה משתנה.) והאם הוא באותו כיוון של המהירות או נגדה?",
      panel: panel([{ heb: "התנועה מ-C עד B: מהירות קבועה או תאוצה? תאוצה קבועה? המהירות גדלה או קטנה?" }], [{ heb: "בסעיף הזה:", tex: "V_0 = 5\\,\\text{m/s}" }]),
    },
    {
      continuous: true,
      caption: "לפני כל חישוב, שאלו: האם יש בדרך כוח שמוציא אנרגיה מהמערכת לתמיד, כמו חיכוך? הרוח דוחפת לשני הכיוונים: מה היא לוקחת בדרך הלוך, ומה היא מחזירה בדרך חזור?",
      panel: panel([{ heb: "גודל המהירות כשהתיבה חוזרת ל-A:", tex: "v_A = ?" }], [{ heb: "בסעיף הזה:", tex: "V_0 = 5\\,\\text{m/s}" }]),
    },
  ],
};
