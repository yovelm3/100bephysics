import { spec as base } from "../../animations/q/bagrut-2025-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, Table3, V3 } from "../types";
import { SKETCH_NOTE, ask, asked, compact, exact, tex } from "./_kit";

/**
 * 2025 q5 in 3D (batch 4): a 0.5 kg body on a smooth lab table, a horizontal spring to a wall on the right; the x axis
 * is positive to the LEFT, x = 0 at equilibrium. Two verified stories (`base.formula()`, joined on one clock as in 2D):
 * "e1" released from rest at x = 60 cm (א–ד), "e2" leaving equilibrium to the left at twice the largest speed of the
 * first (ה). The force constant is the trend line of the students' table, as in 2D. The model's x is drawn mirrored
 * (X = −x), the wall 1.9 m to the right of equilibrium, as in 2D.
 * Documented enlargement (rule 2): the body is a 20 cm block (a 0.5 kg block would be about 8 cm, a few pixels on a
 * phone in the picture of the whole 3 m swing); its middle is the model's point.
 * Arrows: the largest speed is asked (ד), and ה starts at twice it, so the velocity has the exact direction and a fixed
 * length in every part. ב1 and ב2 are about the force the sensor measures: the spring's force on the body in exact
 * proportion (the question's table gives it). Text never moves: no labels on moving arrows (the legend names them), the
 * axis marks and the badges stand still.
 */
const k = 1, WALL = 1.9, S = 0.2;
const c = (() => {
  const XS = [0.6, 0.4, 0.2, 0, -0.1, -0.3, -0.5], FS = [-9.4, -6.5, -3, 0, 1.7, 5, 7.8];
  const mx = XS.reduce((a, b) => a + b) / 7, mf = FS.reduce((a, b) => a + b) / 7;
  return -XS.reduce((s, x, i) => s + (x - mx) * (FS[i] - mf), 0) / XS.reduce((s, x) => s + (x - mx) ** 2, 0);
})();
/** The block's middle (the model's point), the model's x drawn to the left. */
export const blockAt = (x: number): V3 => [-x, S / 2, 0];

