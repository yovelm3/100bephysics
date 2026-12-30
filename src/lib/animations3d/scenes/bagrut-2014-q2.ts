import { spec as base } from "../../animations/q/bagrut-2014-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { vehicleBox } from "../types";
import { ROAD_LIFT, ask, asked, compact, exact, forestRoad, heb, measure, roadIds, sceneryIds } from "./_kit";

/**
 * 2014 q2 in 3D (batch 6): a car on a straight country road. In א, ד and ה it starts from rest and speeds up (the
 * verified model's `go` story: 0.8 m/s², the answer of ד, drawn for 5 s). In ג1 and ג2 two cars brake from 90 km/h with
 * locked wheels, side by side: one on an icy lane (μ = 0.1), one on the dry lane (μ = 0.8); each stops where the model
 * says (`ice` and `dry` stories). Every place is the model's (`base.formula()`): the middle of each car is its x.
 * Rule 2 (documented enlargement): in ג1 and ג2 the road is over 300 m long, so the two cars are drawn 40 m long (about
 * nine times life size) to show on a phone; in the other parts the car is its real 4.5 m. The point that moves is the
 * middle of the car, exactly the model's x.
 * Arrows: the speeds are data (90 km/h, and from rest), so the velocity is in proportion and grows or shrinks (`growing`).
 * א asks which force pushes the car forward and ה why the speed has a top: no force arrows there (they would be the
 * answer). ד gives both forces (1200 N and 400 N): in proportion, from where they act (the road on the driven wheels,
 * the friction against the motion). Its acceleration is asked: exact direction, fixed length. ב is a still picture of
 * the car on ice (the model has no start on ice). Text never moves: the arrows carry no labels (the legend names them)
 * and every badge and measure stands still.
 */
const k = 0.1, CAR = 4.5, BIG = 40, ZD = 8, ZI = -8, ICE_W = 15;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
const ROAD = forestRoad("road", -30 * k, 345 * k, -18 * k, 18 * k, 1.2 * k);
const LIFT = 36 * k * ROAD_LIFT, ICE_TOP = LIFT + 0.01;
/** The middle of a car's base on the dry lane and on the icy lane. */
export const dryAt = (x: number): V3 => [x * k, LIFT, ZD * k];
export const iceAt = (x: number): V3 => [x * k, ICE_TOP, ZI * k];
const ICE: Item = { kind: "track", id: "ice", pts: [[-12 * k, ICE_TOP, ZI * k], [335 * k, ICE_TOP, ZI * k]], width: ICE_W * k, smooth: true, look: "ice" };

