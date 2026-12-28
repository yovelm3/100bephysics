import { spec as base } from "../../animations/q/bagrut-2017-q8";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, tex } from "./_kit";

/**
 * 2017 q8 in 3D (batch 4): the Earth and the Moon only, d = 60R between the centers, and a spacecraft going out from A
 * on the Earth's surface along the line between them. The verified model (`base.formula()`, units R = 1 and GM₁ = 1,
 * both pulls in both builds) gives the craft's distance from the Earth's center (`b.y`), drawn along +x. The question
 * gives d, so the distance is to scale (seen from above, the line between the centers across the picture) (one unit is R); the Moon's radius is not given: its true one (0.27 R).
 * Documented enlargement (rule 2): the spacecraft is drawn larger than to scale (its center is the model's point).
 * א asks where O is, so O is not marked in א (it is marked, with no number, in ב and ג, after א found it).
 * Arrows: both pulls on the craft, the Earth's and the Moon's, with the exact direction and a fixed length (the size of
 * the pulls is what א compares); the speed would give away the energy asked in ב, so it is fixed too. Text never moves:
 * no labels on moving arrows (the legend names them), the names of the bodies, of A and of O stand still.
 */
const k = 1, D = 60, RO = 54, RM = 0.273;
const SHIP = 1.4;
export const shipAt = (r: number): V3 => [r * k, 0, 0];

const given: Row3[] = [
  { heb: "רק כדור הארץ והירח, בלי התנועה שלהם. המסות:", tex: "M_1,\\ M_2 = \\frac{M_1}{81}" },
  { heb: "רדיוס כדור הארץ R, ובין המרכזים", tex: "d = 60R" },
  { heb: "תאוצת הנפילה החופשית על פני כדור הארץ:", tex: "g" },
  { heb: "בנקודה O על הקו בין המרכזים, גוף שעומד נשאר במנוחה." },
];
const givenB: Row3[] = [...given, { heb: "חללית שמסתה m יוצאת מהנקודה A, על פני כדור הארץ." }];
const givenC: Row3[] = [...given, { heb: "ז'ול ורן: מהירות התחלתית של כ-", tex: "11\\,\\text{km/s}", then: "מספיקה כדי להגיע לנקודה שבה הכוחות שווים." }];
const LEG: Legend3[] = [
  { tone: "force", tex: "\\vec F_1", heb: "המשיכה של כדור הארץ (האורך לא מראה את הגודל)" },
  { tone: "weight", tex: "\\vec F_2", heb: "המשיכה של הירח (האורך לא מראה את הגודל)" },
  { tone: "vel", tex: "\\vec v", heb: "המהירות של החללית (האורך לא מראה את הגודל)" },
];
const panel = (gv: Row3[], q: Row3[]): Panel3 => ({ given: gv, asked: q, legend: LEG });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [30, 0, 0], dir: [0, 1, 0.002], span: [63, 18] },
    persp: { target: [30, 0, 0], dir: [0, 1, 0.3], span: [63, 18] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [
    { kind: "planet", id: "earth", r: 1, spin: 0 },
    { kind: "planet", id: "moon", r: RM, spin: 0, look: "moon", at: [D, 0, 0] },
    { kind: "label", id: "nE", at: [0, 0, 0], label: tex("M_1", "text"), offsetPx: [0, -26] },
    { kind: "label", id: "nM", at: [D, 0, 0], label: tex("M_2", "text"), offsetPx: [0, -20] },
    { kind: "line", id: "axisLine", pts: [[1, 0, 0], [D - RM, 0, 0]], tone: "soft", dashed: true },
    { kind: "label", id: "nA", at: [1, 0, 0], label: tex("A", "data"), offsetPx: [0, 22] },
    { kind: "dim", id: "d", from: [0, 0, 3.5], to: [D, 0, 3.5], text: "d = 60R" },
  ],
  frame: (m, t, part) => {
    const s = m.state(t).b, c = shipAt(s.y);
    const items: Item[] = compact([
      part >= 1 && { kind: "pin", id: "O", at: [RO, 0, 0], h: 2, tone: "data", label: tex("O", "data") },
      { kind: "sphere", id: "ship", at: c, r: SHIP, tone: "body", look: "station", dir: [1, 0, 0] },
      asked("F1", [c[0], 0, -(SHIP + 0.3)], [-1, 0, 0], 7, undefined, "force"),
      asked("F2", [c[0], 0, -(SHIP + 0.3)], [1, 0, 0], 7, undefined, "weight"),
      Math.abs(s.vy) > 1e-9 && asked("v", [c[0], 0, SHIP + 0.3], [Math.sign(s.vy), 0, 0], 7, undefined, "vel"),
    ]);
    items.push(ask("ask", [30, 0, -7], ["O = ?", "E = ?", "?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "על החללית מושכים שניים: כדור הארץ לצד אחד והירח לצד השני. בנקודה O שתי המשיכות שוות. כתבו את שתיהן לפי המרחק, ושימו לב שהירח קל פי 81.",
      panel: panel(given, [{ heb: "המרחק של O ממרכז כדור הארץ, בעזרת", tex: "R" }]),
    },
    {
      continuous: true,
      caption: "האנרגיה המזערית: החללית מגיעה ל-O בלי מהירות. כתבו את האנרגיה הכוללת ב-A ובנקודה O, ובשתיהן גם את האנרגיה בשדה של הירח.",
      panel: panel(givenB, [{ heb: "האנרגיה המזערית ב-A, בעזרת", tex: "R,\\ g,\\ m" }]),
    },
    {
      continuous: true,
      caption: "שימו לב לחצים: האם אחרי O כדור הארץ באמת מפסיק למשוך? ומה צריך כדי שהחללית תעבור את O בכלל?",
      panel: panel(givenC, [{ heb: "האם כל התיאור של ז'ול ורן נכון? נמקו בלי חישוב." }]),
    },
  ],
};
