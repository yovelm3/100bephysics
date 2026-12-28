import { spec as base } from "../../animations/q/bagrut-2022-q3";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact } from "./_kit";

/**
 * 2022 q3 in 3D (batch 7), in a lab: a round turntable on the floor carries a table with a hole in the middle of its top;
 * B (0.3 kg) lies on the table 0.4 m from the hole, and the rope goes from B through the hole down to the basket A
 * (0.1 kg), which hangs at rest on the axis under the table. Everything turns at the constant frequency f of the verified
 * model (`base.formula()`, a uniform circle of radius ℓ = 0.4 m): B's middle is the model's point (x, y) in the plane of
 * the table top (world x and −z, so seen from above it turns counterclockwise), and the table turns with it.
 * The later parts keep ℓ and f (the question says so), so the motion is the same circle; only the loads change: from ג a
 * weight equal to the basket is added to A, from ה a body C is fixed on top of B.
 * Rule 2: B and C are drawn 10 cm, the basket 12 cm (the question gives no sizes).
 * Arrows: א asks the force diagrams, so א shows no force. The speed would give f away (ב), so the velocity has a fixed
 * length. The tension is the basket's weight (m_A·g = 1 N, and 2 N with the added weight): in proportion, on B toward
 * the hole and on A up. Friction is asked in ג (its size and direction) and in ו (its direction): none drawn there; in ד
 * its size and direction are the answer of ג, so it is drawn in proportion (1 N, outward); in ה there is none (the
 * question says so). Text never moves: no labels on the arrows (the legend names them), the names are painted on the
 * bodies, every badge has a fixed place.
 */
const k = 1, l = 0.4, TOP = 0.8, SB = 0.1, SA = 0.12, HALF = 0.6, g = 10;
/** The model's point (x, y) in the table's plane, in the world: y up, the model's y toward −z. */
const P = (x: number, y: number, h = TOP): V3 => [x, h, -y];
/** B's middle over the model's point, on the table top. */
export const bAt = (x: number, y: number): V3 => P(x, y, TOP + SB / 2);
const A_Y = TOP - 0.42;

