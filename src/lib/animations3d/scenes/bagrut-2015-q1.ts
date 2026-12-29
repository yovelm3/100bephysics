import { spec as base } from "../../animations/q/bagrut-2015-q1";
import type { Item, Legend3, Panel3, Row3, Scene3D } from "../types";
import { asked, compact, forestRoad, heb, measure, roadIds, sceneryIds, tex } from "./_kit";

/**
 * 2015 q1 in 3D: trucks A and B enter two parallel lanes of the 180 km stretch MN at the same moment; a GPS in each
 * records its place at equal time steps (every half hour; the clock stays hidden, as in the 2D). Every place is the
 * verified model's (`base.formula()`, in km and hours): B covers 30 km per step (constant speed), A's dots are at
 * 0, 45.5, 90, 133.6, 149.8 and 180 km, and A reaches N one step before B.
 * The recorded dots: with a level camera from the front the two lanes lie on one line, so the dots are shown as in the
 * question's figure, on a board right above the road (the same plane), one row per truck, each dot exactly above the place where it was
 * recorded (the same x), and it appears at the moment it is recorded.
 * Rule 2 (owner): on 180 km the trucks are drawn 14 km long, so they show on a phone; the point that moves is the
 * middle of each truck, exactly the model's x.
 * Pins (owner, 2026-12-15): M, P and N are map pins on the road's near edge, named in a fixed lane under the foot; on the
 * board a short solid tick stands over each of them. Every GPS record is a pin whose foot is on its row, exactly over
 * the place where it was recorded. The truck names are painted on the trucks' sides (`onBody: "only"`): with a level camera
 * the two lanes overlap on the screen, so a name beside a truck would sit on the other; the board's row names, in each
 * truck's color, are the legend.
 * Arrows: both speeds are asked (א: B's average, ה: the instantaneous speeds), so the velocity arrows have a fixed
 * length and the exact direction (none once a truck has stopped). A proportional arrow would show when the two speeds
 * are equal, which is ה's answer.
 * Text never moves while a part plays (owner, 2026-12-16): an arrow riding on a truck would drag its name along the
 * road, so each truck's velocity arrow stands in a fixed place on that truck's row of the board (`V_X`), named once
 * there, and disappears when the truck stops. Every other label (the rows' names, M P N, the badges) is fixed too.
 * Look (owner, 2026-12-17, approved for every scene on 2026-12-20): two trucks in strong paints that are never an
 * arrow's color, A racing yellow and B racing green (the board's rows and pins in the same colors are the legend), on a
 * country road with marker posts, pines and a hazy ridge, all behind the road.
 */
const k = 0.1;
export const TRUCK_LEN = 14;
export const Z_A = 4, Z_B = -4;
/** The heights of the two rows of dots on the board (km in the scene), A above B, as in the question's figure. */
export const ROW_A = 40, ROW_B = 30;
const D = 0.5;
/** The pins' heights (km in the scene): the place pins on the road, and the GPS pins on the board rows. */
export const PIN_ROAD = 7, PIN_GPS = 6, Z_PIN = 10;
/** Part ג: the lane of the road's displacement bracket, and the board's lane over A's pins. */
const Y_DX = 1.2, Z_DX = 13, TOP = ROW_A + PIN_GPS + 2;
/** The fixed place of each truck's velocity arrow on its row (km): just after M, half a pin over the row. */
export const V_X = 4, V_UP = 3, V_LEN = 1.3;
const P = (x: number, y: number, z = 0): [number, number, number] => [x * k, y * k, z * k];
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [90 * k, -30 * k], size: [400 * k, 240 * k], rough: true },
  ...forestRoad("road", -14 * k, 196 * k, -8 * k, 8 * k, 0.8 * k),
  // the board: the two rows, their names, and M, P, N under them
  { kind: "line", id: "rowA", pts: [P(0, ROW_A, 0), P(180, ROW_A, 0)], tone: "line" },
  { kind: "line", id: "rowB", pts: [P(0, ROW_B, 0), P(180, ROW_B, 0)], tone: "line" },
  { kind: "label", id: "rowAL", at: P(0, ROW_A, 0), label: heb("משאית A", "paint"), offsetPx: [-44, 0] },
  { kind: "label", id: "rowBL", at: P(0, ROW_B, 0), label: heb("משאית B", "paint2"), offsetPx: [-44, 0] },
  ...([[0, "M"], [90, "P"], [180, "N"]] as const).flatMap(([x, n]): Item[] => [
    { kind: "pin", id: `pin${n}`, at: P(x, 0, Z_PIN), h: PIN_ROAD * k, tone: "data", label: tex(n, "data") },
    { kind: "line", id: `tick${n}`, pts: [P(x, ROW_B - 2, 0), P(x, ROW_A + PIN_GPS + 0.5, 0)], tone: "line" },
  ]),
];

