import { spec as base } from "../../animations/q/bagrut-2024-q5";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, tex, moving } from "./_kit";

/**
 * 2024 q5 in 3D (batch 5): a 2 kg crate on a rough workshop floor, pulled to the right by a horizontal force F whose
 * size follows the question's graph (5 N up to x = 3 m, then rising in a straight line to 15 N at A, x = 5 m, where it
 * stops); friction alone then stops the crate at B. Every place is the verified model's (`base.formula()`): the crate's
 * middle is the model's x.
 * Rule 2 (documented enlargement): the crate is drawn 70 cm across (the question gives no size), so it reads in the
 * picture of the whole 9 m floor; its middle is the model's point.
 * ה is outside the verified model (a slanted pull lowers the normal force and so the friction: the model only knows the
 * horizontal pull), so it is a still picture at the start: the crate at x₀ with the slanted pull F₁. Its angle α is not
 * given; the arrow is drawn at the question's sketch angle, with a fixed length (its size is not known).
 * Arrows: the pull F is data (the graph): in proportion, at the crate's front, only while it acts. Friction (4 N, from
 * μ, m and g) is data too: in proportion, at the bottom, against the motion. The speed at A is asked (ג), so the velocity
 * has a fixed length in every part. Text never moves: the arrows carry no labels (the legend names them), the name is
 * painted on the crate, the pins x₀ and A stand still, and every badge stands still.
 */
const k = 1, S = 0.7, XA = 5, ANG = (28 * Math.PI) / 180;
export const crateAt = (x: number): V3 => [x, S / 2, 0];
const MODEL = base.formula();
const F = (x: number) => (x < 3 ? 5 : x <= 5 ? 5 + 5 * (x - 3) : 0);

