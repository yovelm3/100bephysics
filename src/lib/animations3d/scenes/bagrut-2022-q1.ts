import { spec as base } from "../../animations/q/bagrut-2022-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { vehicleBox } from "../types";
import { ROAD_LIFT, ask, compact, exact, forestRoad, measure, roadIds, sceneryIds } from "./_kit";

/**
 * 2022 q1 in 3D (batch 7): a car on a straight country road. Two verified stories (`base.formula()`, as in 2D): "a" from
 * rest along the question's v–t graph for 13 s (א, ב, ג), "b" at 14 m/s: the driver sees a ball, reacts for 0.75 s and
 * brakes at 3.5 m/s² until he stops (ד, ה, ו). Every place is the model's: the car's middle is the model's x.
 * Rule 2 (documented enlargement): the road of the first story is 131 m long, so the car is drawn 14 m long (about three times
 * life size), so it reads on a phone. The ball that rolls across the road is not part of the motion (the question gives
 * no place for it): it lies on the road ahead, beyond where the car stops, as in the 2D drawing (55 m).
 * Arrows: the speeds are the graph's data or given (14 m/s), so the velocity is in proportion and grows and shrinks with
 * the motion (`growing`). Text never moves: the arrow carries no label (the legend names it), every badge, pin and
 * measure stands still.
 */
const k = 0.1, CAR = 14, ZC = -4;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
const ROAD = forestRoad("road", -15 * k, 150 * k, -12 * k, 12 * k, 1 * k);
const LIFT = 24 * k * ROAD_LIFT;
/** The middle of the car's base: the model's x, on its lane. */
export const carAt = (x: number): V3 => [x * k, LIFT, ZC * k];
const BALL_X = 55;

