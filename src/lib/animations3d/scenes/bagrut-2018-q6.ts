import { spec as base } from "../../animations/q/bagrut-2018-q6";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { over, ask, asked, compact, tex } from "./_kit";

/**
 * 2018 q6 in 3D (batch 4): the VENµS satellite around the Earth, seen from above (the plane of the orbit). Earth (NASA
 * Blue Marble) and both orbits are to the same scale: stage one 720 km above the surface, stage two 410 km. The verified
 * model (`base.formula()`) is the circle of stage two; the 2D plane (x, y) maps to (x, −z).
 * Stage one has no motion of its own in the model, so where a part is about stage one only (א) the picture is still: the
 * satellite at a point of the 720 km circle, at rest in the picture. ד is about an imaginary satellite on a circle of
 * 6900 km, also not in the model: a still picture of it on that circle. In ג1–ג3 both stages show: the model's satellite
 * goes round stage two, a second satellite stands on stage one. Documented enlargement (rule 2): the satellites are drawn
 * far larger than to scale.
 * Arrows: the acceleration is asked (א) and the speed (ב), so both have the exact direction and a fixed length in every
 * part. Text never moves: no labels on moving arrows (the legend names them), the circle names and badges stand still.
 */
const k = 1e-6, R = 6.37e6, r1 = R + 7.2e5, r4 = 6.9e6;
/** Stage two: the model's circle (the speed of the 2D model, so about 410 km up). */
const r2 = (6.67e-11 * 5.98e24) / 7670.05824686648 ** 2;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** Enlarged (owner, 2026-12-30: a craft in orbit must be seen at once, on a phone too); its middle is the model's point. */
const SAT = 1.1;
/** Where the still satellite of stage one stands: on the 720 km circle, at the top left. */
const ANG = (3 * Math.PI) / 4;
export const STAGE1: V3 = P(r1 * Math.cos(ANG), r1 * Math.sin(ANG));
const D4: V3 = P(r4 * Math.cos(ANG), r4 * Math.sin(ANG));
const tangent = (a: number): V3 => [-Math.sin(a), 0, -Math.cos(a)];
const inward = (p: V3): V3 => { const l = Math.hypot(p[0], p[2]); return [-p[0] / l, 0, -p[2] / l]; };

