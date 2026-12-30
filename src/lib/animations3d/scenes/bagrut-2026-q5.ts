import { spec as base } from "../../animations/q/bagrut-2026-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { impact, asked, ask, compact, exact, tex } from "./_kit";

/**
 * 2026 q5 in 3D (batch 3): a body M on a smooth floor, tied by a string of length L to the wall, seen from above as in
 * the question. A bullet hits its center at right angles to the string and sticks; then the body with the bullet goes
 * around the tie point for a quarter turn, until it would reach the wall. Two verified stories (`base.formula()`,
 * joined on one clock as in 2D): "c" the very short hit (א, ב, played very slowly), "s" the circle (ג, ד, ה).
 * The question gives only letters, so the model's numbers (the first case: M = 1 kg, m = 0.02 kg, v = 100 m/s, L = 1 m)
 * shape the drawing and are never printed. The floor is the plane y = 0; the 2D figure's (x, y) is (x, −z) here, the
 * tie point on the wall at (0, 1) in 2D. The camera looks down on the floor, as the question's figure does (`plan`).
 * Rule 2 (documented enlargement): a real bullet is about 2 cm long, too small to see, so it is drawn 5 cm long (its
 * center is the model's); the body is the model's 16 cm.
 * Arrows: the common speed is asked (ב), so the body's velocity has the exact direction and a fixed length; the
 * bullet's speed is data (in proportion). The tension is asked (ג): its arrow along the string has a fixed length, and
 * the string flashes. Only one case moves (the model's); the panel lists all three. Text never moves: the arrows
 * carry no labels (the legend names them), the name M is painted on the body, every badge has a fixed place.
 */
const k = 1, L = 1;
export const SIZE = 0.16, BULLET = 0.05;
/** The 2D figure's floor (x, y) in 3D: x stays, y goes into the picture (−z). */
const F = (x: number, y: number, up = 0): V3 => [x, up, -y];
const TIE = F(0, L);
/** The body's center in the circle: the 2D spin's center is the tie point (0, L), its start (0, 0). */
export const circleAt = (bx: number, by: number): V3 => F(by, L - bx, SIZE / 2);

