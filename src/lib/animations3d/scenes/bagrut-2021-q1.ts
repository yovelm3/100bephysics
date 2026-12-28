import { spec as base } from "../../animations/q/bagrut-2021-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { vehicleBox } from "../types";
import { ROAD_LIFT, SKETCH_NOTE, ask, compact, exact, forestRoad, measure, roadIds, sceneryIds } from "./_kit";

/**
 * 2021 q1 in 3D (batch 8): two cars on a straight country road, driving toward each other. The verified story
 * (`base.formula()`): car א passes A (x = 0) at 30 m/s and slows at 2 m/s² to a stop; car ב starts from rest at B
 * (x = 450 m), speeds up at 3 m/s² for 10 s toward א and then brakes, stopping at the same place and moment as א.
 * Every place is the model's: the middle of each car's base is the model's x. The cars drive on two lanes (א near, ב far),
 * so at the meeting they stand side by side.
 * Rule 2 (documented enlargement): the road is 450 m long, so the cars are drawn 36 m long (about eight times life size),
 * so they read on a phone; the point that moves is still exactly the model's.
 * Arrows: א's speed is given (30 m/s), ב's speed is not asked: both velocities in proportion, growing and shrinking with the
 * motion (`growing`). The accelerations are what א asks, so no acceleration arrow anywhere. Text never moves: the arrows
 * carry no label (the legend names them), the names are painted on the cars, badges, pins and measures stand still.
 */
const k = 0.02, CAR = 36, ZA = 7, ZB = -7, XB = 450;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
const ROAD = forestRoad("road", -40 * k, 500 * k, -17 * k, 17 * k, 2.4 * k);
const LIFT = 34 * k * ROAD_LIFT;
/** The middle of each car's base: the model's x, on its lane. */
export const carAt = (x: number, z: number): V3 => [x * k, LIFT, z * k];
export { ZA, ZB };

