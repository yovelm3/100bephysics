import { spec as base } from "../../animations/q/bagrut-2015-q4";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, tex, moving } from "./_kit";

/**
 * 2015 q4 in 3D (batch 6): a simple pendulum in a lab. A small ball hangs from a beam under the ceiling on a light string;
 * it is pulled aside to point 1, h above the lowest point 3, and let go. Every place is the verified model's
 * (`base.formula()`, the 2D spec's arc: L drawn 1 m and h 0.3 m): the ball's center is the model's point, the string
 * runs from the pivot to it. Points 1 to 5 are the question's: 1 and 5 at the ends of the swing, 3 at the bottom, 2 and
 * 4 halfway between, as in the 2D spec.
 * Rule 2 (documented enlargement): the ball is drawn 14 cm across ("a small ball", no size given); its center is the
 * model's point. The pivot is 1.9 m above the lab floor (the question gives no height for it: a picture choice; the
 * floor is in the picture because ד and ה are about the fall to the floor).
 * Arrows: the speed is asked (א2, and its ratio is the heart of ה), so the velocity has a fixed length in every part.
 * ב compares the tension with the weight: no force arrows (the arrows would answer it). ג asks the net force at point 3:
 * exact direction (to the pivot), fixed length, only at point 3. Text never moves: the arrows carry no labels (the
 * legend names them), the point names stand still, and every badge stands still.
 * ד and ה (the string breaks at point 3 and the ball falls to the floor) are outside the verified model: still pictures
 * at the moment the string breaks, with see-through copies at the two release points (1 and 2), and no path drawn
 * after the break (the path would be the answer).
 */
const k = 1, L = 1, H = 0.3, Y0 = 1.9, BALL = 0.07;
const a0 = Math.acos(1 - H / L);
const P = (x: number, y: number, z = 0): V3 => [x * k, (Y0 + y) * k, z * k];
/** The ball's center: the model's point. */
export const ballAt = (x: number, y: number): V3 => P(x, y);
const PTS = [-a0, -a0 / 2, 0, a0 / 2, a0].map((a) => [L * Math.sin(a), -L * Math.cos(a)] as [number, number]);
/** Point 2 of ד: h/2 above point 3 (the question's second release point). */
const a2 = Math.acos(1 - H / 2 / L), P2: [number, number] = [-L * Math.sin(a2), -L * Math.cos(a2)];
const BREAK = base.formula().events.p3;

