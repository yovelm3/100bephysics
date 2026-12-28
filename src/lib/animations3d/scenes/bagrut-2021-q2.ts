import { spec as base } from "../../animations/q/bagrut-2021-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, tex, moving } from "./_kit";

/**
 * 2021 q2 in 3D (batch 8), in a lab: a pulley hangs from the ceiling on string S₂; string S₁ runs over it to A (3 kg) and
 * B (2 kg). B stands on the floor without pressing on it; A is held 1 m up (the height is not given and does not
 * matter; the model's). Released, A goes down and B up at 2 m/s² until A reaches the floor (the verified story,
 * `base.formula()`). The model's point of each body is the middle of its bottom face, as in 2D: B's bottom is on the
 * floor at the start, A's when it lands. The pulley turns with the string.
 * Rule 2: the crates are drawn 24 cm (A) and 20 cm (B), the pulley 50 cm across, so the strands hang straight down at the
 * model's x = ±0.25 m; the question gives no sizes.
 * Arrows: the acceleration is asked (ד, ה), so the velocities have a fixed length; in the parts on the forces (א1, א2)
 * and on comparing them (ג2, ג3) no force is drawn, since the arrows would be the answer. Where the tension is asked
 * (ב and ו: S₂; ג3: S₁) the string itself flashes. א1 to ב are at rest: still pictures. Text never moves: the arrows carry
 * no label (the legend names them), the names are painted on the crates, the strings' names and the badges stand still.
 */
const k = 1, XA = 0.25, XB = -0.25, SA = 0.24, SB = 0.2, YP = 2.2, RP = 0.25, CEIL = 2.5;
/** The middles of the crates: the model's bottom points, half a crate up. */
export const aAt = (y: number): V3 => [XA, y + SA / 2, 0];
export const bAt = (y: number): V3 => [XB, y + SB / 2, 0];

