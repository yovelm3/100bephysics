import { spec as base } from "../../animations/q/bagrut-2010-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, measure, tex } from "./_kit";

/**
 * 2010 q2 in 3D (batch 10), in a lab: a bead going round in a level circle inside a smooth glass cone that stands on its
 * tip. The verified model (`base.formula()`): α = 30°, H = 20 cm (the data of ה), a circle of radius H·tan α; the
 * circle's height above the tip is H. The model's (x, y) plane is level: world (x, −z), counterclockwise from above.
 * The bead's middle is half a bead inside the wall from the model's point, so it touches the glass. The cone's own height
 * is 26 cm. One scale (k = 10 per metre); the bead is drawn 2.2 cm across so it is seen on a phone.
 * Arrows: א and ב ask for the forces: none. ג, ה1: the two forces the student has already found (weight and the normal
 * force, square to the wall), fixed length. The speed is given in letters or asked: fixed length, along the circle.
 * ד: the bead loses energy: only its circle and H are shown, no lower circle. Text never moves.
 */
const k = 10, al = Math.PI / 6, H = 0.2, HC = 0.26, RB = 0.011, Y0 = 0.6;
/** The bead's middle: the model's point on the wall, moved half a bead inward along the wall's normal. */
export const beadAt = (x: number, y: number): V3 => {
  const r = Math.hypot(x, y), s = (r - RB * Math.cos(al)) / r;
  return [x * s * k, Y0 + (H + RB * Math.sin(al)) * k, -y * s * k];
};
const VIEW = { target: [0, Y0 + 0.13 * k, 0] as V3, dir: [0, 0.11, 1] as V3, span: [4.4, 3.6] as [number, number] };
const VIEWS = { flat: { ...VIEW, dir: [0, 0, 1] as V3 }, persp: VIEW };

const given: Row3[] = [
  { heb: "חרוז קטן נע במעגל אופקי בתוך חרוט חלק." },
  { heb: "גודל המהירות קבוע. זווית הפתיחה של החרוט:", tex: "2\\alpha" },
];
const givenE: Row3[] = [...given, { heb: "הפעם:", tex: "\\alpha = 30^\\circ,\\ H = 20\\,\\text{cm}" }];
const V: Legend3 = { tone: "vel", tex: "\\vec V", heb: "המהירות של החרוז, משיקה למעגל (האורך לא מראה את הגודל)" };
const F: Legend3[] = [{ tone: "weight", tex: "m\\vec g", heb: "הכובד (האורך לא מראה את הגודל)" }, { tone: "contact", tex: "\\vec N", heb: "הכוח של דופן החרוט, ניצב לדופן (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [V]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  // a level view from the front, a little above the circle: from its own height the circle would be a line
  follow: false,
  views: VIEWS,
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [12, 9], rough: false },
    { kind: "disc", id: "stand", at: [0, Y0 + 0.02, 0], r: 0.28, h: Y0 + 0.02, look: "weight" },
    { kind: "cone", id: "cone", at: [0, Y0, 0], r: HC * Math.tan(al) * k, h: HC * k },
    { kind: "line", id: "axis", pts: [[0, Y0, 0], [0, Y0 + HC * k * 1.05, 0]], tone: "data", dashed: true },
    { kind: "ring", id: "path", center: [0, Y0 + H * k, 0], r: H * Math.tan(al) * k, normal: "y", tone: "line", dashed: true },
    ...[-1, 1].map((s): Item => ({ kind: "label", id: `alpha${s}`, at: [s * 0.2, Y0 + 0.72, 0], label: tex("\\alpha", "data"), offsetPx: [0, 0] })),
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, r = Math.hypot(b.x, b.y), C = beadAt(b.x, b.y), inward: V3 = [-b.x / r, 0, b.y / r], forces = part === 2 || part === 4;
    const items: Item[] = compact([
      { kind: "sphere", id: "bead", at: C, r: RB * k, tone: "paint" },
      asked("v", C, [b.vx, 0, -b.vy], 0.75, undefined, "vel"),
      forces && asked("w", C, [0, -1, 0], 0.7, undefined, "weight"),
      forces && asked("N", C, [inward[0] * Math.cos(al), Math.sin(al), inward[2] * Math.cos(al)], 0.7, undefined, "contact"),
    ]);
    const xH = 1.8, BADGE: V3 = [-1.35, Y0 + 3.0, 0];
    if (part === 2) items.push(...measure("H", [xH, Y0, 0], [xH, Y0 + H * k, 0], "H = ?", [26, 0]));
    else items.push({ kind: "dim", id: "H", from: [xH, Y0, 0], to: [xH, Y0 + H * k, 0], text: part >= 4 ? "20\\,\\text{cm}" : "H" });
    items.push({ kind: "line", id: "level", pts: [[H * Math.tan(al) * k, Y0 + H * k, 0], [xH, Y0 + H * k, 0]], tone: "soft", dashed: true });
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    if (part === 0) lab("אילו כוחות על החרוז?");
    if (part === 1) lab("משוואה לכל ציר");
    if (part === 2) items.push(ask("ask", BADGE, "H(V) = ?", [0, 0]));
    if (part === 3) lab("פחות אנרגיה: למה H קטן?");
    if (part === 4) items.push(ask("ask", BADGE, "V = ?", [0, 0]));
    if (part === 5) items.push(ask("ask", BADGE, "T = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "החרוט חלק, אז אין חיכוך. מי נוגע בחרוז? זכרו שמשטח חלק דוחף תמיד בניצב לעצמו, גם כשהוא נטוי.",
      panel: panel(given, [{ heb: "כל הכוחות על החרוז, השם של כל כוח ומי מפעיל אותו." }]),
    },
    {
      caption: "המעגל אופקי: החרוז לא עולה ולא יורד, אבל כל הזמן פונה אל המרכז. באיזה ציר הכוחות מתאזנים, ובאיזה לא?",
      panel: panel(given, [{ heb: "שתי המשוואות לפי חוקי ניוטון: בכיוון הרדיאלי ובכיוון האנכי." }]),
    },
    {
      caption: "חלקו משוואה אחת בשנייה, ושני גדלים ייעלמו. אחר כך השתמשו בצורה של החרוט: איך הרדיוס קשור לגובה?",
      panel: panel(given, [{ heb: "הגובה של מישור התנועה, בעזרת", tex: "V", then: ":" }, { tex: "H = ?" }], [V, ...F]),
    },
    {
      caption: "בסעיף הקודם מצאתם איך הגובה קשור למהירות. אם האנרגיה הקינטית קטנה, מה קורה למהירות, ולכן גם לגובה?",
      panel: panel(given, [{ heb: "הראו שכשהחרוז מאבד אנרגיה קינטית, מישור התנועה יורד." }]),
    },
    {
      caption: "אותו קשר בין גובה למהירות, הפעם עם מספרים. שימו לב ליחידות של הגובה. האם הזווית משנה כאן?",
      panel: panel(givenE, [{ heb: "המהירות הקווית של החרוז:", tex: "V = ?" }], [V, ...F]),
    },
    {
      caption: "זמן המחזור הוא היקף המעגל חלקי המהירות. את הרדיוס של המעגל מוצאים מהגובה ומהזווית של החרוט.",
      panel: panel(givenE, [{ heb: "זמן המחזור של התנועה:", tex: "T = ?" }]),
    },
  ],
};