const given: Row3[] = [{ heb: "המנוע מסובב את הגלגלים של המכונית. הכיוון ימינה חיובי." }];
const givenC: Row3[] = [
  { heb: "שתי מכוניות בולמות מהמהירות", tex: "90\\,\\text{km/h}", then: ", והגלגלים ננעלים." },
  { heb: "בנתיב עם הקרח (המכונית הירוקה):", tex: "\\mu_k = 0.1" },
  { heb: "בנתיב בלי קרח (המכונית הצהובה):", tex: "\\mu_k = 0.8" },
];
const givenD: Row3[] = [
  { heb: "מסת המכונית:", tex: "1000\\,\\text{kg}" },
  { heb: "כוח בכיוון התנועה:", tex: "1200\\,\\text{N}" },
  { heb: "השקול של כוחות החיכוך, נגד התנועה:", tex: "400\\,\\text{N}" },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של המכונית, מעליה" }];
const LEG_D: Legend3[] = [
  ...LEG,
  { tone: "force", tex: "\\vec F", heb: "הכוח בכיוון התנועה, על הגלגלים" },
  { tone: "force", tex: "\\vec f", heb: "השקול של כוחות החיכוך, נגד התנועה" },
  { tone: "ask", tex: "\\vec a", heb: "התאוצה (האורך לא מראה את הגודל)" },
];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 25 m/s → 2.5 units (25 m); 1200 N → 0.6 units (6 m)
  scale: { vel: 0.1, force: 0.0005 },
  axis: { dir: [1, 0, 0] },
  growing: ["v", "vI", "vD"],
  unframed: [...roadIds(ROAD, "road"), ...sceneryIds(ROAD)],
  views: {
    flat: { target: P(150, 10), dir: [0, 0, 1], span: [360 * k, 60 * k] },
    persp: { target: P(150, 10), dir: [0.12, 0.08, 1], span: [360 * k, 60 * k] },
  },
  setting: () => [{ kind: "ground", id: "ground", y: -0.04, center: [150 * k, -40 * k], size: [800 * k, 400 * k], rough: true }, ...ROAD],
  frame: (m, t, part) => {
    const s = m.state(t), items: Item[] = [];
    if (part === 2 || part === 3) {
      const ice = s["ice.c"], dry = m.state(Math.min(t, m.events["dry.stop"]))["dry.c"], top = vehicleBox("sportscar", BIG)[1];
      items.push(...compact([
        ICE,
        { kind: "vehicle", id: "carI", at: iceAt(ice.x), len: BIG * k, look: "sportscar", tone: "paint2", facing: 1 },
        { kind: "vehicle", id: "carD", at: dryAt(dry.x), len: BIG * k, look: "sportscar", tone: "paint", facing: 1 },
        ice.vx > 1e-6 && exact(scene, "vI", P(ice.x, top + 3, ZI), [ice.vx, 0, 0], "vel", "vel"),
        dry.vx > 1e-6 && exact(scene, "vD", P(dry.x, top + 3, ZD), [dry.vx, 0, 0], "vel", "vel"),
      ]));
      if (part === 2) {
        // each stopping distance, from the start of the braking to the stop, once that car has stopped
        if (t >= m.events["dry.stop"] - 1e-9) items.push(...measure("dD", P(0, 1, ZD + 7), P(m.state(m.events["dry.stop"])["dry.c"].x, 1, ZD + 7), "d = ?", [0, 16]));
        if (t >= m.events["ice.stop"] - 1e-9) items.push(...measure("dI", P(0, 1, ZI + 8), P(m.state(m.events["ice.stop"])["ice.c"].x, 1, ZI + 8), "d = ?", [0, -16]));
      } else if (t >= m.events["ice.stop"] - 1e-9) items.push({ kind: "label", id: "ask", at: P(160, 40), label: heb("למה סוגרים כבישים עם קרח?", "ask"), offsetPx: [0, 0] });
      return items;
    }
    // א, ב, ד, ה: one car of real size; in ב it stands on the icy lane
    const onIce = part === 1, c = s["go.c"], at = onIce ? iceAt(c.x) : dryAt(c.x), z = onIce ? ZI : ZD;
    const top = vehicleBox("sportscar", CAR)[1];
    items.push(...compact([
      // the low boards of the long icy lane would hide a car of real size: here the ice is a flat sheet
      onIce && { kind: "box", id: "iceSheet", at: P(5, 0, ZI), size: [24 * k, 2 * ICE_TOP, ICE_W * k], tone: "soft", look: "paper" },
      { kind: "vehicle", id: "car", at, len: CAR * k, look: "sportscar", tone: "paint", facing: 1 },
      c.vx > 1e-6 && exact(scene, "v", P(c.x, top + 1.2, z), [c.vx, 0, 0], "vel", "vel"),
      part === 4 && exact(scene, "F", P(c.x + CAR * 0.3, 0.5, z), [1200, 0, 0], "force", "force"),
      part === 4 && exact(scene, "f", P(c.x - CAR * 0.3, 0.5, z), [-400, 0, 0], "force", "force"),
      part === 4 && asked("a", P(c.x, top + 2.6, z), [1, 0, 0], 0.35),
    ]));
    const BADGE = P(onIce ? 0 : 5, 6, z);
    const Q: Record<number, [string, boolean]> = {
      0: ["איזה כוח דוחף אותה קדימה?", true],
      1: ["למה התאוצה על קרח קטנה יותר?", true],
      4: ["a = ?", false],
      5: ["למה יש מהירות מרבית?", true],
    };
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, -40] } : ask("ask", BADGE, q, [0, -40]));
    return items;
  },
  parts: [
    {
      caption: "המנוע מסובב את הגלגלים, והם דוחפים את הכביש אחורה. לפי החוק השלישי, מה הכביש עושה לגלגלים?",
      panel: panel(given, [{ heb: "איזה כוח חיצוני פועל על המכונית בכיוון התנועה ומגדיל את המהירות? מה מפעיל אותו?" }]),
    },
    {
      still: 0,
      // a still picture of one real car: a close front view of the car and some road on both sides
      views: { flat: { target: P(0, 4, ZI), dir: [0, 0, 1], span: [40 * k, 20 * k] }, persp: { target: P(0, 4, ZI), dir: [0.12, 0.08, 1], span: [40 * k, 20 * k] } },
      caption: "הכוח שדוחף את המכונית קדימה הוא חיכוך בין הצמיגים לכביש. על קרח החיכוך המרבי קטן מאוד. מה זה אומר על התאוצה?",
      panel: panel(given, [{ heb: "כשיש קרח על הכביש, המכונית לא מגיעה לתאוצה שהייתה מגיעה אליה בלי קרח. למה?" }]),
    },
    {
      stress: "חיכוך",
      caption: "בבלימה עם גלגלים נעולים רק החיכוך הקינטי עוצר את המכונית. אותה מהירות התחלתית, חיכוך שונה. מי תעצור קודם?",
      panel: panel(givenC, [{ heb: "מרחק הבלימה, מתחילת הבלימה ועד העצירה, בכל נתיב:", tex: "d = ?" }]),
    },
    {
      caption: "הסתכלו כמה דרך המכונית על הקרח עוד עוברת אחרי שהשנייה כבר עומדת. מה זה אומר לנהג שרואה מכשול?",
      panel: panel(givenC, [{ heb: "לפי מרחקי הבלימה: למה סוגרים לתנועה כבישים שהצטבר עליהם קרח?" }]),
    },
    {
      caption: "על המכונית פועלים כוח קדימה וכוח חיכוך אחורה. החוק השני מקשר בין הכוח השקול לבין התאוצה.",
      panel: panel(givenD, [{ heb: "התאוצה של המכונית ברגע הזה:", tex: "a = ?" }], LEG_D),
    },
    {
      caption: "התנגדות האוויר גדלה עם המהירות, והכוח קדימה לא יכול לגדול בלי סוף. מה קורה לכוח השקול כשהם משתווים?",
      panel: panel([...given, { heb: "בסעיף הזה פועלת גם התנגדות האוויר, שגדלה ככל שהמהירות גדלה." }], [{ heb: "למה לכל מכונית יש מהירות מרבית על כביש אופקי?" }]),
    },
  ],
};
