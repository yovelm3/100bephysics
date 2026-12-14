import { spec as base } from "../../animations/q/bagrut-2015-q1";
import type { Item, Panel3, Row3, Scene3D } from "../types";
import { asked, compact, heb, measure, road, roadIds, tex } from "./_kit";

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
 * Arrows: both speeds are asked (א: B's average, ה: the instantaneous speeds), so the velocity arrows have a fixed
 * length and the exact direction (none once a truck has stopped).
 */
const k = 0.1;
export const TRUCK_LEN = 14;
export const Z_A = 4, Z_B = -4;
/** The heights of the two rows of dots on the board (km in the scene), A above B, as in the question's figure. */
export const ROW_A = 30, ROW_B = 22;
const D = 0.5;
const P = (x: number, y: number, z = 0): [number, number, number] => [x * k, y * k, z * k];
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [90 * k, 0], size: [320 * k, 120 * k], rough: true },
  ...road("road", -14 * k, 196 * k, -8 * k, 8 * k),
  // the board: the two rows, their names, and M, P, N under them
  { kind: "line", id: "rowA", pts: [P(0, ROW_A, 0), P(180, ROW_A, 0)], tone: "line" },
  { kind: "line", id: "rowB", pts: [P(0, ROW_B, 0), P(180, ROW_B, 0)], tone: "line" },
  { kind: "label", id: "rowAL", at: P(0, ROW_A, 0), label: heb("משאית A", "text"), offsetPx: [-44, 0] },
  { kind: "label", id: "rowBL", at: P(0, ROW_B, 0), label: heb("משאית B", "text"), offsetPx: [-44, 0] },
  ...([[0, "M"], [90, "P"], [180, "N"]] as const).flatMap(([x, n]): Item[] => [
    { kind: "line", id: `mark${n}`, pts: [P(x, 0, 0), P(x, ROW_A + 3, 0)], tone: "data", dashed: true },
    { kind: "label", id: `mark${n}L`, at: P(x, 0, 0), label: tex(n, "data"), offsetPx: [0, 14] },
  ]),
  { kind: "dim", id: "len", from: P(0, -7, 0), to: P(180, -7, 0), text: "180\\,\\text{km}" },
];