const TABLE: Table3 = {
  rows: [
    { head: "x\\,(\\text{cm})", cells: ["60", "40", "20", "0", "-10", "-30", "-50"] },
    { head: "F\\,(\\text{N})", cells: ["-9.4", "-6.5", "-3.0", "0", "1.7", "5.0", "7.8"] },
  ],
};
const given0: Row3[] = [{ heb: "תנועה הרמונית פשוטה מקיימת:", tex: "\\Sigma F = -cx" }];
const given: Row3[] = [
  { heb: "גוף", tex: "m = 0.5\\,\\text{kg}", then: "על שולחן חלק, בקפיץ אופקי לקיר שמימין." },
  { heb: "הציר x חיובי שמאלה, ו-x = 0 בשיווי המשקל. מסיטים", tex: "60\\,\\text{cm}", then: "שמאלה ומשחררים." },
  { heb: "הכוח של הקפיץ לפי המקום, בחיישן:" },
  { table: TABLE },
];
const givenE: Row3[] = [...given.slice(0, 1), { heb: "ניסוי שני: מתחילים ב-x = 0, במהירות שמאלה פי", tex: "2", then: "מהמהירות של סעיף ד." }];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (האורך לא מראה את הגודל)" } as Legend3,
  F: { tone: "contact", tex: "\\vec F", heb: "הכוח שהקפיץ מפעיל על הגוף" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 9.4 N → 0.38 m: the spring's force in proportion
  scale: { force: 0.04 },
  axis: { dir: [-1, 0, 0] },
  // the question's table of the sensor's readings
  allowNumbers: [...TABLE.rows.flatMap((r) => r.cells.map((x) => String(x).replace("-", "")))],
  views: {
    flat: { target: [0.3, 0.2, 0], dir: [0, 0, 1], span: [3.4, 0.9] },
    persp: { target: [0.3, 0.2, 0], dir: [0.15, 0.1, 1], span: [3.4, 0.9] },
  },
  setting: () => [
    { kind: "track", id: "table", pts: [[-1.45, 0, 0], [WALL + 0.02, 0, 0]], width: 0.4, smooth: true, floorY: -0.8 },
    { kind: "ground", id: "floor", y: -0.8, center: [0.3, 0], size: [6, 3], rough: false },
    { kind: "box", id: "wall", at: [WALL + 0.04, 0.2, 0], size: [0.08, 0.4, 0.4], tone: "soft", look: "steel" },
    { kind: "pin", id: "x0", at: [0, 0, 0.17], h: 0.12, tone: "data", label: tex("x = 0", "data") },
  ],
  frame: (m, t, part) => {
    const run = part <= 4 ? "e1" : "e2", s = m.state(t)[`${run}:b`], p = blockAt(s.x);
    const items: Item[] = compact([
      { kind: "spring", id: "spring", from: [p[0] + S / 2, S / 2, 0], to: [WALL, S / 2, 0], coils: 14, radius: 0.04, wire: 0.006, tone: "line" },
      { kind: "box", id: "body", at: p, size: [S, S, S], tone: "body", look: "wood", label: { tex: "m", tone: "text", onBody: true } },
      Math.abs(s.vx) > 1e-6 && asked("v", [p[0], S + 0.1, 0], [-Math.sign(s.vx), 0, 0], 0.35, undefined, "vel"),
      (part === 1 || part === 2) && Math.abs(s.x) > 1e-6 && exact(scene, "F", [p[0] + Math.sign(s.x) * (S / 2), S / 2, 0.12], [c * s.x, 0, 0], "force", "contact"),
    ]);
    items.push(ask("ask", [0.3, 0.75, 0], ["?", "F(x)\\;?", "F(x)\\;?", "\\omega = ?", "x,\\ v_{max} = ?", "f\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "תנועה מחזורית חוזרת על עצמה. אבל 'הרמונית פשוטה' דורשת עוד משהו: כוח שקול שמתאים לתבנית שבנתונים. חשבו על תנועה שחוזרת ואין בה כוח כזה.",
      panel: panel(given0, [{ heb: "האם כל תנועה מחזורית היא הרמונית פשוטה? אם לא, דוגמה." }], [LEG.v]),
    },
    {
      continuous: true,
      note: SKETCH_NOTE,
      caption: "כל שורה בטבלה היא נקודה אחת: המקום על ציר אחד, הכוח על הציר השני. שימו לב לסימנים: כשהגוף משמאל, הקפיץ מושך ימינה.",
      panel: panel(given, [{ heb: "דיאגרמת פיזור של F לפי x" }], [LEG.v, LEG.F]),
    },
    {
      continuous: true,
      caption: "קו המגמה עובר הכי קרוב לכל הנקודות, ולא בהכרח דרך כולן. איזו נקודה ידועה בלי מדידה? בשיווי המשקל הכוח אפס.",
      panel: panel(given, [{ heb: "הוסיפו את קו המגמה לדיאגרמת הפיזור" }], [LEG.v, LEG.F]),
    },
    {
      continuous: true,
      caption: "השוו את הקו לתבנית שבנתונים: השיפוע שלו קשור לקבוע c. ומהקבוע ומהמסה מגיעים למהירות הזוויתית.",
      panel: panel(given, [{ heb: "המהירות הזוויתית של התנועה:", tex: "\\omega = ?" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "המהירות הגדולה ביותר היא במקום שבו הקפיץ רפוי. שם כל האנרגיה כבר קינטית. והגודל: מהמשרעת ומהמהירות הזוויתית.",
      panel: panel(given, [{ heb: "המקום שבו המהירות מרבית, וגודל המהירות שם:", tex: "x,\\ v_{max} = ?" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "הגוף מתחיל מהר יותר, ולכן מגיע רחוק יותר. האם גם הקפיץ השתנה, או המסה? בדקו ממה תלויה התדירות.",
      panel: panel(givenE, [{ heb: "התדירות בניסוי השני לעומת הראשון: גדולה, קטנה או שווה?" }], [LEG.v]),
    },
  ],
};