const given: Row3[] = [
  { heb: "שולחן אופקי עם חור במרכז, על משטח שמסתובב בתדירות קבועה", tex: "f" },
  { heb: "B על השולחן, וחבל ממנו עובר דרך החור אל הסלסלה A שתלויה מתחת." },
  { tex: "\\ell = 0.4\\,\\text{m},\\ m_B = 0.3\\,\\text{kg},\\ m_A = 0.1\\,\\text{kg}" },
  { heb: "החיכוך בין החבל לשפת החור זניח. ℓ ו-f לא משתנים בכל השאלה." },
];
const givenB: Row3[] = [...given, { heb: "במצב הזה אין חיכוך בין B לבין השולחן." }];
const givenC: Row3[] = [...given, { heb: "מוסיפים לסלסלה משקולת שמסתה שווה למסת הסלסלה. יש חיכוך סטטי." }];
const givenE: Row3[] = [...givenC, { heb: "מחברים מעל B גוף נוסף C, שמסתו", tex: "m_C", then: ". B ו-C מסתובבים יחד." }];
const L = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של B (האורך לא מראה את הגודל)" } as Legend3,
  T: { tone: "contact", tex: "\\vec T", heb: "המתיחות בחבל: על B אל החור, ועל A למעלה" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "הכובד על B ועל A" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח שהשולחן מפעיל על B" } as Legend3,
  f: { tone: "force", tex: "\\vec f_s", heb: "כוח החיכוך הסטטי על B (מסעיף ג)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 3 N → 0.3 m: the known forces in proportion
  scale: { force: 0.1 },
  // a fixed picture, level and from the front like every part, but from a little above the table top (its height is
  // the camera's): a camera level with the top would see B's whole circle edge-on, hidden behind the table's near edge.
  // The 2D button looks straight down on the turning table, as a textbook draws a horizontal circle.
  follow: false,
  views: {
    flat: { target: [0, TOP, 0], dir: [0, 1, 0.002], span: [1.5, 1.5] },
    persp: { target: [0, TOP - 0.1, 0], dir: [0, 0.1, 1], span: [1.7, 1.45] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  allowNumbers: ["0.4", "0.3", "0.1"],
  setting: () => [{ kind: "ground", id: "floor", y: 0, center: [0, 0], size: [4, 4], rough: false }],
  frame: (m, t, part) => {
    const b = m.state(t).b, ang = Math.atan2(b.y, b.x), r = Math.hypot(b.x, b.y);
    const C = bAt(b.x, b.y), toHole: V3 = [-b.x / r, 0, b.y / r];
    const extra = part >= 2, withC = part >= 4, mA = extra ? 0.2 : 0.1, T = mA * g;
    const inner: V3 = [C[0] + toHole[0] * SB / 2, TOP + 0.02, C[2] + toHole[2] * SB / 2];
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz], i): Item => {
      const lx = sx * (HALF - 0.05), lz = sz * (HALF - 0.05), c = Math.cos(ang), s = Math.sin(ang);
      return { kind: "box", id: `leg${i}`, at: [lx * c + lz * s, (TOP - 0.03 + 0.06) / 2, -lx * s + lz * c], size: [0.04, TOP - 0.03 - 0.06, 0.04], rotY: ang, tone: "soft", look: "wood" };
    });
    const forces = part >= 1;
    const items: Item[] = compact([
      // the turning platform and the table on it (they turn with B)
      { kind: "box", id: "platform", at: [0, 0.03, 0], size: [1.5, 0.06, 1.5], rotY: ang, tone: "line", look: "steel" },
      ...legs,
      { kind: "box", id: "table", at: [0, TOP - 0.015, 0], size: [2 * HALF, 0.03, 2 * HALF], rotY: ang, tone: "soft", look: "wood" },
      { kind: "box", id: "hole", at: [0, TOP + 0.001, 0], size: [0.03, 0.002, 0.03], rotY: ang, tone: "line", look: "steel" },
      { kind: "box", id: "B", at: C, size: [SB, SB, SB], rotY: ang, tone: "body", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
      withC && { kind: "box", id: "C", at: [C[0], C[1] + SB, C[2]], size: [SB, SB, SB], rotY: ang, tone: "b2", look: "crate", label: { tex: "C", tone: "text", onBody: true } },
      { kind: "line", id: "rope", pts: [inner, [0, TOP + 0.01, 0], [0, A_Y + SA / 2, 0]], tone: "soft", width: 2 },
      { kind: "box", id: "A", at: [0, A_Y, 0], size: [SA, SA, SA], rotY: ang, tone: "b2", look: "wood", label: { tex: "A", tone: "text", onBody: true } },
      extra && { kind: "box", id: "weight", at: [0, A_Y + SA / 2 + 0.02, 0], size: [0.06, 0.04, 0.06], rotY: ang, tone: "line", look: "steel" },
      part !== 0 && asked("v", [C[0], C[1] + SB / 2 + (withC ? SB : 0) + 0.05, C[2]], [b.vx, 0, -b.vy], 0.22, undefined, "vel"),
      forces && exact(scene, "TB", inner, [toHole[0] * T, 0, toHole[2] * T], "force", "contact"),
      forces && exact(scene, "TA", [0.03, A_Y + SA / 2, 0], [0, T, 0], "force", "contact"),
      forces && exact(scene, "wA", [-0.03, A_Y - SA / 2, 0], [0, -mA * g, 0], "force", "weight"),
      forces && !withC && exact(scene, "wB", [C[0], C[1] - SB / 2 + 0.002, C[2]], [0, -0.3 * g, 0], "force", "weight"),
      forces && !withC && exact(scene, "NB", [C[0] - toHole[0] * 0.02, TOP, C[2] - toHole[2] * 0.02], [0, 0.3 * g, 0], "force", "contact"),
      // ד: the friction of ג (1 N, outward: the answer of the earlier part), from B's bottom
      part === 3 && exact(scene, "f", [C[0], TOP + 0.01, C[2]], [-toHole[0] * 1, 0, -toHole[2] * 1], "force", "force"),
    ]);
    const BADGE: V3 = [0.55, 1.35, 0];
    const Q = ["", "f = ?", "\\vec f_s = ?", "\\mu_s = ?", "", ""];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות על כל גוף?", tone: "ask" }, offsetPx: [0, 0] });
    else if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "למה אין חיכוך?", tone: "ask" }, offsetPx: [0, 0] });
    else if (part === 5) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "לאן החיכוך?", tone: "ask" }, offsetPx: [0, 0] });
    else items.push(ask("ask", BADGE, Q[part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "על B יש כוחות בציר האנכי ובציר אל המרכז, ועל A רק בציר האנכי. חשבו בכל גוף: מי נוגע בו, ומי מושך אותו מרחוק?",
      panel: panel(givenB, [{ heb: "תרשים הכוחות על B ותרשים הכוחות על A, עם השם של כל כוח." }], [L.v]),
    },
    {
      continuous: true,
      caption: "A במנוחה, אז החבל מחזיק בדיוק את הכובד שלו. ואותו חבל מושך את B אל המרכז: זה כל הכוח הצנטריפטלי עליו.",
      panel: panel(givenB, [{ heb: "התדירות של הסיבוב:", tex: "f = ?" }], [L.v, L.T, L.w, L.N]),
    },
    {
      stress: "חיכוך",
      continuous: true,
      caption: "הסלסלה כבדה פי שניים, אז החבל מושך את B חזק יותר. אבל המעגל והתדירות לא השתנו: B צריך אותו כוח צנטריפטלי כמו קודם. מי מאזן את ההפרש? שימו לב שהחיכוך יכול לפעול לכל כיוון.",
      panel: panel(givenC, [{ heb: "גודל וכיוון של כוח החיכוך הסטטי על B:", tex: "\\vec f_s = ?" }], [L.v, L.T, L.w, L.N]),
    },
    {
      stress: "חיכוך",
      continuous: true,
      caption: "מקדם חיכוך מינימלי פירושו שהחיכוך הסטטי בדיוק בגבול שלו. מה הכוח הנורמלי על B, ומה החיכוך שמצאתם בסעיף הקודם?",
      panel: panel(givenC, [{ heb: "מקדם החיכוך הסטטי המינימלי שמאפשר את התנועה:", tex: "\\mu_s = ?" }], [L.v, L.T, L.w, L.N, L.f]),
    },
    {
      continuous: true,
      caption: "עכשיו B ו-C מסתובבים יחד, אז המסה שצריכה כוח צנטריפטלי גדלה. השוו את מה שהחבל נותן למה ששני הגופים יחד צריכים.",
      panel: panel(givenE, [{ heb: "אם", tex: "m_C = m_B", then: ": הסבירו למה אין חיכוך סטטי בין B לשולחן." }], [L.v, L.T, L.w]),
    },
    {
      continuous: true,
      caption: "אם C כבד יותר, B ו-C צריכים יחד יותר כוח צנטריפטלי ממה שהחבל נותן. מי צריך להשלים את החסר, ולאיזה כיוון?",
      panel: panel(givenE, [{ heb: "אם", tex: "m_C > m_B", then: ": לאן מכוון כוח החיכוך הסטטי על B?" }], [L.v, L.T, L.w]),
    },
  ],
};
