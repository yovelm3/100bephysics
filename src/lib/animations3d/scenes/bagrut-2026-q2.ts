import { spec as base } from "../../animations/q/bagrut-2026-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, exact, measure, relevantOnly } from "./_kit";

/**
 * 2026 q2 in 3D (batch 3): the students' Atwood machine in a school lab: a pulley hangs from a steel beam under the
 * ceiling, a string over it, m₁ on the left and m₂ on the right, released from rest. Every place is the verified
 * model's (`base.formula()`: a = 2 m/s², so m₁ goes down 1 m in the first second, ד), m₁ down and m₂ up.
 * Rule 2 (documented enlargement): the crates are 30 cm cubes and the pulley 40 cm across, so the painted names read
 * on a phone in the picture of the whole 2.8 m stand. The two crates are drawn the same size, as in the 2D figure, so that the picture never gives the ratio of the masses
 * (asked in ד). The string runs from each crate's top straight up to the pulley's rim and over its groove, and the
 * pulley turns with the string.
 * Arrows: א asks to draw the forces, so no force arrow is drawn anywhere (the question asks about the acceleration, not
 * a force size); the velocities are known (not asked) and grow in exact proportion from each crate, from ג on (only the
 * arrows a part is about). The acceleration is asked (ג), so it is never drawn. ה asks why both accelerations are equal:
 * the string, whose length never changes, flashes. Text never moves: the names are painted on the crates, the arrows
 * carry no labels (the legend names them), and every badge and measure stands still.
 */
const k = 1;
const PX = 0, PY = 2.65, RP = 0.2, S = 0.3;
const X1 = PX - RP, X2 = PX + RP;
/** The crates' centers: the model's places (m₁ starts 1.75 m high, m₂ 0.75 m), up positive. */
export const m1Center = (y: number): V3 => [X1, 1.75 + y, 0];
export const m2Center = (y: number): V3 => [X2, 0.75 + y, 0];