const given: Row3[] = [
  { heb: "אורך הקטע", tex: "MN", then: ":" },
  { tex: "180\\,\\text{km}" },
  { tex: "P", then: "באמצע הקטע." },
  { heb: "מכשיר GPS רושם את המקום של כל משאית בהפרשי זמן שווים." },
];
const panel = (a: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  // one picture for every part: the whole stretch from M to N and both trucks' whole trips
  fitWindow: (m) => [0, m.events.dot6],
  unframed: roadIds(SETTING, "road"),
  views: {
    flat: { target: P(90, 14), dir: [0, 0, 1], span: [200 * k, 50 * k] },
    persp: { target: P(90, 14), dir: [0.12, 0.06, 1], span: [200 * k, 50 * k] },
  },
  allowNumbers: [],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), A = s.A, B = s.B, top = 0.34 * TRUCK_LEN;
    const items = compact([
      { kind: "vehicle", id: "truckA", at: P(A.x, 0, Z_A), len: TRUCK_LEN * k, look: "truck", tone: "b2", facing: 1, label: tex("A", "text") },
      { kind: "vehicle", id: "truckB", at: P(B.x, 0, Z_B), len: TRUCK_LEN * k, look: "truck", tone: "body", facing: 1, label: tex("B", "text") },
      // asked speeds: exact direction, fixed length; orange in the parts that ask them
      A.vx > 1e-6 && asked("vA", P(A.x - 6, top + 2, Z_A), [1, 0, 0], 1.3, "\\vec v_A", part >= 1 ? "ask" : "vel"),
      B.vx > 1e-6 && asked("vB", P(B.x - 6, top + 8, Z_B), [1, 0, 0], 1.3, "\\vec v_B", part === 0 || part === 1 || part === 4 ? "ask" : "vel"),
    ]);
    // the dots recorded so far, each above its place on the road
    for (let i = 0; i <= 6; i++) {
      const ti = i * D;
      if (ti > t + 1e-9) break;
      const q = m.state(ti);
      if (i <= 5) items.push({ kind: "sphere", id: `dotA${i}`, at: P(q.A.x, ROW_A, 0), r: 1.3 * k, tone: "b2" });
      items.push({ kind: "sphere", id: `dotB${i}`, at: P(q.B.x, ROW_B, 0), r: 1.3 * k, tone: "body" });
    }
    const end = m.events.dot6, endA = m.events.dot5;
    if (part === 0 && t >= end - 1e-9) items.push(...measure("askB", P(0, ROW_B - 3.5, 0), P(180, ROW_B - 3.5, 0), "\\bar v_B = ?", [0, 14]));
    if (part === 1 && t >= end - 1e-9) items.push({ kind: "label", id: "askAB", at: P(90, ROW_A + 3, 0), label: tex("\\bar v_A \\;?\\; \\bar v_B", "ask"), offsetPx: [0, -22] });
    if (part === 2 && t >= m.events.dot2 - 1e-9) items.push(...measure("askMP", P(0, ROW_A + 3.5, 0), P(90, ROW_A + 3.5, 0), "\\bar v_A = ?", [0, -16]));
    if (part === 3 && t >= endA - 1e-9) items.push(...measure("askPN", P(90, ROW_A + 3.5, 0), P(180, ROW_A + 3.5, 0), "\\bar v_A = ?", [0, -16]));
    if (part === 4) items.push({ kind: "label", id: "askV", at: P(90, ROW_A + 3, 0), label: tex("v_A = v_B\\;?", "ask"), offsetPx: [0, -22] });
    return items;
  },
  parts: [
    {
      caption: "משאית B יוצאת מ-M ומגיעה ל-N אחרי שלוש שעות. הנקודות שלה נרשמות במרחקים שווים זו מזו. כמה קילומטרים היא עוברת בשעה, בממוצע?",
      panel: panel([{ heb: "המהירות הממוצעת של B בקטע", tex: "MN", then: ", בקמ\"ש ובמטר לשנייה:" }, { tex: "\\bar v_B = ?" }], [{ heb: "זמן הנסיעה של B מ-M ל-N:", tex: "3\\,\\text{h}" }]),
    },
    {
      caption: "שתי המשאיות יוצאות יחד מ-M. ספרו את הנקודות של כל אחת עד שהיא מגיעה ל-N: כל נקודה היא עוד פרק זמן שווה. מי סיימה את הדרך בפחות זמן?",
      panel: panel([{ heb: "המהירות הממוצעת של A בקטע", tex: "MN", then: "לעומת זו של B: גדולה, קטנה או שווה?" }]),
    },
    {
      caption: "רק החצי הראשון של הקטע, מ-M עד P. כמה פרקי זמן לקח למשאית A להגיע ל-P? מזה אפשר לדעת כמה זמן נסעה.",
      panel: panel([{ heb: "המהירות הממוצעת של A בקטע", tex: "MP", then: "(בקמ\"ש):" }, { tex: "\\bar v_A = ?" }]),
    },
    {
      caption: "עכשיו החצי השני, מ-P עד N. אותו מרחק כמו בחצי הראשון, אבל ספרו שוב כמה פרקי זמן זה לקח למשאית A.",
      panel: panel([{ heb: "המהירות הממוצעת של A בקטע", tex: "PN", then: "(בקמ\"ש):" }, { tex: "\\bar v_A = ?" }]),
    },
    {
      caption: "B נוסעת כל הזמן באותה מהירות, ו-A פעם מהירה ממנה ופעם איטית ממנה. אם A עוברת ממהירה לאיטית, האם חייב להיות רגע שבו שתיהן נוסעות באותה מהירות?",
      panel: panel([{ heb: "האם יש רגע שבו", tex: "v_A = v_B\\;?" }]),
    },
  ],
};