const given: Row3[] = [
  { heb: "כדור קטן שמסתו", tex: "m", then: "קשור לתקרה בחוט." },
  { heb: "אורך החוט", tex: "L", then: ". מסת החוט זניחה." },
  { heb: "משחררים אותו ממנוחה בנקודה 1, הגבוהה ב-", tex: "h", then: "מנקודה 3 (נקודת שיווי המשקל)." },
  { heb: "אפשר להזניח את התנגדות האוויר." },
];
const givenD: Row3[] = [
  ...given,
  { heb: "בניסוי 2 משחררים מנקודה 2, הגבוהה ב-", tex: "h/2", then: "מנקודה 3." },
  { heb: "בשני הניסויים החוט ניתק בנקודה 3, והכדור נופל לרצפה." },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של הכדור (האורך לא מראה את הגודל)" }];
const LEG_F: Legend3[] = [...LEG, { tone: "ask", tex: "\\Sigma\\vec F", heb: "הכוח השקול בנקודה 3 (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend });

const PIVOT = P(0, 0);
const SETTING: Item[] = [
  { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [5, 3], rough: false },
  // the beam under the ceiling, and the clamp the string hangs from
  { kind: "box", id: "beam", at: P(0, 0.06), size: [0.9, 0.08, 0.12], tone: "soft", look: "steel" },
  { kind: "box", id: "clamp", at: P(0, 0.015), size: [0.05, 0.03, 0.05], tone: "soft", look: "steel" },
  // the path of the swing, dashed, and its five points
  { kind: "line", id: "arc", pts: Array.from({ length: 61 }, (_, i) => { const a = -a0 + (2 * a0 * i) / 60; return P(L * Math.sin(a), -L * Math.cos(a)); }), tone: "line", dashed: true },
  ...PTS.flatMap(([x, y], i): Item[] => [
    { kind: "sphere", id: `p${i + 1}`, at: P(x, y, -0.02), r: 0.012, tone: "data" },
    { kind: "label", id: `n${i + 1}`, at: P(x, y), label: tex(String(i + 1), "data"), offsetPx: [0, i === 2 ? 26 : -22] },
  ]),
  // h: from the level of point 3 up to point 1, beside the swing
  { kind: "dim", id: "h", from: P(PTS[4][0] + 0.2, -L), to: P(PTS[4][0] + 0.2, -L + H), text: "h" },
  { kind: "label", id: "L", at: P(0.06, -L / 2), label: tex("L", "data"), offsetPx: [12, 0] },
];

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  // the question's five points on the swing, 1 to 5 ("על המסלול מסומנות חמש נקודות (1-5)")
  allowNumbers: ["2", "4", "5"],
  views: {
    flat: { target: P(0, -0.7), dir: [0, 0, 1], span: [2.2, 2.2] },
    persp: { target: P(0, -0.7), dir: [0.12, 0.08, 1], span: [2.2, 2.2] },
  },
  setting: () => SETTING,
  frame: (m, t, part) => {
    const broken = part >= 4, b = m.state(broken ? BREAK : t).b, c = ballAt(b.x, b.y);
    const sp = Math.hypot(b.vx, b.vy), atP3 = t >= m.events.p3 - 1e-9;
    // the string: whole until it breaks; in ד and ה only the piece left on the pivot
    const end: V3 = broken ? P(b.x * 0.55, b.y * 0.55) : P(b.x * (1 - BALL / L), b.y * (1 - BALL / L));
    const items: Item[] = compact([
      { kind: "line", id: "string", pts: [PIVOT, end], tone: "text", width: 1.5 },
      { kind: "sphere", id: "ball", at: c, r: BALL, tone: "body", look: "ball" },
      !broken && sp > 1e-6 && (part === 1 ? asked("v", c, [b.vx, b.vy, 0], 0.3, undefined, "vel") : moving(scene, m, part, ["b"], "v", c, [b.vx, b.vy, 0], 0.3)),
      part === 3 && atP3 && asked("F", P(0, -L + 0.08), [0, 1, 0], 0.3),
    ]);
    // ד and ה: the two release points as see-through copies (experiment 1 from point 1, experiment 2 from point 2)
    if (broken) {
      items.push(
        { kind: "sphere", id: "ghost1", at: ballAt(...PTS[0]), r: BALL, tone: "body", opacity: 0.35 },
        { kind: "sphere", id: "ghost2", at: ballAt(...P2), r: BALL, tone: "body", opacity: 0.35 },
        { kind: "label", id: "e1", at: ballAt(...PTS[0]), label: heb("ניסוי 1", "data"), offsetPx: [-58, -14] },
        { kind: "label", id: "e2", at: ballAt(...P2), label: heb("ניסוי 2", "data"), offsetPx: [-58, 14] },
        // a floor mat under the swing, so the fixed picture holds the floor the ball falls to
        { kind: "box", id: "mat", at: [0, 0.005, 0], size: [1.4, 0.01, 0.5], tone: "soft", look: "wood" },
      );
    }
    const BADGE = P(0.62, -0.25);
    const Q: [string, boolean, boolean][] = [
      ["איפה התאוצה המשיקית הכי גדולה?", true, true],
      ["איפה המהירות הכי גדולה?", true, true],
      ["T\\ ?\\ mg", false, atP3],
      ["\\Sigma F = ?", false, atP3],
      ["t_1\\ ?\\ t_2", false, true],
      ["D_1 / D_2 = ?", false, true],
    ];
    const [q, hebrew, show] = Q[part];
    if (show) items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "התאוצה המשיקית באה מהחלק של הכובד שלאורך המסלול. איפה המסלול הכי תלול, ואיפה הוא שטוח לגמרי?",
      panel: panel(given, [{ heb: "באיזו נקודה, או באילו נקודות, גודל התאוצה המשיקית הכי גדול?" }]),
    },
    {
      continuous: true,
      caption: "בדרך למטה הכדור מוריד גובה ומקבל מהירות, ובדרך למעלה הוא מחזיר אותה. איפה הוא הכי נמוך?",
      panel: panel(given, [{ heb: "באיזו נקודה, או באילו נקודות, גודל המהירות הכי גדול?" }]),
    },
    {
      caption: "בנקודה 3 הכדור נע במעגל, ולכן יש עליו כוח שקול אל מרכז המעגל, למעלה. מי מהשניים צריך לנצח כדי שזה יקרה?",
      panel: panel(given, [{ heb: "בנקודה 3: המתיחות בחוט גדולה מכוח הכובד, קטנה ממנו או שווה לו?" }]),
    },
    {
      caption: "הכוח השקול בנקודה 3 הוא הכוח שמחזיק את הכדור במעגל. הוא תלוי במהירות שם ובאורך החוט. את המהירות מוצאים מהגובה h.",
      panel: panel(given, [{ heb: "גודל הכוח השקול על הכדור בנקודה 3, בעזרת", tex: "m, L, g, h", then: ":" }, { tex: "\\Sigma F = ?" }], LEG_F),
    },
    {
      still: BREAK,
      caption: "ברגע הניתוק הכדור בנקודה 3 ונע אופקית. בשני הניסויים הוא באותו גובה מעל הרצפה. מה קובע כמה זמן לוקחת הנפילה?",
      panel: panel(givenD, [{ heb: "האם הזמן", tex: "t_1" }, { heb: "גדול מהזמן", tex: "t_2", then: ", קטן ממנו או שווה לו?" }]),
    },
    {
      still: BREAK,
      caption: "המרחק האופקי הוא המהירות האופקית כפול זמן הנפילה. זמן הנפילה כבר ידוע לכם. מה היחס בין המהירויות בנקודה 3?",
      panel: panel(givenD, [{ heb: "היחס בין המרחקים האופקיים:", tex: "D_1 / D_2 = ?" }]),
    },
  ],
};