const GRAPH: Graph3 = {
  // the cursor follows the crate's place (the model's x), not the time
  x: { label: "x\\,(\\text{m})", max: 6, ticks: [3, 5], at: (t) => Math.min(MODEL.state(t).b.x, 6) },
  y: { label: "F\\,(\\text{N})", min: 0, max: 17, ticks: [5, 15] },
  lines: [{ pts: [[0, 5], [3, 5], [5, 15]], tone: "force" }],
  title: "תרשים ב בשאלה:",
};
const given: Row3[] = [
  { heb: "משטח אופקי מחוספס:", tex: "m = 2\\,\\text{kg},\\ \\mu = 0.2" },
  { heb: "הכוח F ימינה, לפי הגרף, עד הנקודה", tex: "x_A = 5\\,\\text{m}", then: "ושם הוא מפסיק." },
];
const givenD: Row3[] = [...given, { heb: "מ-A הגוף ממשיך עד שהוא נעצר בנקודה B." }];
const givenE: Row3[] = [{ heb: "משטח אופקי מחוספס:", tex: "m = 2\\,\\text{kg},\\ \\mu = 0.2" }, { heb: "מקרה אחר: הכוח", tex: "F_1", then: "נוטה כלפי מעלה בזווית" }, { tex: "\\alpha", then: "והגרף מתאר את הרכיב האופקי שלו." }, { heb: "מ-A הגוף ממשיך עד שהוא נעצר בנקודה C." }];
const LEG: Legend3[] = [
  { tone: "force", tex: "\\vec F", heb: "הכוח שמושך את הגוף (עד A)" },
  { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" },
];
const LEG_f: Legend3[] = [...LEG, { tone: "contact", tex: "\\vec f_k", heb: "כוח החיכוך, נגד התנועה" }];
/** ב asks about the friction alone (owner, 2026-12-28): it stands out in crimson, without F. */
const LEG_W: Legend3[] = [{ tone: "force", tex: "\\vec f_k", heb: "כוח החיכוך, נגד התנועה" }, { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף" }];
const LEG_E: Legend3[] = [{ tone: "force", tex: "\\vec F_1", heb: "הכוח הנטוי (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend, graph: GRAPH });

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  fx: { room: true, beams: true },
  base,
  k,
  // 15 N → 1.2 m: the forces in proportion
  scale: { force: 0.08 },
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [4.5, 0.6, 0], dir: [0, 0, 1], span: [10.5, 2.4] },
    persp: { target: [4.5, 0.6, 0], dir: [0.12, 0.12, 1], span: [10.5, 2.4] },
  },
  // the question's graph prints 3 and 5 on its place axis and 5 and 15 on its force axis
  allowNumbers: ["3"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [4.5, 0], size: [16, 6], rough: true },
    { kind: "pin", id: "x0", at: [0, 0, 0.5], h: 0.22, tone: "data", label: tex("x_0 = 0", "data") },
    { kind: "pin", id: "A", at: [XA, 0, 0.5], h: 0.22, tone: "data", label: tex("A", "data") },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, C = crateAt(b.x), pulling = part < 4 && t < m.events.A - 1e-9;
    const items: Item[] = compact([
      { kind: "box", id: "crate", at: C, size: [S, S, S], tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      part !== 1 && pulling && exact(scene, "F", [C[0] + S / 2, C[1], 0], [F(b.x), 0, 0], "force", "force"),
      part === 4 && asked("F1", [C[0] + S / 2, C[1] + 0.05, 0], [Math.cos(ANG), Math.sin(ANG), 0], 1.0, undefined, "force"),
      (part === 1 || part === 3) && b.vx > 1e-9 && exact(scene, "f", [C[0], 0.02, S / 2 + 0.02], [-4, 0, 0], "force", part === 1 ? "force" : "contact"),
      b.vx > 1e-9 && moving(scene, m, part, ["b"], "v", [C[0], S + 0.25, 0], [b.vx, 0, 0], 1.0),
    ]);
    const BADGE: V3 = [4.5, 1.9, 0];
    const show = part === 2 ? t >= m.events.A - 1e-9 : part === 3 ? t >= m.events.B - 1e-9 : true;
    const Q = ["W_F = ?", "W_f = ?", "v_A = ?", "x_B = ?", "x_C \\;?\\; x_B"];
    if (show) items.push(ask("ask", BADGE, Q[part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "השטח מתחת לגרף של כוח לפי מקום הוא כוח כפול מרחק. איך קוראים לגודל הזה? חלקו את השטח לצורות פשוטות: מלבן, ועוד צורה מעליו.",
      panel: panel(given, [{ heb: "מה מבטא השטח מתחת לגרף, וכמה הוא?" }]),
    },
    {
      stress: "חיכוך",
      caption: "החיכוך הקינטי קבוע לכל אורך הדרך, כי הכוח הנורמלי לא משתנה. הוא תמיד נגד התנועה: מה הסימן של העבודה שלו?",
      panel: panel(given, [{ heb: "העבודה של כוח החיכוך מההתחלה עד A:", tex: "W_f = ?" }], LEG_W),
    },
    {
      caption: "הגוף יצא ממנוחה. העבודה של כל הכוחות יחד שווה לשינוי באנרגיה הקינטית שלו. מה כבר חישבתם בשני הסעיפים הקודמים?",
      panel: panel(given, [{ heb: "המהירות של הגוף ב-A:", tex: "v_A = ?" }]),
    },
    {
      caption: "אחרי A הכוח F נעלם, ונשאר רק החיכוך. הוא לוקח את כל האנרגיה הקינטית שהייתה לגוף ב-A. כמה מטרים זה לוקח?",
      panel: panel(givenD, [{ heb: "השיעור של הנקודה B:", tex: "x_B = ?" }], LEG_f),
    },
    {
      still: 0,
      caption: "המשיכה הנטויה גם מרימה את הגוף קצת. מה זה עושה לכוח שהמשטח מפעיל עליו, ולכן לחיכוך? ומה קורה אחרי A, כשהכוח כבר לא פועל?",
      panel: panel(givenE, [{ heb: "איזה ביטוי נכון: מקום C לעומת מקום B?" }], LEG_E),
    },
  ],
};
