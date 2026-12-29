import { spec as base } from "../../animations/q/bagrut-2013-q3";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { vehicleBox } from "../types";
import { ROAD_LIFT, compact, exact, forestRoad, measure, roadIds, sceneryIds } from "./_kit";

/**
 * 2013 q3 in 3D (batch 6): a car brakes on a straight level road with a constant deceleration and stops after ℓ. In ב
 * a second car (green) brakes from twice the speed with the same deceleration; in ג from the original speed with 1.5
 * times the deceleration (new tyres). Every place is the verified model's (`base.formula()`, the stories `base`, `fast`
 * and `tires`: V₀ = 15 m/s and a = 2 m/s², from f = 3000 N on 1500 kg), each car on its own lane, all from x = 0.
 * Rule 2 (documented enlargement): the road is over 200 m long, so the cars are drawn 14 m long (about three times
 * life size); the point that moves is the middle of each car, exactly the model's x.
 * Arrows: the speeds are data (V₀, 2V₀), so the velocities are in proportion and shrink as the cars brake (`growing`).
 * ה gives the net force (3000 N): in proportion, against the motion, from the road. The braking distances are asked:
 * each is marked once its car has stopped, with no number. Text never moves: the arrows carry no labels (the legend
 * names them), the names are painted on the cars, and every badge and measure stands still.
 */
const k = 0.1, CAR = 14, Z1 = 6, Z2 = -7;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
const ROAD = forestRoad("road", -20 * k, 250 * k, -16 * k, 16 * k, 1 * k);
const LIFT = 32 * k * ROAD_LIFT;
/** The middle of a car's base: the model's x, on its lane. */
export const carAt = (x: number, lane: 1 | 2): V3 => [x * k, LIFT, (lane === 1 ? Z1 : Z2) * k];