const cases: Row3[] = [
  { heb: "בכל המקרים מסת הגוף", tex: "M", then: "ואורך החוט L." },
  { heb: "המקרה הראשון: הקליע", tex: "m,\\ v" },
  { heb: "המקרה השני: הקליע", tex: "2m,\\ 0.5v" },
  { heb: "המקרה השלישי: הקליע", tex: "0.5m,\\ 2v" },
];
const given: Row3[] = [
  { heb: "רצפה אופקית חלקה, במבט מלמעלה. הקליע פוגע במרכז הגוף, ניצב לחוט, ונתקע בו." },
  ...cases,
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הקליע (המקרה הראשון)" } as Legend3,
  u: { tone: "vel", tex: "\\vec u", heb: "המהירות של הגוף והקליע (האורך לא מראה את הגודל)" } as Legend3,
  T: { tone: "contact", tex: "\\vec T", heb: "המתיחות בחוט (האורך לא מראה את הגודל)" } as Legend3,
  u0: { tone: "line", tex: "\\vec u_0", heb: "המהירות מיד אחרי ההתנגשות, בנקודת ההתחלה" } as Legend3,
};
const panel = (q: Row3[], legend: Legend3[]): Panel3 => ({ given, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 100 m/s → 0.3 m: the bullet's velocity in proportion
  scale: { vel: 0.003 },
  plan: true,
  views: {
    flat: { target: [0.25, 0, -0.5], dir: [0, 1, 0.002], span: [2.2, 1.9] },
    persp: { target: [0.25, 0, -0.5], dir: [0, 1, 0.55], span: [2.2, 1.9] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0.3, -0.4], size: [5, 4], rough: false },
    // the wall, along the line through the tie point
    { kind: "box", id: "wall", at: [0.3, 0.15, -L - 0.04], size: [2.6, 0.3, 0.08], tone: "soft", look: "steel" },
    { kind: "sphere", id: "tie", at: [TIE[0], 0.08, TIE[2] + 0.01], r: 0.02, tone: "line" },
  ],
  frame: (m, t, part) => {
    const items: Item[] = [];
    if (part <= 1) {
      // the hit: the bullet along +x toward the body's center, then stuck inside it
      const s = m.state(t), a = s["c:a"], b = s["c:b"], c = F(b.x, 0, SIZE / 2);
      items.push(
        { kind: "line", id: "string", pts: [[c[0], 0.08, c[2] - SIZE / 2], [TIE[0], 0.08, TIE[2]]], tone: "soft", width: 2 },
        { kind: "box", id: "M", at: c, size: [SIZE, SIZE, SIZE], tone: "body", look: "wood", label: { tex: "M", tone: "text", onBody: true } },
      );
      const inside = a.x + BULLET / 2 > b.x - SIZE / 2 + BULLET;
      if (!inside) items.push({ kind: "box", id: "bullet", at: F(a.x, 0, SIZE / 2), size: [BULLET, 0.012, 0.012], tone: "b2", look: "steel" });
      if (t < m.events["c:stick"] - 1e-9) items.push(exact(scene, "v", F(a.x + BULLET / 2, 0, SIZE + 0.04), [a.vx, 0, 0], "vel", "vel"));
      else items.push(asked("u", F(b.x, 0, SIZE + 0.04), [1, 0, 0], 0.26, undefined, "vel"));
      const boom = impact(scene, m, part, "boom", F(b.x - SIZE / 2, 0, SIZE + 0.01), t, m.events["c:hit"], 0.17);
      if (boom) items.push(boom);
      items.push(part === 0 ? ask("askE", F(0.6, 0.45, 0.3), "E\\;?", [0, 0]) : ask("askU", F(0.6, 0.45, 0.3), "u = ?", [0, 0]));
      return items;
    }
    const b = m.state(t)["s:b"], c = circleAt(b.x, b.y), tension = part === 2 || part === 3;
    const vel: V3 = [b.vy, 0, b.vx]; // the 2D figure's velocity (b.vy, −b.vx) in 3D
    const sp = Math.hypot(b.vx, b.vy);
    items.push(...compact([
      { kind: "line", id: "string", pts: [[c[0], 0.08, c[2]], [TIE[0], 0.08, TIE[2]]], tone: tension ? "force" : "soft", width: 2, pulse: tension },
      { kind: "box", id: "M", at: c, size: [SIZE, SIZE, SIZE], tone: "body", look: "wood", label: { tex: "M", tone: "text", onBody: true } },
      sp > 1e-9 && asked("u", [c[0], SIZE + 0.04, c[2]], [vel[0] / sp, 0, vel[2] / sp], 0.26, undefined, "vel"),
      // the tension: from the body along the string, toward the tie point (asked: a fixed length)
      tension && asked("T", [c[0], 0.08, c[2]], [(TIE[0] - c[0]) / L, 0, (TIE[2] - c[2]) / L], 0.22, undefined, "contact"),
      // ה: the velocity right after the hit, still at the starting point, to compare directions
      part === 4 && { kind: "arrow", id: "u0", from: [0, SIZE + 0.04, 0], vec: [0.26, 0, 0], tone: "line", fixed: true },
    ]));
    const BADGE = F(-0.45, 0.5, 0.3);
    if (part === 2) items.push(ask("askT", BADGE, "T = ?", [0, 0]));
    if (part === 3) items.push(ask("askMax", BADGE, "T_{max}\\;?", [0, 0]));
    if (part === 4) items.push(ask("askP", BADGE, "\\vec p\\;?", [0, 0]));
    // the string's length, still, from the start to the tie point
    if (part >= 2) items.push({ kind: "dim", id: "L", from: F(-0.22, 0, 0.01), to: F(-0.22, L, 0.01), text: "L", tone: "data" });
    return items;
  },
  parts: [
    {
      caption: "הקליע נתקע בתוך הגוף, ולא קופץ ממנו. בהתנגשות כזאת חלק מהאנרגיה הקינטית הופך לחום ולעיוות. כמה אנרגיה נשארת בתנועה?",
      panel: panel([{ heb: "האם במקרה הראשון האנרגיה המכנית נשמרה בהתנגשות?" }], [LEG.v, LEG.u]),
    },
    {
      caption: "ההתנגשות קצרה מאוד, אז בזמן שלה החוט עוד לא מספיק להשפיע. כתבו תנע לפני ותנע אחרי, ובצעו את אותו חישוב לכל אחד מהמקרים.",
      panel: panel([{ heb: "המהירות המשותפת מיד אחרי ההתנגשות, בכל מקרה:", tex: "u_1,\\ u_2,\\ u_3 = ?" }], [LEG.v, LEG.u]),
    },
    {
      continuous: true,
      caption: "על הרצפה החלקה רק החוט מושך את הגוף אל נקודת הקשירה. הכוח הזה הוא בדיוק הכוח הרדיאלי של התנועה המעגלית.",
      panel: panel([{ heb: "המתיחות בחוט בתנועה המעגלית, בכל מקרה:", tex: "T_1,\\ T_2,\\ T_3 = ?" }], [LEG.u, LEG.T]),
    },
    {
      continuous: true,
      caption: "בשלושת המקרים המונה של המתיחות זהה. אז מה קובע איזה מקרה מותח את החוט הכי הרבה? הסתכלו על המכנה.",
      panel: panel([{ heb: "באיזה מקרה הסיכוי הגבוה ביותר שהחוט ייקרע?" }], [LEG.u, LEG.T]),
    },
    {
      continuous: true,
      caption: "תנע הוא וקטור. השוו את חץ המהירות בסוף רבע הסיבוב לחץ האפור בנקודת ההתחלה: האם רק הגודל קובע, או גם הכיוון?",
      panel: panel([{ heb: "האם ברבע סיבוב, לפני הפגיעה בקיר, התנע נשמר?" }], [LEG.u, LEG.u0]),
    },
  ],
};
