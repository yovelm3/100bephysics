import { spec as base } from "../../animations/q/bagrut-2013-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, heb, tex } from "./_kit";

/**
 * 2013 q5 in 3D (batch 6): a rocket carrying a satellite lifts off its launch pad with a constant thrust F = 1.16·10⁷ N
 * (M = 7.3·10⁵ kg with its fuel). Every height is the verified model's (`base.formula()`: it burns fuel at 3000 kg/s, as
 * the 2D spec draws, so the acceleration grows; checked against a step-by-step simulation). The model's point is the
 * bottom of the nozzles.
 * Rule 2 (documented enlargement): in א and ב (the first 3 s, some 26 m of climb) the rocket is drawn 60 m tall, about
 * its real size; in ג1 and ג2 (60 s, some 13 km) it is drawn 1500 m tall so it shows on a phone. The bottom of the nozzles
 * is the model's height in both.
 * Arrows: א asks to draw the forces: none there. ב gives both forces (F and Mg): in proportion, the thrust from the
 * nozzles up, the weight from the middle down; the acceleration is asked: exact direction, fixed length. ג2 asks whether
 * the acceleration grows: no force or acceleration arrow (the shrinking weight would answer it). The velocity is never
 * asked: in proportion, growing (`growing`).
 * ד1 to ה are about the satellite's orbit, an ellipse that the question draws "not to scale" and that is outside the
 * verified model: still pictures of the question's own diagram (Earth near A, the points A to E, the motion clockwise),
 * drawn in space (`Part3.world`), with its own fixed front view. No vector is drawn there: every one is asked.
 * Text never moves: the arrows carry no labels (the legend names them), and every badge and name stands still.
 */
const k = 0.01, SMALL = 60, BIG = 1500, F = 1.16e7, M = 7.3e5, g = 10;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
/** The bottom of the nozzles: the model's height. */
export const rocketAt = (y: number): V3 => P(0, y);
const len = (part: number) => (part <= 1 ? SMALL : BIG);

/** The question's orbit diagram (not to scale), in space: an ellipse, Earth near A, A to E. */
const OC: [number, number] = [0, 30000], AX = 8000, BY = 5000, FOC = Math.sqrt(AX * AX - BY * BY);
const onOrbit = (u: number): V3 => P(OC[0] + AX * Math.cos(u), OC[1] + BY * Math.sin(u));
const ORBIT_PTS: Record<string, number> = { A: 0, B: -Math.PI / 2, C: Math.PI, D: (3 * Math.PI) / 4, E: Math.PI / 2 };
const ORBIT: Item[] = [
  { kind: "line", id: "ellipse", pts: Array.from({ length: 97 }, (_, i) => onOrbit((2 * Math.PI * i) / 96)), tone: "line", dashed: true },
  { kind: "planet", id: "earth", r: 1400 * k, spin: 0, at: P(OC[0] + FOC, OC[1]) },
  ...Object.entries(ORBIT_PTS).flatMap(([n, u]): Item[] => [
    { kind: "sphere", id: `pt${n}`, at: onOrbit(u), r: 240 * k, tone: "data" },
    { kind: "label", id: `n${n}`, at: onOrbit(u), label: tex(n, "data"), offsetPx: [Math.cos(u) * 22, -Math.sin(u) * 22] },
  ]),
  // the satellite, between C and D, and which way it goes (clockwise, as the question says)
  { kind: "sphere", id: "satellite", at: onOrbit((7 * Math.PI) / 8), r: 900 * k, tone: "body", look: "station" },
  { kind: "arrow", id: "plusDir", from: P(OC[0] - 1800, OC[1] + BY + 900), vec: P(3600, 0), tone: "paint", label: heb("כיוון התנועה", "data") },
];
// the ellipse sits a little to the right, so the positive-direction badge in the corner stays clear of C
const ORBIT_VIEW = { target: P(OC[0] - 1800, OC[1]), dir: [0, 0, 1] as V3, span: [3.1 * AX * k, 3 * BY * k] as [number, number] };