const given: Row3[] = [
  { heb: "A ו-B מחוברים בחוט", tex: "S_1", then: "שעובר על גלגלת." },
  { heb: "הגלגלת מחוברת לתקרה בחוט", tex: "S_2", then: "." },
  { heb: "A מוחזק, והמערכת במנוחה. B צמוד לרצפה ולא מפעיל עליה כוח." },
  { tex: "m_A > m_B", then: ". המסות של החוטים והגלגלת, החיכוך והתנגדות האוויר זניחים." },
];
const givenC: Row3[] = [...given, { heb: "משחררים את A. התייחסו לזמן מהשחרור ועד רגע לפני ש-A פוגע ברצפה." }];
const givenE: Row3[] = [...givenC, { tex: "m_A = 3\\,\\text{kg},\\ m_B = 2\\,\\text{kg}" }];
const LEG_V: Legend3 = { tone: "vel", tex: "\\vec v_A,\\ \\vec v_B", heb: "המהירויות של הגופים (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG_V]): Panel3 => ({ given: gv, asked: q, legend });

/** The whole system, level and from the front: the still parts see the same picture as the running ones. */
const VIEWS: Scene3D["views"] = {
  flat: { target: [0, 1.32, 0], dir: [0, 0, 1], span: [1.5, 2.7] },
  persp: { target: [0, 1.32, 0], dir: [0.14, 0.06, 1], span: [1.5, 2.7] },
};

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: VIEWS,
  allowNumbers: ["3", "2"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [5, 4], rough: false },
    { kind: "box", id: "ceiling", at: [0, CEIL + 0.04, 0], size: [1.3, 0.08, 0.3], tone: "line", look: "steel" },
    { kind: "label", id: "nS2", at: [0, (YP + CEIL) / 2, 0], label: tex("S_2", "data"), offsetPx: [16, 0] },
    { kind: "label", id: "nS1", at: [XA, 1.9, 0], label: tex("S_1", "data"), offsetPx: [16, 0] },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), A = aAt(s.A.y), B = bAt(s.B.y), topA = A[1] + SA / 2, topB = B[1] + SB / 2;
    const s2 = part === 2 || part === 8, s1 = part === 5;
    const running = Math.abs(s.A.vy) > 1e-6;
    const items: Item[] = compact([
      { kind: "line", id: "S2", pts: [[0, YP, 0], [0, CEIL, 0]], tone: s2 ? "force" : "soft", width: 2, pulse: s2 },
      { kind: "pulley", id: "pulley", at: [0, YP, 0], r: RP, angle: (s.A.y - m.state(0).A.y) / RP },
      { kind: "line", id: "strA", pts: [[XA, YP, 0], [XA, topA, 0]], tone: s1 ? "force" : "soft", width: 2, pulse: s1 },
      { kind: "line", id: "strB", pts: [[XB, YP, 0], [XB, topB, 0]], tone: s1 ? "force" : "soft", width: 2, pulse: s1 },
      { kind: "box", id: "A", at: A, size: [SA, SA, SA], tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
      { kind: "box", id: "B", at: B, size: [SB, SB, SB], tone: "b2", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
      running && moving(scene, m, part, ["A", "B"], "vA", [XA + 0.24, A[1], 0], [0, m.state(t).A.vy, 0], 0.3),
      running && moving(scene, m, part, ["A", "B"], "vB", [XB - 0.24, B[1], 0], [0, m.state(t).B.vy, 0], 0.3),
    ]);
    const BADGE: V3 = [0, 0.62, 0];
    const Q = ["", "", "T_2 = ?", "a_A\\;?\\;a_B", "\\Sigma F_A\\;?\\;\\Sigma F_B", "T_A\\;?\\;T_B", "a = ?", "\\vec a_A = ?", "T_2 = ?"];
    if (part === 0) items.push({ kind: "label", id: "ask", at: [XB, 0.5, 0], label: { heb: "אילו כוחות על B?", tone: "ask" }, offsetPx: [0, 0] });
    else if (part === 1) items.push({ kind: "label", id: "ask", at: [0, YP + 0.42, 0], label: { heb: "אילו כוחות על הגלגלת?", tone: "ask" }, offsetPx: [0, 0] });
    else if (part === 2 || part === 8) items.push(ask("ask", [0, (YP + CEIL) / 2, 0], Q[part], [-40, 0]));
    else items.push(ask("ask", BADGE, Q[part], [0, 0]));
    return items;
  },
  parts: [
    {
      still: 0.25, follow: false,
      caption: "B נוגע ברצפה, אבל לא לוחץ עליה. אז מי מחזיק אותו במקום? חשבו מי נוגע בו ומי מושך אותו מרחוק.",
      panel: panel(given, [{ heb: "תרשים הכוחות על B, עם השם של כל כוח." }], []),
    },
    {
      still: 0.25, follow: false,
      caption: "הגלגלת חסרת מסה. החוט התחתון מושך אותה משני הצדדים, והחוט העליון מחזיק אותה. ציירו את כל המשיכות.",
      panel: panel(given, [{ heb: "תרשים הכוחות על הגלגלת, עם השם של כל כוח." }], []),
    },
    {
      still: 0.25, follow: false,
      caption: "הכול במנוחה. כמה חזק החוט התחתון מושך כל צד? התחילו מגוף B, שלא נשען על הרצפה.",
      panel: panel(given, [{ heb: "ביטוי למתיחות בחוט", tex: "S_2", then: "כשהמערכת במנוחה." }], []),
    },
    {
      caption: "A ו-B קשורים באותו חוט. כש-A יורד סנטימטר אחד, כמה B עולה? מה זה אומר על התאוצות?",
      panel: panel(givenC, [{ heb: "גודל התאוצה של A לעומת גודל התאוצה של B: קטן, גדול או שווה?" }]),
    },
    {
      caption: "אותה תאוצה, אבל מסות שונות. לפי החוק השני של ניוטון, על מי צריך כוח שקול גדול יותר?",
      panel: panel(givenC, [{ heb: "גודל הכוח השקול על A לעומת גודל הכוח השקול על B: קטן, גדול או שווה?" }]),
    },
    {
      caption: "החוט חסר מסה והגלגלת חסרת מסה וחלקה. האם החוט יכול למשוך צד אחד חזק יותר מהצד השני?",
      panel: panel(givenC, [{ heb: "גודל המתיחות על A לעומת גודל המתיחות על B: קטן, גדול או שווה?" }]),
    },
    {
      caption: "כתבו משוואה לכל גוף לחוד, עם אותה מתיחות ואותה תאוצה. חברו את שתי המשוואות, והמתיחות תיעלם.",
      panel: panel(givenC, [{ heb: "ביטוי לתאוצת המערכת לפי", tex: "m_A,\\ m_B,\\ g", then: "." }]),
    },
    {
      caption: "הציבו את המסות בביטוי מהסעיף הקודם. ולגבי הכיוון: מי מהגופים כבד יותר, ולאן הוא נע?",
      panel: panel(givenE, [{ heb: "התאוצה של A, גודל וכיוון:", tex: "\\vec a_A = ?" }]),
    },
    {
      caption: "בזמן התנועה B מאיץ למעלה, ולכן המתיחות כבר לא שווה לכובד שלו. מצאו אותה, וחשבו כמה צדדים של החוט מושכים את הגלגלת.",
      panel: panel(givenE, [{ heb: "גודל המתיחות בחוט", tex: "S_2", then: "מהשחרור ועד רגע לפני ש-A פוגע ברצפה." }]),
    },
  ],
};
