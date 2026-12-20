import { spec as base } from "../../animations/q/bagrut-2019-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, exact, tex } from "./_kit";

/**
 * 2019 q5 in 3D (batch 2), in a lab: a mass meter without a spring scale. A platform A rests on a spring (K), a body B
 * is fixed on it, and the two oscillate up and down together. Every height is the verified model's (`base.formula()`,
 * drawn with K = 39.5 N/m and A + B = 2 kg, 6 cm from equilibrium, released at rest at the top): b.x is the displacement
 * from equilibrium, up positive, so T = 2π√(m/K) ≈ 1.41 s.
 * Real sizes. The spring keeps its coil count and wire; only its pitch changes (the shared spring item). The
 * equilibrium level is a dashed line marked O (the question's own reference for ה). Velocity: B's own vector, vertical,
 * in exact proportion. In ה1–ה4 the two forces on the combined mass m (the spring's, from the platform's bottom, and the
 * weight, from the middle) are drawn in exact proportion, so the student sees how they compare above, at and below O.
 * In ד the spring itself is orange (its constant is asked). Text never moves: the moving arrows carry no labels (named in
 * the legend); the names A and B are painted on the bodies; badges are at fixed places.
 */
const k = 1;
/** The base plate's top, the equilibrium height of the platform's top, the platform's and B's sizes. */
export const BASE_Y = 0.06, EQ_Y = 0.62, PT = 0.08, PW = 0.7, SB = 0.3;
const K = 39.47841760435743, M = 2, g = 10;
const given: Row3[] = [
  { heb: "קפיץ שהקבוע שלו", tex: "K", then: "ועליו משטח A, ועל המשטח גוף B." },
  { heb: "A ו-B צמודים כל הזמן ומתנודדים יחד בתנועה הרמונית." },
  { heb: "מודדים את הזמן של 10 מחזורים, ומחשבים את זמן המחזור הממוצע", tex: "T" },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של המסה (לידה)" } as Legend3,
  Fsp: { tone: "contact", tex: "\\vec F_{sp}", heb: "הכוח של הקפיץ על המסה, מתחת למשטח" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "הכובד על המסה, מהמרכז" } as Legend3,
};
const panel = (a: Row3[], legend: Legend3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a, legend });
const mRow: Row3 = { heb: "בסעיפי ה:", tex: "m = m_A + m_B" };

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  base,
  k,
  // 0.27 m/s → 0.4 m; 20 N → 0.36 m: in proportion
  scale: { vel: 1.5, force: 0.018 },
  axis: { dir: [0, 1, 0] },
  views: {
    flat: { target: [0, 0.55, 0], dir: [0, 0, 1], span: [1.6, 1.2] },
    persp: { target: [0, 0.55, 0], dir: [0.1, 0.06, 1], span: [1.6, 1.2] },
  },
  growing: ["v"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [5, 4], rough: false },
    { kind: "box", id: "basePlate", at: [0, BASE_Y / 2, 0], size: [0.8, BASE_Y, 0.6], tone: "soft", look: "steel" },
    // the equilibrium level of the platform's top (the question's reference point O)
    { kind: "line", id: "eq", pts: [[-0.75, EQ_Y, 0.32], [0.75, EQ_Y, 0.32]], tone: "line", dashed: true },
    { kind: "label", id: "eqL", at: [-0.75, EQ_Y, 0.32], label: tex("O", "data"), offsetPx: [-14, 0] },
  ],
  frame: (mm, t, part) => {
    const b = mm.state(t).b, top = EQ_Y + b.x, cB: V3 = [0, top + SB / 2, 0];
    const items: Item[] = compact([
      { kind: "spring", id: "spring", from: [0, BASE_Y, 0], to: [0, top - PT, 0], coils: 9, radius: 0.13, wire: 0.012, tone: part === 3 ? "ask" : "soft" },
      { kind: "box", id: "A", at: [0, top - PT / 2, 0], size: [PW, PT, 0.5], tone: "b2", look: "steel", label: { tex: "A", tone: "text", onBody: true } },
      { kind: "box", id: "B", at: cB, size: [SB, SB, SB], tone: "body", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
      Math.abs(b.vx) > 1e-6 && exact(scene, "v", [0.48, top + (b.vx < 0 ? -b.vx * scene.scale.vel! : 0), 0], [0, b.vx, 0], "vel", "vel"),
    ]);
    if (part >= 4) {
      // the two forces on m = A + B: the spring's (K·compression = m·g − K·x) from the platform's bottom (its tip there, pushing up), the weight from the middle
      const F = M * g - K * b.x;
      items.push(exact(scene, "Fsp", [-0.2, top - PT - F * scene.scale.force!, 0.27], [0, F, 0], "force", "contact"));
      items.push(exact(scene, "w", [0.18, top, 0.27], [0, -M * g, 0], "force", "weight"));
    }
    const BADGE: V3 = [-0.6, 1.05, 0];
    const asks = ["10T\\;?", "m_B(T) = ?", "T < 1\\,\\text{s}\\;?", "K = ?"];
    // ה1–ה4: the diagram's number in Hebrew words (a lone "(1)" in math would read backwards in a right-to-left page)
    if (part < 4) items.push(ask("ask", BADGE, asks[part], [0, 0]));
    else items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: `תרשים ${part - 3}: איפה המסה?`, tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "המשטח והגוף עולים ויורדים יחד, שוב ושוב, באותו קצב. כשמודדים זמן ביד, יש טעות קטנה בהתחלה ובסוף. מה מרוויחים כשמודדים עשרה מחזורים?",
      panel: panel([{ heb: "היתרון במדידה של עשרה מחזורים לעומת מחזור אחד" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "ככל שהמסה על הקפיץ גדולה יותר, התנודה איטית יותר. זה מה שהופך את המתקן למאזניים: מודדים זמן, ומקבלים מסה.",
      panel: panel([{ heb: "המסה של B כפונקציה של זמן המחזור:", tex: "m_B(T) = ?" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "מה מתנודד על הקפיץ בכל מדידה, גם כשהגוף B קל מאוד? חשבו מה זה אומר על זמן המחזור הכי קצר במתקן הזה.",
      panel: panel([{ heb: "למה אי אפשר למדוד במערכת הזו זמן מחזור קטן משנייה?" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "הקפיץ הכתום הוא מה שמחפשים: כמה הוא קשיח. המסה של המשטח ידועה, והגרף שבשאלה נותן זמן מחזור לכל מסה של B.",
      panel: panel([{ heb: "קבוע הקפיץ:", tex: "K = ?" }], [LEG.v], [{ heb: "מסת המשטח:", tex: "m_A = 1\\,\\text{kg}" }]),
    },
    {
      continuous: true,
      caption: "שני החצים על המסה: הכוח של הקפיץ והכובד. עקבו מתי החץ של הקפיץ ארוך יותר, מתי קצר יותר, ומתי הם שווים. השוו לתרשים (1) שבשאלה.",
      panel: panel([{ heb: "בתרשים (1): איפה המסה ביחס לנקודת שיווי המשקל?" }], [LEG.v, LEG.Fsp, LEG.w], [mRow]),
    },
    {
      continuous: true,
      caption: "אותה תנודה ואותם שני כוחות. הפעם השוו לתרשים (2): מה היחס בין שני החצים בו, ואיפה בתנועה רואים את אותו היחס?",
      panel: panel([{ heb: "בתרשים (2): איפה המסה ביחס לנקודת שיווי המשקל?" }], [LEG.v, LEG.Fsp, LEG.w], [mRow]),
    },
    {
      continuous: true,
      caption: "תרשים (3). חפשו בהנפשה את הרגע שבו שני החצים נראים כמו בתרשים, ובדקו איפה המשטח ביחס לקו המקווקו O.",
      panel: panel([{ heb: "בתרשים (3): איפה המסה ביחס לנקודת שיווי המשקל?" }], [LEG.v, LEG.Fsp, LEG.w], [mRow]),
    },
    {
      continuous: true,
      caption: "והתרשים האחרון, (4). אם הכוח של הקפיץ והכובד באותו גודל, מה זה אומר על הכוח השקול? ואם לא, לאיזה כיוון הוא?",
      panel: panel([{ heb: "בתרשים (4): איפה המסה ביחס לנקודת שיווי המשקל?" }], [LEG.v, LEG.Fsp, LEG.w], [mRow]),
    },
  ],
};