const given: Row3[] = [
  { heb: "מסת הרקטה עם הדלק והלוויין לפני השיגור:", tex: "M = 7.3 \\times 10^5\\,\\text{kg}" },
  { heb: "הכוח המרבי של המנוע בזמן השיגור:", tex: "F = 1.16 \\times 10^7\\,\\text{N}" },
  { heb: "מזניחים את התנגדות האוויר." },
];
const givenB: Row3[] = [...given, { heb: "הרקטה עוזבת את כן השיגור ברגע", tex: "t = 0", then: ", ומאז המנוע מפעיל את הכוח המרבי." }];
const givenO: Row3[] = [
  { heb: "הלוויין נפרד מהרקטה ונע רק בהשפעת הכבידה של כדור הארץ." },
  { heb: "המסלול שלו אליפסה (התרשים לא בקנה מידה), והוא נע בכיוון השעון." },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של הרקטה, לידה" }];
const LEG_B: Legend3[] = [
  ...LEG,
  { tone: "force", tex: "\\vec F", heb: "הכוח של המנוע, מהנחירים" },
  { tone: "weight", tex: "M\\vec g", heb: "כוח הכובד, ממרכז הרקטה" },
  { tone: "ask", tex: "\\vec a", heb: "התאוצה (האורך לא מראה את הגודל)" },
];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend });
const NOTE = "התרשים של המסלול לא בקנה מידה, כמו בשאלה.";

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 500 m/s → 5 units (500 m); 1.16·10⁷ N → 1 unit (100 m, beside a 60 m rocket)
  scale: { vel: 0.01, force: 1 / F },
  axis: { dir: [0, 1, 0] },
  growing: ["v"],
  views: {
    flat: { target: P(0, 6000), dir: [0, 0, 1], span: [3000 * k, 14000 * k] },
    persp: { target: P(0, 6000), dir: [0.12, 0.06, 1], span: [3000 * k, 14000 * k] },
  },
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, -10], size: [400, 300], rough: true },
    { kind: "box", id: "pad", at: P(0, -1), size: [70 * k, 2 * k, 70 * k], tone: "soft", look: "steel" },
  ],
  frame: (m, t, part) => {
    if (part >= 4) {
      const Q: [string, boolean][] = [["\\vec V_B,\\ \\vec V_D\\ ?", false], ["\\vec a_A\\ ?", false], ["\\Sigma\\vec F_C,\\ \\Sigma\\vec F_E\\ ?", false], ["V_A\\ ?\\ V_E", false]];
      const [q] = Q[part - 4];
      return [...ORBIT, ask("ask", P(OC[0] - AX, OC[1] + BY + 1500), q, [0, 0])];
    }
    const r = m.state(t).r, L = len(part), at = rocketAt(r.y), mass = M - 3000 * t;
    const items: Item[] = compact([
      // the launch tower beside the pad (its height in proportion to the rocket drawn in this part)
      { kind: "tower", id: "gantry", at: P(-0.22 * L, 0), top: 1.1 * L * k, w: 0.08 * L * k },
      { kind: "vehicle", id: "rocket", at, len: L * k, look: "rocket", tone: "paint", flame: t > 0 },
      r.vy > 1e-3 && exact(scene, "v", P(0.25 * L, r.y + L / 2), [0, r.vy, 0], "vel", "vel"),
      part === 1 && exact(scene, "F", P(-0.03 * L, r.y), [0, F, 0], "force", "force"),
      part === 1 && exact(scene, "Mg", P(0.03 * L, r.y + L / 2), [0, -mass * g, 0], "force", "weight"),
      part === 1 && asked("a", P(-0.3 * L, r.y + L * 0.8), [0, 1, 0], 0.5),
    ]);
    const BADGE = P(1.5 * L, part <= 1 ? L * 1.1 : 9000);
    const Q: [string, boolean][] = [["אילו כוחות פועלים על הרקטה?", true], ["a = ?", false], ["איך פועל מנוע של רקטה?", true], ["a(t)\\ ?", false]];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "הרקטה עוזבת את כן השיגור. מי דוחף אותה למעלה, ומי מושך אותה למטה? בלי התנגדות אוויר אין עוד כוחות.",
      panel: panel(given, [{ heb: "שרטטו את הכוחות שפועלים על הרקטה בזמן השיגור." }]),
    },
    {
      caption: "הכוח של המנוע גדול מהכובד, וההפרש ביניהם מאיץ את הרקטה. החוק השני מקשר בין הכוח השקול, המסה והתאוצה.",
      panel: panel(givenB, [{ heb: "תאוצת הרקטה ברגע", tex: "t = 0", then: ":" }, { tex: "a = ?" }], LEG_B),
    },
    {
      caption: "המנוע זורק גזים חמים אחורה במהירות גדולה. לפי החוק השלישי, הגזים דוחפים את הרקטה קדימה, גם בחלל, בלי אוויר.",
      panel: panel(given, [{ heb: "הסבירו בקצרה איך פועל מנוע של רקטה." }]),
    },
    {
      caption: "המנוע שורף דלק כל הזמן, ולכן המסה של הרקטה קטנה. הכוח קבוע. מה קורה לכוח הכובד, ומה קורה לתאוצה?",
      panel: panel(given, [{ heb: "אם הכוח של המנוע קבוע בשניות הראשונות, האם התאוצה גדלה, קטנה או לא משתנה? נמקו." }]),
    },
    {
      still: 0,
      world: "space",
      views: { flat: ORBIT_VIEW, persp: ORBIT_VIEW },
      caption: "וקטור המהירות תמיד משיק למסלול, ובכיוון התנועה. הלוויין נע בכיוון השעון. לאן הוא פונה ב-B וב-D?",
      note: NOTE,
      panel: panel(givenO, [{ heb: "סמנו בחצים את וקטור המהירות של הלוויין בנקודות B ו-D, והסבירו." }], []),
    },
    {
      still: 0,
      world: "space",
      views: { flat: ORBIT_VIEW, persp: ORBIT_VIEW },
      caption: "הכוח היחיד על הלוויין הוא הכבידה של כדור הארץ. לאן היא מושכת אותו, ולאן מכוונת התאוצה?",
      note: NOTE,
      panel: panel(givenO, [{ heb: "סמנו בחץ את וקטור התאוצה של הלוויין בנקודה A, והסבירו." }], []),
    },
    {
      still: 0,
      world: "space",
      views: { flat: ORBIT_VIEW, persp: ORBIT_VIEW },
      caption: "הכוח השקול הוא כוח הכבידה, והוא תמיד מכוון אל מרכז כדור הארץ, בכל נקודה במסלול.",
      note: NOTE,
      panel: panel(givenO, [{ heb: "סמנו בחצים את וקטור הכוח השקול על הלוויין בנקודות C ו-E, והסבירו." }], []),
    },
    {
      still: 0,
      world: "space",
      views: { flat: ORBIT_VIEW, persp: ORBIT_VIEW },
      caption: "כשהלוויין מתקרב לכדור הארץ הוא יורד בגובה, והאנרגיה הפוטנציאלית שלו הופכת לקינטית. איזו נקודה קרובה יותר?",
      note: NOTE,
      panel: panel(givenO, [{ heb: "באיזו משתי הנקודות, A או E, מהירות הלוויין גדולה יותר? נמקו." }], []),
    },
  ],
};