const PTS: [number, number][] = [[0, 0], [6, 12], [7, 13], [8, 13.5], [9, 13.8], [10, 14], [13, 14]];
const GRAPH: Graph3 = {
  title: "הגרף שבשאלה: גודל המהירות של המכונית",
  x: { label: "t\\,(\\text{s})", max: 13.5, ticks: [6, 7, 8, 9, 10, 13] },
  y: { label: "v\\,(\\text{m/s})", min: 0, max: 15, ticks: [12, 13, 14] },
  lines: [{ pts: PTS, tone: "paint" }],
};
const given: Row3[] = [
  { heb: "המכונית יוצאת ממנוחה ונוסעת לאורך כביש ישר, לפי הגרף." },
];
const givenB: Row3[] = [...given, { heb: "היצרנים: מ-0 עד", tex: "100\\,\\text{km/h}", then: "ב-" }, { tex: "2.6\\,\\text{s}", then: "בתאוצה קבועה." }];
const givenD: Row3[] = [
  { heb: "המכונית נוסעת במהירות", tex: "14\\,\\text{m/s}", then: ". הנהג מבחין בכדור על הכביש." },
  { heb: "זמן התגובה עד הלחיצה על הבלם:", tex: "0.75\\,\\text{s}" },
  { heb: "גודל תאוצת הבלימה:", tex: "3.5\\,\\text{m/s}^2" },
];
const givenF: Row3[] = [...givenD, { heb: "הכרזה: \"10 קמ\"ש פחות – פי שניים סיכוי לחיות\"." }, { heb: "מרחק הבלימה: מהלחיצה על הבלמים ועד העצירה." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של המכונית (מעליה)" }];
const panel = (gv: Row3[], q: Row3[], graph = true): Panel3 => ({ given: gv, asked: q, legend: LEG, ...(graph ? { graph: GRAPH } : {}) });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 14 m/s → 1.4 units (14 m)
  scale: { vel: 0.1 },
  axis: { dir: [1, 0, 0] },
  growing: ["v"],
  unframed: [...roadIds(ROAD, "road"), ...sceneryIds(ROAD)],
  views: {
    flat: { target: P(65, 8), dir: [0, 0, 1], span: [150 * k, 30 * k] },
    persp: { target: P(65, 8), dir: [0.12, 0.08, 1], span: [150 * k, 30 * k] },
  },
  allowNumbers: ["6", "7", "8", "9", "10", "12", "13", "14", "100", "0"],
  setting: () => [{ kind: "ground", id: "ground", y: -0.04, center: [70 * k, -30 * k], size: [500 * k, 300 * k], rough: true }, ...ROAD],
  frame: (m, t, part) => {
    const b = part >= 3, c = m.state(t)[b ? "b.c" : "a.c"], top = vehicleBox("sportscar", CAR)[1];
    const items: Item[] = compact([
      { kind: "vehicle", id: "car", at: carAt(c.x), len: CAR * k, look: "sportscar", tone: "paint", facing: 1 },
      c.vx > 1e-6 && exact(scene, "v", P(c.x, top + 2, ZC), [c.vx, 0, 0], "vel", "vel"),
      b && { kind: "sphere", id: "ball", at: P(BALL_X, 0.6, 3), r: 0.6 * k, tone: "b2", look: "football" },
      b && { kind: "pin", id: "seen", at: P(0, 0, 9), h: 4 * k, tone: "data", label: { heb: "הנהג מבחין בכדור", tone: "data" } },
    ]);
    const BADGE = P(40, 18);
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "סוג התנועה בכל שלב?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "פי כמה גדולה התאוצה של היצרנים?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 2) items.push(ask("ask", BADGE, "\\bar v = ?", [0, 0]));
    if (part === 3) {
      if (t >= m.events["b.brake"] - 1e-9) items.push({ kind: "pin", id: "brake", at: P(14 * 0.75, 0, 9), h: 4 * k, tone: "ask", label: { heb: "לחיצה על הבלם", tone: "ask" } });
      items.push(ask("ask", BADGE, "t = ?", [0, 0]));
    }
    if (part === 4 && t >= m.events["b.stop"] - 1e-9) items.push(...measure("dx", P(0, 0.3, 8), P(m.state(m.events["b.stop"])["b.c"].x, 0.3, 8), "\\Delta x = ?", [0, 16]));
    if (part === 4) items.push(ask("ask", BADGE, "\\Delta x = ?", [0, 0]));
    if (part === 5) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "10 קמ\"ש פחות: מרחק בלימה קטן פי שניים?", tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      caption: "בגרף מהירות-זמן, השיפוע הוא התאוצה. בכל שלב בדקו: האם הקו ישר ועולה, עקום, או אופקי?",
      panel: panel(given, [{ heb: "סוג התנועה בכל אחד משלושת השלבים: עד 6 שניות, מ-6 עד 10, ומ-10 עד 13." }]),
    },
    {
      caption: "התאוצה המקסימלית של הנהג היא השיפוע הכי תלול בגרף. לפני שמשווים ליצרנים, הפכו קמ\"ש למטר לשנייה.",
      panel: panel(givenB, [{ heb: "פי כמה התאוצה של היצרנים גדולה מהתאוצה המקסימלית של הנהג?" }]),
    },
    {
      caption: "עצרו שנייה לפני שאתם מחשבים: איזה חלק בגרף מהירות-זמן שווה לדרך שהמכונית עברה? את הקטע העקום חלקו לצורות פשוטות.",
      panel: panel(given, [{ heb: "המהירות הממוצעת ב-13 השניות הראשונות, בקירוב:", tex: "\\bar v = ?" }]),
    },
    {
      caption: "הבלימה מתחילה רק אחרי זמן התגובה. מרגע הלחיצה המהירות יורדת בקצב קבוע עד אפס. כמה זמן זה לוקח?",
      panel: panel(givenD, [{ heb: "משך הזמן מהלחיצה על הבלם ועד העצירה:", tex: "t = ?" }], false),
    },
    {
      caption: "בזמן התגובה המכונית עדיין נוסעת במהירות מלאה, ורק אחר כך בולמת. חברו את שני חלקי הדרך.",
      panel: panel(givenD, [{ heb: "המרחק הכולל מהרגע שהנהג הבחין בכדור ועד העצירה:", tex: "\\Delta x = ?" }], false),
    },
    {
      continuous: true,
      caption: "מרחק הבלימה תלוי בריבוע המהירות, לא במהירות עצמה. נסו שתי מהירויות שונות, וראו אם הורדה של 10 קמ\"ש תמיד חוצה את המרחק.",
      panel: panel(givenF, [{ heb: "האם הורדת המהירות ב-10 קמ\"ש תמיד מקטינה את מרחק הבלימה פי שניים?" }], false),
    },
  ],
};