const given: Row3[] = [
  { heb: "מכונית נוסעת במהירות", tex: "V_0", then: "על כביש ישר ואופקי." },
  { heb: "היא בולמת בתאוצה קבועה שגודלה", tex: "a" },
  { heb: "ונעצרת אחרי מרחק", tex: "\\ell" },
];
const givenB: Row3[] = [...given, { heb: "המכונית הירוקה: אותו כביש, מהירות", tex: "2V_0", then: ", אותה תאוצה." }];
const givenC: Row3[] = [...given, { heb: "המכונית הירוקה: צמיגים חדשים, אותה מהירות", tex: "V_0" }, { heb: "ותאוצה גדולה פי", tex: "1.5" }];
const givenD: Row3[] = [...given, { heb: "נתון:", tex: "V_0 = 15\\,\\text{m/s},\\quad m = 1500\\,\\text{kg}" }];
const givenE: Row3[] = [...givenD, { heb: "הכוח השקול על המכונית בבלימה קבוע:", tex: "f = 3000\\,\\text{N}" }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של כל מכונית, מעליה" }];
const LEG_F: Legend3[] = [...LEG, { tone: "force", tex: "\\vec f", heb: "הכוח השקול בבלימה, נגד התנועה" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend });
/** The second car of each part (ב: twice the speed; ג: new tyres), or none. */
const SECOND: Record<number, string> = { 1: "fast", 2: "tires" };

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 30 m/s → 2.4 units (24 m); 3000 N → 1 unit (10 m)
  scale: { vel: 0.08, force: 1 / 3000 },
  axis: { dir: [1, 0, 0] },
  growing: ["v1", "v2"],
  unframed: [...roadIds(ROAD, "road"), ...sceneryIds(ROAD)],
  views: {
    flat: { target: P(110, 10), dir: [0, 0, 1], span: [250 * k, 50 * k] },
    persp: { target: P(110, 10), dir: [0.12, 0.08, 1], span: [250 * k, 50 * k] },
  },
  setting: () => [{ kind: "ground", id: "ground", y: -0.04, center: [115 * k, -40 * k], size: [700 * k, 400 * k], rough: true }, ...ROAD],
  frame: (m, t, part) => {
    const top = vehicleBox("sportscar", CAR)[1];
    const at = (key: string) => m.state(Math.min(t, m.events[`${key}.stop`]))[`${key}.c`];
    const c1 = at("base"), key2 = SECOND[part], c2 = key2 ? at(key2) : undefined;
    const items: Item[] = compact([
      { kind: "vehicle", id: "car1", at: carAt(c1.x, 1), len: CAR * k, look: "sportscar", tone: "paint", facing: 1 },
      c1.vx > 1e-6 && exact(scene, "v1", P(c1.x, top + 3, Z1), [c1.vx, 0, 0], "vel", "vel"),
      part === 4 && c1.vx > 1e-6 && exact(scene, "f", P(c1.x - CAR * 0.3, 1.2, Z1), [-3000, 0, 0], "force", "force"),
      c2 && { kind: "vehicle", id: "car2", at: carAt(c2.x, 2), len: CAR * k, look: "sportscar", tone: "paint2", facing: 1 },
      c2 && c2.vx > 1e-6 && exact(scene, "v2", P(c2.x, top + 3, Z2), [c2.vx, 0, 0], "vel", "vel"),
    ]);
    // the braking distance of each car, once it has stopped (asked in א, ב, ג and ה)
    const stopped = (key: string) => t >= m.events[`${key}.stop`] - 1e-9;
    const mark = (key: string, lane: 1 | 2, id: string) => measure(id, P(0, 1, (lane === 1 ? Z1 : Z2) + (lane === 1 ? 7 : -7)), P(m.state(m.events[`${key}.stop`])[`${key}.c`].x, 1, (lane === 1 ? Z1 : Z2) + (lane === 1 ? 7 : -7)), "\\ell = ?", [0, lane === 1 ? 16 : -16]);
    if (part !== 3 && stopped("base")) items.push(...(part === 1 || part === 2 ? mark("base", 1, "l1").map((i) => (i.kind === "label" ? { ...i, label: { tex: "\\ell", tone: "data" as const } } : { ...i, tone: "line" as const })) : mark("base", 1, "l1")));
    if (key2 && stopped(key2)) items.push(...mark(key2, 2, "l2").map((i) => (i.kind === "label" ? { ...i, label: { tex: "\\ell' = ?", tone: "ask" as const } } : i)));
    if (part === 3) items.push({ kind: "label", id: "ask", at: P(110, 40), label: { tex: "Q = ?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 0) items.push({ kind: "label", id: "askA", at: P(110, 40), label: { tex: "V_0^2\\ ?\\ \\ell", tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      caption: "המכונית מאטה בקצב קבוע עד שהיא עומדת. משוואה אחת של תנועה בתאוצה קבועה מחברת מהירות, תאוצה ודרך, בלי זמן.",
      panel: panel(given, [{ heb: "מצאו ביטוי לקשר בין", tex: "V_0^2" }, { heb: "לבין מרחק הבלימה", tex: "\\ell" }]),
    },
    {
      caption: "המכונית הירוקה נוסעת פי שתיים מהר, ובולמת באותה תאוצה. הדרך תלויה בריבוע המהירות. כמה פעמים יותר דרך?",
      panel: panel(givenB, [{ heb: "פי כמה השתנה מרחק הבלימה?", tex: "\\ell' / \\ell = ?" }]),
    },
    {
      caption: "אותה מהירות התחלתית, אבל בלימה חזקה יותר. כשהתאוצה גדלה, הדרך קטנה. באיזה יחס?",
      panel: panel(givenC, [{ heb: "פי כמה קטן מרחק הבלימה?", tex: "\\ell / \\ell' = ?" }]),
    },
    {
      caption: "בסוף הבלימה המכונית עומדת. לאן נעלמה כל האנרגיה הקינטית שהייתה לה בהתחלה?",
      panel: panel(givenD, [{ heb: "כמה אנרגיה בסך הכול הפכה לחום בבלימה?", tex: "Q = ?" }]),
    },
    {
      caption: "הכוח השקול עושה עבודה לאורך כל הבלימה, והיא שווה לשינוי באנרגיה הקינטית. מה הדרך שבה הוא פועל?",
      panel: panel(givenE, [{ heb: "מה מרחק הבלימה המקורי?", tex: "\\ell = ?" }], LEG_F),
    },
  ],
};