const given: Row3[] = [
  { heb: "שתי מכוניות על כביש ישר ואופקי, נוסעות זו לקראת זו." },
  { heb: "ברגע", tex: "t = 0", then: "מכונית א חולפת ב-A במהירות" },
  { tex: "30\\,\\text{m/s}", then: "ומאטה בקצב קבוע." },
  { heb: "באותו רגע מכונית ב יוצאת ממנוחה מ-B ומאיצה בקצב קבוע." },
  { heb: "ציר x: ימינה, והראשית ב-A." },
];
const givenB: Row3[] = [...given, { heb: "מכונית א מאטה ב-", tex: "2\\,\\text{m/s}", then: "בכל שנייה." }];
const givenD: Row3[] = [
  ...givenB,
  { heb: "מכונית ב מאיצה ב-", tex: "3\\,\\text{m/s}", then: "בכל שנייה" },
  { heb: "במשך", tex: "10", then: "השניות הראשונות, ואחר כך בולמת בקצב קבוע" },
  { heb: "ונעצרת באותו זמן ובאותו מקום שבו נעצרה מכונית א." },
];
const EMPTY: Graph3 = { x: { label: "t\\,(\\text{s})", max: 1 }, y: { label: "v\\,(\\text{m/s})", min: -1, max: 1 }, lines: [], title: "מערכת צירים לשרטוט: שני הגרפים באותה מערכת" };
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של כל מכונית (מעליה)" }];
const panel = (gv: Row3[], q: Row3[], extra: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend: LEG, ...extra });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 30 m/s → 1.2 units (60 m): in proportion
  scale: { vel: 0.04 },
  axis: { dir: [1, 0, 0] },
  growing: ["vA", "vB"],
  unframed: [...roadIds(ROAD, "road"), ...sceneryIds(ROAD)],
  views: {
    flat: { target: P(225, 22), dir: [0, 0, 1], span: [500 * k, 70 * k] },
    persp: { target: P(225, 22), dir: [0.1, 0.1, 1], span: [500 * k, 70 * k] },
  },
  allowNumbers: ["0", "30", "2", "3", "10"],
  setting: () => [
    { kind: "ground", id: "ground", y: -0.04, center: [230 * k, -60 * k], size: [1400 * k, 700 * k], rough: true },
    ...ROAD,
    { kind: "pin", id: "pinA", at: P(0, 0, 19), h: 10 * k, tone: "data", label: { tex: "A", tone: "data" } },
    { kind: "pin", id: "pinB", at: P(XB, 0, 19), h: 10 * k, tone: "data", label: { tex: "B", tone: "data" } },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), top = vehicleBox("sportscar", CAR)[1], stop = m.events.stop;
    const items: Item[] = compact([
      { kind: "vehicle", id: "carA", at: carAt(s.A.x, ZA), len: CAR * k, look: "sportscar", tone: "paint", facing: 1, label: { heb: "א", tone: "text", onBody: "only" } },
      { kind: "vehicle", id: "carB", at: carAt(s.B.x, ZB), len: CAR * k, look: "sportscar", tone: "paint2", facing: -1, label: { heb: "ב", tone: "text", onBody: "only" } },
      Math.abs(s.A.vx) > 1e-6 && exact(scene, "vA", P(s.A.x, top + 4, ZA), [s.A.vx, 0, 0], "vel", "vel"),
      Math.abs(s.B.vx) > 1e-6 && exact(scene, "vB", P(s.B.x, top + 4, ZB), [s.B.vx, 0, 0], "vel", "vel"),
    ]);
    const BADGE = P(225, 52), done = t >= stop - 1e-9, xs = m.state(stop).A.x;
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "התאוצה של כל מכונית: חיובית או שלילית?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1) items.push(ask("ask", BADGE, "t = ?", [0, 0]));
    if (part === 2) { items.push(ask("ask", BADGE, "\\Delta x = ?", [0, 0])); if (done) items.push(...measure("dx", P(0, 1, 15), P(xs, 1, 15), "\\Delta x = ?", [0, 16])); }
    if (part === 3) items.push(ask("ask", BADGE, "a_B = ?", [0, 0]));
    if (part === 4) items.push(...measure("ab", P(0, 1, 15), P(XB, 1, 15), "AB = ?", [0, 16]));
    if (part === 5) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "גרף המהירות של כל מכונית?", tone: "ask" }, offsetPx: [0, 0] });
    // the meeting: both cars at the same place at the same moment (ד, ה)
    if ((part === 3 || part === 4) && done) items.push({ kind: "label", id: "meet", at: P(xs, 30), label: { heb: "באותו מקום ובאותו זמן", tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      caption: "שימו לב לכיוון החיובי שסומן. מכונית שמאטה: האם השינוי במהירות שלה הוא בכיוון התנועה או נגדו? ומכונית שמאיצה שמאלה?",
      panel: panel(given, [{ heb: "איזה היגד נכון: הסימן של התאוצה של כל מכונית, לפי ציר x." }]),
    },
    {
      caption: "בכל שנייה מכונית א מאבדת אותה כמות מהירות. כמה שניות לוקח לאבד את כל המהירות?",
      panel: panel(givenB, [{ heb: "הזמן מרגע", tex: "t = 0", then: "ועד שמכונית א נעצרת:" }, { tex: "t = ?" }]),
    },
    {
      caption: "המהירות יורדת בקצב קבוע, ולכן המהירות הממוצעת באמצע הדרך בין ההתחלה לאפס. או: השטח מתחת לגרף מהירות-זמן.",
      panel: panel(givenB, [{ heb: "המרחק בין נקודת העצירה של מכונית א לבין A:", tex: "\\Delta x = ?" }]),
    },
    {
      caption: "קודם מצאו כמה מהר מכונית ב נוסעת אחרי 10 שניות. כמה זמן נשאר לה לבלום, אם היא נעצרת יחד עם מכונית א?",
      note: "ברגע העצירה שתי המכוניות באותו מקום. השוו בין המקום שבו נעצרת מכונית א לבין המקום שבו נעצרת מכונית ב.",
      panel: panel(givenD, [{ heb: "גודל התאוצה של מכונית ב בזמן הבלימה:", tex: "a_B = ?" }]),
    },
    {
      caption: "AB הוא הדרך של מכונית א ועוד הדרך של מכונית ב עד נקודת המפגש. כל אחת עברה את החלק שלה.",
      note: "ברגע העצירה שתי המכוניות באותו מקום. השוו בין המקום שבו נעצרת מכונית א לבין המקום שבו נעצרת מכונית ב.",
      panel: panel(givenD, [{ heb: "המרחק בין שתי המכוניות ברגע", tex: "t = 0", then: ":" }, { tex: "AB = ?" }]),
    },
    {
      continuous: true,
      caption: "לפי ציר x, מכונית שנוסעת שמאלה מקבלת מהירות שלילית. שני הגרפים מסתיימים באותו רגע. באיזה צד של ציר הזמן כל אחד?",
      note: SKETCH_NOTE,
      panel: panel(givenD, [{ heb: "גרף המהירות של כל מכונית כפונקציה של הזמן, מ-", tex: "t = 0", then: "ועד העצירה." }], { drawOn: EMPTY }),
    },
  ],
};
