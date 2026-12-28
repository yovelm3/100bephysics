import { spec as base } from "../../animations/q/bagrut-2023-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, moving } from "./_kit";

/**
 * 2023 q2 in 3D (batch 7), in a lab: body A hangs from a rope that a winch on an overhead gantry pulls up (the external
 * force F₁); body B hangs under A on a string with a force sensor in it. Every place is the verified model's
 * (`base.formula()`): A's and B's middles are the model's a.y and b.y (B starts 0.6 m above the floor). At rest up to
 * 0.3 s, then the sensor reads 12 N and the bodies speed up until 0.8 s, then 10 N again (the question's graph).
 * Rule 2: the crates are drawn 22 cm (A) and 18 cm (B), so the string with the sensor between them is the model's
 * 0.45 m from middle to middle; the question gives no sizes.
 * Arrows: m_B (ג) and F₁ (ד) are asked, so B's weight and F₁ have a fixed length; the sensor's tension is the graph's
 * data, A's weight is data (m_A = 3 kg, given in ג): both in proportion. א asks for the force diagrams, so א shows no
 * force at all. The velocity would show the answer of ה (accelerated, then steady), so it has a fixed length, and ה
 * itself is a still picture. ו (B and the sensor taken off, F₂ pushing A down) is outside the model: a still picture of A
 * alone with F₁ and F₂, both fixed. Text never moves: no labels on the arrows (the legend names them), the names are
 * painted on the crates, badges stand still.
 */
const k = 1, Y0 = 0.6, HA = 0.22, HB = 0.18, X = 0;
/** A's and B's middles at the model's heights. */
export const aAt = (y: number): V3 => [X, Y0 + y, 0];
export const bAt = (y: number): V3 => [X, Y0 + y, 0];
const BEAM = 2.55;
const T = (t: number) => (t >= 0.3 - 1e-9 && t < 0.8 - 1e-9 ? 12 : 10);