const given: Row3[] = [
  { heb: "אורך הקטע:", tex: "MN = 180\\,\\text{km}" },
  { tex: "P", then: "באמצע הקטע." },
  { heb: "מכשיר GPS רושם את המקום של כל משאית בהפרשי זמן שווים." },
];
/** Which parts ask about each truck's speed (orange there). */
const vTone = (part: number, truck: "A" | "B") => (truck === "A" ? part >= 1 : part === 0 || part === 1 || part === 4) ? "ask" as const : "vel" as const;
const legend = (part: number): Legend3[] => [
  { tone: vTone(part, "A"), tex: "\\vec v_A", heb: "הכיוון של המהירות של A (על השורה שלה)" },
  { tone: vTone(part, "B"), tex: "\\vec v_B", heb: "הכיוון של המהירות של B (על השורה שלה)" },
];
const panel = (part: number, a: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a, legend: legend(part) });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  // one picture for every part: the whole stretch from M to N and both trucks' whole trips
  fitWindow: (m) => [0, m.events.dot6],
  unframed: [...roadIds(SETTING, "road"), ...sceneryIds(SETTING)],
  views: {
    flat: { target: P(90, 14), dir: [0, 0, 1], span: [200 * k, 50 * k] },
    persp: { target: P(90, 14), dir: [0.12, 0.06, 1], span: [200 * k, 50 * k] },
  },
  allowNumbers: [],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), A = s.A, B = s.B;
    const items = compact([
      { kind: "vehicle", id: "truckA", at: P(A.x, 0, Z_A), len: TRUCK_LEN * k, look: "truck", tone: "paint", facing: 1, label: { tex: "A", tone: "text", onBody: "only" } },
      { kind: "vehicle", id: "truckB", at: P(B.x, 0, Z_B), len: TRUCK_LEN * k, look: "truck", tone: "paint2", facing: 1, label: { tex: "B", tone: "text", onBody: "only" } },
      // asked speeds: exact direction, fixed length; orange in the parts that ask them. In a fixed place on each
      // truck's row (never riding along the road), while that truck is moving
      A.vx > 1e-6 && asked("vA", P(V_X, ROW_A + V_UP, 0), [1, 0, 0], V_LEN, "\\vec v_A", vTone(part, "A")),
      B.vx > 1e-6 && asked("vB", P(V_X, ROW_B + V_UP, 0), [1, 0, 0], V_LEN, "\\vec v_B", vTone(part, "B")),
    ]);
    // the given length MN, on the board under the rows (under the ground it would be hidden); not in ג and ד, which are
    // about the halves MP and PN (part isolation; on a phone it would crowd their marks)
    if (part !== 2 && part !== 3) items.push({ kind: "dim", id: "len", from: P(0, ROW_B - 6, 0), to: P(180, ROW_B - 6, 0), text: "180\\,\\text{km}" });
    // the dots recorded so far, each above its place on the road
    for (let i = 0; i <= 6; i++) {
      const ti = i * D;
      if (ti > t + 1e-9) break;
      const q = m.state(ti);
      if (i <= 5) items.push({ kind: "pin", id: `dotA${i}`, at: P(q.A.x, ROW_A, 0), h: PIN_GPS * k, tone: part === 2 && i <= 2 ? "ask" : "paint" });
      items.push({ kind: "pin", id: `dotB${i}`, at: P(q.B.x, ROW_B, 0), h: PIN_GPS * k, tone: "paint2" });
    }
    const end = m.events.dot6, endA = m.events.dot5;
    if (part === 0 && t >= end - 1e-9) items.push(
      // B's whole trip, M to N, along its row; the badge at the end of the row, clear of the length under it
      { kind: "line", id: "askB", pts: [P(0, ROW_B - 2, 0), P(180, ROW_B - 2, 0)], tone: "ask", dashed: true },
      { kind: "label", id: "askBL", at: P(180, ROW_B - 2, 0), label: tex("\\bar v_B = ?", "ask"), offsetPx: [46, 0] },
    );
    if (part === 1 && t >= end - 1e-9) items.push({ kind: "label", id: "askAB", at: P(90, TOP, 0), label: tex("\\bar v_A \\;?\\; \\bar v_B", "ask"), offsetPx: [0, -22] });
    if (part === 2) {
      // ג: what to look at, never the formula: the stretch M to P on the road (the displacement), and A's two time steps
      // in it, from the first record to the one at P (the elapsed time), both appear once A has reached P
      if (t >= m.events.dot2 - 1e-9) items.push(
        { kind: "dim", id: "dxMP", from: P(0, Y_DX, Z_DX), to: P(90, Y_DX, Z_DX), text: "\\Delta x", tone: "ask" },
        { kind: "line", id: "dtMP", pts: [P(0, ROW_A, 0.2), P(m.state(m.events.dot2).A.x, ROW_A, 0.2)], tone: "ask", width: 3 },
        { kind: "label", id: "dtMPL", at: P(45, ROW_A, 0), label: tex("\\Delta t", "ask"), offsetPx: [0, 16] },
        ...measure("askMP", P(0, TOP, 0), P(90, TOP, 0), "\\bar v_A = ?", [0, -16]),
      );
    }
    if (part === 3 && t >= endA - 1e-9) items.push(...measure("askPN", P(90, TOP, 0), P(180, TOP, 0), "\\bar v_A = ?", [0, -16]));
    if (part === 4) items.push({ kind: "label", id: "askV", at: P(90, TOP, 0), label: tex("v_A = v_B\\;?", "ask"), offsetPx: [0, -22] });
    return items;
  },
  parts: [
    {
      caption: "משאית B יוצאת מ-M ומגיעה ל-N אחרי שלוש שעות. הנקודות שלה נרשמות במרחקים שווים זו מזו. כמה קילומטרים היא עוברת בשעה, בממוצע?",
      panel: panel(0, [{ heb: "המהירות הממוצעת של B בקטע", tex: "MN", then: ", בקמ\"ש ובמטר לשנייה:" }, { tex: "\\bar v_B = ?" }], [{ heb: "זמן הנסיעה של B מ-M ל-N:", tex: "3\\,\\text{h}" }]),
    },
    {
      caption: "שתי המשאיות יוצאות יחד מ-M. ספרו את הנקודות של כל אחת עד שהיא מגיעה ל-N: כל נקודה היא עוד פרק זמן שווה. מי סיימה את הדרך בפחות זמן?",
      panel: panel(1, [{ heb: "המהירות הממוצעת של A בקטע", tex: "MN", then: "לעומת זו של B: גדולה, קטנה או שווה?" }]),
    },
    {
      caption: "רק החצי הראשון של הקטע, מ-M עד P. כמה פרקי זמן לקח למשאית A להגיע ל-P? מזה אפשר לדעת כמה זמן נסעה.",
      panel: panel(2, [{ heb: "המהירות הממוצעת של A בקטע", tex: "MP", then: "(בקמ\"ש):" }, { tex: "\\bar v_A = ?" }]),
    },
    {
      caption: "עכשיו החצי השני, מ-P עד N. אותו מרחק כמו בחצי הראשון, אבל ספרו שוב כמה פרקי זמן זה לקח למשאית A.",
      panel: panel(3, [{ heb: "המהירות הממוצעת של A בקטע", tex: "PN", then: "(בקמ\"ש):" }, { tex: "\\bar v_A = ?" }]),
    },
    {
      caption: "B נוסעת כל הזמן באותה מהירות, ו-A פעם מהירה ממנה ופעם איטית ממנה. אם A עוברת ממהירה לאיטית, האם חייב להיות רגע שבו שתיהן נוסעות באותה מהירות?",
      panel: panel(4, [{ heb: "האם יש רגע שבו", tex: "v_A = v_B\\;?" }]),
    },
  ],
};