const given: Row3[] = [
  { heb: "מסת כדור הארץ:", tex: "5.98\\times10^{24}\\,\\text{kg}" },
  { heb: "רדיוס כדור הארץ:", tex: "6.37\\times10^{6}\\,\\text{m}" },
  { heb: "שלב ראשון: גובה", tex: "720\\,\\text{km}", then: "מעל פני כדור הארץ" },
  { heb: "שלב שני: גובה", tex: "410\\,\\text{km}", then: "מעל פני כדור הארץ" },
  { heb: "המסלולים מעגליים, ורק כדור הארץ משפיע." },
];
const givenD: Row3[] = [
  { heb: "לוויין דמיוני, מסה", tex: "300\\,\\text{kg}" },
  { heb: "מסלול מעגלי ברדיוס", tex: "6900\\,\\text{km}" },
  given[0],
];
const LEG = {
  a: { tone: "acc", tex: "\\vec a", heb: "תאוצת הלוויין (האורך לא מראה את הגודל)" } as Legend3,
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הלוויין (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });
const BADGE = P(0, 1.3 * r1);

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.9 * r1 * k, 2.9 * r1 * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.8 * r1 * k, 2.8 * r1 * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [{ kind: "planet", id: "earth", r: R * k, spin: 0 }],
  frame: (m, t, part) => {
    const items: Item[] = [];
    const ring = (id: string, r: number, tone: "line" | "soft" = "line"): Item => ({ kind: "ring", id, center: [0, 0, 0], r: r * k, normal: "y", tone, dashed: true });
    if (part === 0) {
      items.push(ring("orbit1", r1),
        { kind: "label", id: "n1", at: P(-r1, 0), label: tex("720\\,\\text{km}", "text"), offsetPx: [-40, 0] },
        { kind: "sphere", id: "sat1", at: STAGE1, r: SAT, over: 6.37, tone: "body", look: "station", dir: tangent(ANG) },
        over(asked("a", STAGE1, inward(STAGE1), 2.9, undefined, "acc")),
        ask("ask", BADGE, "g = ?", [0, 0]));
      return items;
    }
    if (part === 5) {
      items.push(ring("orbit4", r4),
        { kind: "label", id: "n4", at: P(-r4, 0), label: tex("6900\\,\\text{km}", "text"), offsetPx: [-44, 0] },
        { kind: "sphere", id: "sat4", at: D4, r: SAT, over: 6.37, tone: "b2", look: "station", dir: tangent(ANG) },
        ask("ask", BADGE, "\\Delta E = ?", [0, 0]));
      return items;
    }
    const b = m.state(t).b, c = P(b.x, b.y), dir: V3 = (() => { const l = Math.hypot(b.vx, b.vy); return [b.vx / l, 0, -b.vy / l]; })();
    const both = part >= 2;
    items.push(...compact([
      ring("orbit2", r2),
      { kind: "label", id: "n2", at: P(r2, 0), label: tex("410\\,\\text{km}", "text"), offsetPx: [40, 0] },
      both && ring("orbit1", r1, "soft"),
      both && { kind: "label", id: "n1", at: P(-r1, 0), label: tex("720\\,\\text{km}", "text"), offsetPx: [-34, 46] },
      both && { kind: "sphere", id: "sat1", at: STAGE1, r: SAT, over: 6.37, tone: "b2", look: "station", dir: tangent(ANG) },
      { kind: "sphere", id: "sat", at: c, r: SAT, over: 6.37, tone: "body", look: "station", dir },
      part === 1 && over(asked("v", c, dir, 2.9, undefined, "vel")),
    ]));
    items.push(ask("ask", BADGE, ["", "T,\\ v = ?", "E_p\\;?", "E_k\\;?", "E\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      still: 0,
      caption: "הלוויין לא נופל ולא נעצר: הוא נופל כל הזמן סביב כדור הארץ. התאוצה שלו היא תאוצת הנפילה החופשית בגובה שלו. לאן היא מכוונת, ומה משנה אותה?",
      panel: panel(given, [{ heb: "תאוצת הנפילה החופשית בשלב הראשון (גודל וכיוון):", tex: "g = ?" }], [LEG.a]),
    },
    {
      continuous: true,
      caption: "במסלול מעגלי כוח הכבידה הוא הכוח הרדיאלי. זהירות: הרדיוס נמדד ממרכז כדור הארץ, לא מפני השטח.",
      panel: panel(given, [{ heb: "זמן המחזור בשלב השני (בשעות) והמהירות במסלול:", tex: "T,\\ v = ?" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "אנרגיה פוטנציאלית בשדה כבידה שלילית, וקרובה יותר לאפס ככל שמתרחקים. איזה מהשניים רחוק יותר?",
      panel: panel(given, [{ heb: "האנרגיה הפוטנציאלית בשלב הראשון גדולה מזו שבשלב השני: נכון, לא נכון, או אי אפשר לקבוע?" }], []),
    },
    {
      continuous: true,
      caption: "מצאו איך המהירות במסלול מעגלי תלויה ברדיוס. מסלול נמוך יותר: מהר יותר או לאט יותר?",
      panel: panel(given, [{ heb: "האנרגיה הקינטית בשלב הראשון גדולה מזו שבשלב השני: נכון, לא נכון, או אי אפשר לקבוע?" }], []),
    },
    {
      continuous: true,
      caption: "האנרגיה הכוללת היא קינטית ועוד פוטנציאלית. כתבו את שתיהן לפי הרדיוס, וחברו. האם הסכום תלוי ברדיוס?",
      panel: panel(given, [{ heb: "האנרגיה הכוללת בשלב הראשון שווה לזו שבשלב השני: נכון, לא נכון, או אי אפשר לקבוע?" }], []),
    },
    {
      still: 0,
      caption: "להשתחרר מכדור הארץ פירושו להגיע רחוק מאוד, בלי מהירות שנשארת. מה האנרגיה הכוללת שם, ומה היא עכשיו?",
      panel: panel(givenD, [{ heb: "תוספת האנרגיה המזערית כדי שהלוויין ישתחרר מהמשיכה של כדור הארץ:", tex: "\\Delta E = ?" }], []),
    },
  ],
};