const GRAPH: Graph3 = {
  title: "הגרף שבשאלה: המתיחות שמודד החיישן",
  x: { label: "t\\,(\\text{s})", max: 1.25, ticks: [0.2, 0.4, 0.6, 0.8, 1.0, 1.2] },
  y: { label: "T\\,(\\text{N})", min: 0, max: 13.5, ticks: [2, 4, 6, 8, 10, 12] },
  lines: [{ pts: [[0, 10], [0.3, 10]], tone: "contact" }, { pts: [[0.3, 12], [0.8, 12]], tone: "contact" }, { pts: [[0.8, 10], [1.2, 10]], tone: "contact" }],
};
const given: Row3[] = [
  { heb: "A ו-B קשורים בחוט, ועליו חיישן כוח שמודד את המתיחות." },
  { heb: "הכוח החיצוני", tex: "F_1", then: "מושך את A אנכית למעלה. אין חיכוך." },
  { heb: "המסות של החוט ושל החיישן זניחות. הכיוון החיובי: למעלה." },
];
const givenC: Row3[] = [...given, { heb: "עד", tex: "t = 0.3\\,\\text{s}", then: "המערכת במנוחה." }, { tex: "m_A = 3\\,\\text{kg}" }];
const givenF: Row3[] = [
  { heb: "הניסוי הראשון: תאוצת המערכת", tex: "a_1 \\ne 0", then: "כלפי מעלה." },
  { heb: "הניסוי השני: מנתקים את B ואת החיישן, ומפעילים על A כוח", tex: "F_2", then: "כלפי מטה," },
  { heb: "נוסף על אותו", tex: "F_1", then: ". התאוצה שוב", },
  { tex: "a_1", then: "כלפי מעלה." },
];
const L = {
  F1: { tone: "force", tex: "\\vec F_1", heb: "הכוח החיצוני על A (האורך לא מראה את הגודל)" } as Legend3,
  wA: { tone: "weight", tex: "m_A\\vec g", heb: "הכובד על A" } as Legend3,
  wB: { tone: "weight", tex: "m_B\\vec g", heb: "הכובד על B (האורך לא מראה את הגודל)" } as Legend3,
  T: { tone: "contact", tex: "\\vec T", heb: "המתיחות בחוט, על A ועל B (לפי הגרף)" } as Legend3,
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגופים (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" } as Legend3,
  F2: { tone: "force", tex: "\\vec F_2", heb: "הכוח שדוחף את A למטה (האורך לא מראה את הגודל)" } as Legend3,
};
const ALL = [L.F1, L.wA, L.T, L.wB, L.v];
const panel = (gv: Row3[], q: Row3[], legend: Legend3[], graph: Graph3 | undefined = GRAPH): Panel3 => ({ given: gv, asked: q, legend, ...(graph ? { graph } : {}) });

/** The whole rise of A and B (from rest to t = 1.2 s), level and from the front: the still ה and ו see the same picture as the running parts. */
const RISE_VIEWS: Scene3D["views"] = {
  flat: { target: [0, 1.2, 0], dir: [0, 0, 1], span: [1.6, 1.75] },
  persp: { target: [0, 1.2, 0], dir: [0.12, 0.06, 1], span: [1.6, 1.75] },
};

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 30 N → 0.36 m: the known forces in proportion
  scale: { force: 0.012 },
  // the gantry only holds the winch: it stays out of the fixed picture, so the bodies and their forces fill it
  unframed: ["postL", "postR", "beam", "winch", "arm"],
  axis: { dir: [0, 1, 0] },
  views: {
    flat: { target: [0, 1.4, 0], dir: [0, 0, 1], span: [1.6, 2.9] },
    persp: { target: [0, 1.4, 0], dir: [0.15, 0.08, 1], span: [1.6, 2.9] },
  },
  allowNumbers: ["0.2", "0.4", "0.6", "0.8", "1.0", "1.2", "2", "4", "6", "8", "10", "12"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [5, 4], rough: false },
    // the gantry: two steel posts and a beam, with the winch that pulls the rope (the external force F₁)
    { kind: "box", id: "postL", at: [-0.6, BEAM / 2, -0.25], size: [0.06, BEAM, 0.06], tone: "line", look: "steel" },
    { kind: "box", id: "postR", at: [0.6, BEAM / 2, -0.25], size: [0.06, BEAM, 0.06], tone: "line", look: "steel" },
    { kind: "box", id: "beam", at: [0, BEAM, -0.25], size: [1.32, 0.08, 0.08], tone: "line", look: "steel" },
    { kind: "box", id: "winch", at: [X, BEAM - 0.08, 0], size: [0.2, 0.12, 0.16], tone: "soft", look: "steel" },
    { kind: "box", id: "arm", at: [X, BEAM, -0.12], size: [0.05, 0.05, 0.26], tone: "line", look: "steel" },
  ],
  frame: (m, t, part) => {
    const lone = part === 5, s = m.state(lone ? 0 : t), A = aAt(s.a.y), B = bAt(s.b.y);
    const topA: V3 = [X, A[1] + HA / 2, 0], botA: V3 = [X, A[1] - HA / 2, 0], topB: V3 = [X, B[1] + HB / 2, 0];
    const sens: V3 = [X, (botA[1] + topB[1]) / 2, 0];
    const forces = part >= 1 && part !== 4;
    const running = Math.abs(s.b.vy) > 1e-6 && part !== 4 && !lone;
    const items: Item[] = compact([
      { kind: "line", id: "rope", pts: [topA, [X, BEAM - 0.14, 0]], tone: "soft", width: 2 },
      { kind: "box", id: "A", at: A, size: [HA, HA, HA], tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
      !lone && { kind: "line", id: "str1", pts: [botA, [X, sens[1] + 0.035, 0]], tone: "soft", width: 2 },
      !lone && { kind: "box", id: "sensor", at: sens, size: [0.045, 0.07, 0.045], tone: "soft", look: "steel" },
      !lone && { kind: "line", id: "str2", pts: [[X, sens[1] - 0.035, 0], topB], tone: "soft", width: 2 },
      !lone && { kind: "box", id: "B", at: B, size: [HB, HB, HB], tone: "b2", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
      forces && asked("F1", topA, [0, 1, 0], 0.42, undefined, "force"),
      forces && exact(scene, "wA", [X - 0.07, A[1], 0], [0, -30, 0], "force", "weight"),
      forces && !lone && exact(scene, "TA", [X + 0.03, botA[1], 0], [0, -T(t), 0], "force", "contact"),
      forces && !lone && exact(scene, "TB", [X + 0.03, topB[1], 0], [0, T(t), 0], "force", "contact"),
      forces && !lone && asked("wB", [X - 0.06, B[1], 0], [0, -1, 0], 0.3, undefined, "weight"),
      lone && asked("F2", botA, [0, -1, 0], 0.32, undefined, "force"),
      running && moving(scene, m, part, ["b"], "v", [X - 0.32, B[1], 0], [0, m.state(t).b.vy, 0], 0.25),
    ]);
    const BADGE: V3 = [0.42, 2.25, 0];
    const Q = ["\\Sigma \\vec F\\;?", "a = ?", "m_B = ?", "F_1 = ?", "?", "F_2\\;?\\;m_Bg"];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות על כל גוף?", tone: "ask" }, offsetPx: [0, 0] });
    else if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "איזו תנועה בכל פרק זמן?", tone: "ask" }, offsetPx: [0, 0] });
    else items.push(ask("ask", BADGE, Q[part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "בכל גוף, חשבו מי נוגע בו ומי מושך אותו מרחוק. על A מושכים גם מלמעלה וגם מלמטה; ועל B?",
      panel: panel(given, [{ heb: "תרשים הכוחות על A ותרשים הכוחות על B, עם השם של כל כוח ומי מפעיל אותו." }], [L.v]),
    },
    {
      caption: "שני הגופים קשורים, ולכן יש להם אותה תאוצה. כתבו משוואה לכל גוף לחוד, ואז חברו אותן כדי שהמתיחות תיעלם.",
      panel: panel(given, [{ heb: "ביטוי לתאוצת המערכת לפי", tex: "m_A,\\ m_B,\\ F_1", then: "וקבועים ידועים." }], ALL),
    },
    {
      still: 0.15,
      caption: "עד 0.3 שניות המערכת במנוחה. על B פועלים רק שני כוחות, אז מה אפשר להגיד עליהם? קראו מהגרף כמה מודד החיישן.",
      panel: panel(givenC, [{ heb: "המסה של B:", tex: "m_B = ?" }], [L.F1, L.wA, L.T, L.wB]),
    },
    {
      caption: "בכל פרק זמן קראו את המתיחות מהגרף, ומצאו קודם את התאוצה של B. אחר כך הכוח F₁ מושך את שני הגופים יחד.",
      panel: panel(givenC, [{ heb: "הכוח", tex: "F_1", then: "בכל אחד משלושת פרקי הזמן שבגרף." }], ALL),
    },
    {
      still: 0.3, follow: false, views: RISE_VIEWS,
      caption: "כשהמתיחות 12 ניוטון יש כוח שקול על B. וכשהיא חוזרת ל-10 ניוטון, האם B נעצר, או רק מפסיק להאיץ?",
      panel: panel(givenC, [{ heb: "סוג התנועה (מנוחה, קצובה, בתאוצה) בשני פרקי הזמן האחרונים שבגרף." }], []),
    },
    {
      still: 0, follow: false, views: RISE_VIEWS,
      caption: "באותה תאוצה ועם אותו F₁: הכוח F₂ מחליף את מה שהחוט עשה. האם המתיחות בניסוי הראשון שווה לכובד של B?",
      note: "בניסוי השני אין את B ואת החיישן. זה מקרה חדש, ולכן התמונה קבועה.",
      panel: panel(givenF, [{ heb: "איזה היגד נכון: הקשר בין", tex: "F_2", then: "לבין" }, { tex: "m_Bg" }], [L.F1, L.wA, L.F2], undefined),
    },
  ],
};