const given: Row3[] = [
  { heb: "גלגלת קשורה לתקרה, חוט כרוך סביבה, ובקצותיו המסות", tex: "m_1,\\ m_2" },
  { heb: "נתון:", tex: "m_1 > m_2" },
  { heb: "אורך החוט קבוע. בלי חיכוך, בלי התנגדות אוויר, הגלגלת והחוט חסרי מסה." },
];
const givenD: Row3[] = [...given, { heb: "ממנוחה, בשנייה הראשונה", tex: "m_1", then: "עוברת מרחק של 1 m." }];
const LEG: Legend3[] = [
  { tone: "vel", tex: "\\vec v_1,\\ \\vec v_2", heb: "המהירויות של שתי המסות" },
];
const panel = (gv: Row3[], asked: Row3[], legend: Legend3[] = LEG): Panel3 => ({ given: gv, asked, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 2.4 m/s → 0.36 m: the velocities in proportion
  scale: { vel: 0.15 },
  views: {
    flat: { target: [0, 1.6, 0], dir: [0, 0, 1], span: [1.4, 2.6] },
    persp: { target: [0, 1.6, 0], dir: [0.1, 0.05, 1], span: [1.4, 2.6] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [5, 4], rough: false },
    { kind: "box", id: "beam", at: [0, 3.03, -0.05], size: [1.2, 0.08, 0.16], tone: "soft", look: "steel" },
    { kind: "box", id: "hanger", at: [PX, (2.99 + PY) / 2, 0], size: [0.03, 2.99 - PY, 0.03], tone: "soft", look: "steel" },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), y1 = s.b1.y, y2 = s.b2.y;
    const c1 = m1Center(y1), c2 = m2Center(y2);
    const rope = part === 5;
    // the string over the pulley's groove: the top half of the rim, then down to each crate's top
    const arc: V3[] = Array.from({ length: 17 }, (_, i) => { const a = Math.PI - (Math.PI * i) / 16; return [PX + RP * Math.cos(a), PY + RP * Math.sin(a), 0]; });
    const items: Item[] = compact([
      { kind: "pulley", id: "pulley", at: [PX, PY, 0], r: RP, angle: -y1 / RP },
      { kind: "line", id: "string", pts: [[X1, c1[1] + S / 2, 0], ...arc, [X2, c2[1] + S / 2, 0]], tone: rope ? "force" : "soft", width: 3, pulse: rope },
      { kind: "box", id: "m1", at: c1, size: [S, S, S], tone: "body", look: "crate", label: { tex: "m_1", tone: "text", onBody: true } },
      { kind: "box", id: "m2", at: c2, size: [S, S, S], tone: "b2", look: "crate", label: { tex: "m_2", tone: "text", onBody: true } },
      // the velocities: from the outer side of each crate, along its motion, in exact proportion
      Math.abs(s.b1.vy) > 1e-6 && exact(scene, "v1", [X1 - S / 2 - 0.06, c1[1], 0], [0, s.b1.vy, 0], "vel", "vel"),
      Math.abs(s.b2.vy) > 1e-6 && exact(scene, "v2", [X2 + S / 2 + 0.06, c2[1], 0], [0, s.b2.vy, 0], "vel", "vel"),
    ]);
    const BADGE: V3 = [0.7, 2.4, 0];
    if (part === 0) items.push(ask("askF", BADGE, "\\Sigma \\vec F\\;?", [0, 0]));
    if (part === 1) items.push(ask("askI", BADGE, "a = \\frac{m_1}{m_2}\\,g\\;?", [0, 0]));
    if (part === 2) items.push(ask("askII", BADGE, "a = \\frac{m_1}{m_2^2}\\,g\\;?", [0, 0]));
    if (part === 3) items.push(ask("askA", BADGE, "a = ?", [0, 0]));
    if (part === 4) {
      // m₁'s first second, once it is over: from its start to its place at 1 s
      if (t >= m.events.oneSec - 1e-9) items.push(...measure("d1", [X1 - 0.35, 1.75, 0], [X1 - 0.35, 0.75, 0], "1\\,\\text{m}", [-30, 0]));
      items.push(ask("askR", BADGE, "\\frac{m_1}{m_2} = ?", [0, 0]));
    }
    if (part === 5) items.push(ask("askE", BADGE, "a_1 = a_2\\;?", [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "על כל מסה פועלים רק כוחות של מי שנוגע בה, ועוד כוח אחד שפועל תמיד מרחוק. מי נוגע בכל מסה? רק החוט.",
      panel: panel(given, [{ heb: "הכוחות על כל מסה: שם הכוח ומי מפעיל אותו" }], []),
    },
    {
      continuous: true,
      caption: "בדקו את הביטוי בעזרת קצה: כש-m₁ הרבה יותר גדולה, האם התאוצה יכולה להיות יותר מנפילה חופשית? מה מושך את המערכת, ומה מאט אותה?",
      panel: panel(given, [{ heb: "על בסיס איזו טענה פיזיקלית פוסלים את ביטוי (i)?" }], []),
    },
    {
      continuous: true,
      caption: "לפני כל חישוב, בדיקת יחידות: מה היחידה של צד שמאל, ומה יוצא בצד ימין כשמחלקים קילוגרם בקילוגרם בריבוע?",
      panel: panel(given, [{ heb: "על בסיס איזו טענה פיזיקלית פוסלים את ביטוי (ii)?" }], []),
    },
    {
      continuous: true,
      caption: "כתבו את החוק השני לכל מסה לחוד, כל אחת עם הכיוון החיובי שלה, בכיוון שבו היא זזה. המתיחות זהה בשני צדי החוט, ואז מחברים את המשוואות.",
      panel: panel(given, [{ heb: "תאוצת המערכת, לפי", tex: "m_1,\\ m_2", then: "וקבועים פיזיקליים" }]),
    },
    {
      caption: "המסה יוצאת ממנוחה ותאוצתה קבועה, אז מהמרחק והזמן אפשר למצוא את התאוצה. אחר כך הביטוי מסעיף ג מקשר אותה ליחס בין המסות.",
      panel: panel(givenD, [{ heb: "היחס בין המסות:", tex: "\\frac{m_1}{m_2} = ?" }]),
    },
    {
      continuous: true,
      caption: "עקבו אחרי החוט המהבהב: כש-m₁ יורדת סנטימטר, כמה חוט עובר מעל הגלגלת, וכמה עולה m₂? חשבו מה זה אומר על המהירויות בכל רגע.",
      panel: panel(given, [{ heb: "למה גודל התאוצה של שתי המסות שווה?" }]),
    },
  ],
};

// only the arrows each part is about (owner, 2026-12-21): the force and expression parts show no velocity
relevantOnly(scene, { 0: ["v1", "v2"], 1: ["v1", "v2"], 2: ["v1", "v2"] });
