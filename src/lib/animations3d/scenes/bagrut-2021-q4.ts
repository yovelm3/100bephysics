import { spec as base } from "../../animations/q/bagrut-2021-q4";
import type { Model } from "../../animations/engine";
import type { Graph3, Item, Legend3, Panel3, Part3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, tex, moving, cornerPose } from "./_kit";

/**
 * 2021 q4 in 3D (batch 8), in a workshop: a smooth incline AB (a glossy track at 30°, A 2 m up) and the rough concrete
 * floor BC. The verified story (`base.formula()`): the body is pulled from rest at B up to A by a force along the
 * incline that is not constant (F is not given: the model's F speeds it up for the first half and slows it for the
 * second, so it reaches A at rest; any such F does the same works), then it slides back, passes B and stops on BC 5 m
 * further, as the question's graph says (μ = 0.4).
 * The model's point of the body on the incline is the middle of its bottom face (drawn half its size off the incline,
 * turned with it); on the floor the body's middle is over the model's x.
 * Rule 2: the body is drawn 50 cm and the track 60 cm wide (the question gives no size; owner, 2026-12-30: larger).
 * א to ד happen on the incline alone, so their fixed picture holds AB and not the 5 m of BC.
 * Arrows: v_B is asked (ד), so the velocity has a fixed length in every part. F is not given: a fixed length, and only
 * while it pulls. The normal force and the weight are data (m and α are given): in proportion, only in א, which asks
 * about their works. Text never moves: the arrows carry no label (the legend names them), the badges stand still.
 */
const k = 1, th = Math.PI / 6, h = 2, L = h / Math.sin(th), S = 0.5, m0 = 0.5, g = 10, XC = 5.4;
type S2 = { x: number; y: number };
/** The body's middle: on the incline half its size off it, turned with it; on the floor half its size above it. */
export const bodyAt = (b: S2): { at: V3; rot: number } => {
  const p = cornerPose([0, 0, 0], b.x < 0 ? b.x / Math.cos(th) : b.x, S, -th, 0);
  return { at: p.center, rot: p.tilt };
};
const XA = -L * Math.cos(th);

let M: Model | undefined;
/** The graph's cursor: the body's distance from B on BC (0 before it gets there), from the verified model. */
const dist = (t: number) => { M ??= base.formula(); return Math.max(0, M.state(t).b.x); };
const GRAPH: Graph3 = {
  title: "הגרף שבשאלה: האנרגיה הקינטית על BC",
  x: { label: "x\\,(\\text{m})", max: 5.5, ticks: [5], at: dist },
  y: { label: "E_k\\,(\\text{J})", min: 0, max: 11, ticks: [10] },
  lines: [{ pts: [[0, 10], [5, 0]], tone: "body" }],
};
const given: Row3[] = [
  { heb: "המסילה ABC: הקטע AB חלק ומשופע בזווית", tex: "\\alpha", then: ", הקטע BC אופקי ולא חלק." },
  { heb: "מושכים את הגוף מ-B ל-A בכוח", tex: "F", then: "מקביל ל-AB, שגודלו לא קבוע ולא נתון." },
  { heb: "הגוף מגיע ל-A במהירות אפס." },
  { tex: "m = 0.5\\,\\text{kg},\\ \\alpha = 30^\\circ,\\ h = 2\\,\\text{m}" },
];
const givenD: Row3[] = [...given, { heb: "ב-A הכוח מפסיק לפעול. הגוף חוזר, חולף ב-B ונעצר לפני C. מקדם החיכוך בקטע BC:", tex: "\\mu_k" }];
const givenE: Row3[] = [...givenD, { tex: "x", then: ": המרחק של הגוף מ-B על BC. האנרגיה הקינטית לפי x: בגרף." }];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" } as Legend3,
  f: { tone: "force", tex: "\\vec f_k", heb: "כוח החיכוך, נגד התנועה (האורך לא מראה את הגודל)" } as Legend3,
  F: { tone: "force", tex: "\\vec F", heb: "הכוח החיצוני (האורך לא מראה את הגודל)" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח הנורמלי" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "כוח הכובד" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[], graph = false): Panel3 => ({ given: gv, asked: q, legend, ...(graph ? { graph: GRAPH } : {}) });

/** The incline alone, level and from the front (א to ד). */
const SLOPE: Pick<Part3, "follow" | "views"> = { follow: false, views: {
  flat: { target: [-1.75, 1.12, 0], dir: [0, 0, 1], span: [4.5, 3] },
  persp: { target: [-1.75, 1.12, 0], dir: [0.1, 0.06, 1], span: [4.5, 3] },
} };

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  fx: { room: true, beams: true },
  base,
  k,
  // 5 N → 0.55 m: in proportion
  scale: { force: 0.11 },
  framed: ["slope"],
  views: {
    flat: { target: [0.9, 1.15, 0], dir: [0, 0, 1], span: [9.6, 2.7] },
    persp: { target: [0.9, 1.15, 0], dir: [0.1, 0.06, 1], span: [9.6, 2.7] },
  },
  allowNumbers: ["0.5", "30", "2", "5", "10"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [1, 0], size: [14, 4], rough: true },
    { kind: "track", id: "slope", pts: [[XA, h, 0], [0, 0, 0]], width: 0.6, smooth: true, floorY: 0 },
    { kind: "label", id: "nA", at: [XA, h, 0], label: tex("A", "data"), offsetPx: [-16, -10] },
    { kind: "label", id: "nB", at: [0, 0, 0.32], label: tex("B", "data"), offsetPx: [0, 16] },
    { kind: "pin", id: "pinC", at: [XC, 0, 0.32], h: 0.3, tone: "data", label: tex("C", "data") },
    { kind: "dim", id: "h", from: [XA - 0.15, 0.005, 0], to: [XA - 0.15, h, 0], text: "h" },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, { at, rot } = bodyAt(b), sp = Math.hypot(b.vx, b.vy), pulling = t < m.events.A - 1e-9;
    const up: V3 = [-Math.cos(th), Math.sin(th), 0], nrm: V3 = [Math.sin(th), Math.cos(th), 0];
    const onSlope = b.x < -1e-9;
    const items: Item[] = compact([
      { kind: "box", id: "body", at, size: [S, S, S], rotZ: rot, tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      part !== 0 && sp > 1e-6 && moving(scene, m, part, ["b"], "v", [at[0] - Math.sin(rot) * 0.42, at[1] + Math.cos(rot) * 0.42, 0], [b.vx, b.vy, 0], 0.7),
      // ה, ו: the friction in crimson along BC, against the motion, from the body's rear lower edge
      (part === 4 || part === 5) && !onSlope && b.x < XC - 1e-6 && sp > 1e-6 && asked("f", [at[0] - S / 2, 0.04, S / 2 + 0.02], [-1, 0, 0], 0.6, undefined, "force"),
      (part === 0 || part === 2) && pulling && asked("F", [at[0] + up[0] * S / 2, at[1] + up[1] * S / 2, 0], up, 0.7, undefined, "force"),
      part === 0 && pulling && exact(scene, "N", [at[0] + nrm[0] * S / 2, at[1] + nrm[1] * S / 2, 0.02], [nrm[0] * m0 * g * Math.cos(th), nrm[1] * m0 * g * Math.cos(th), 0], "force", "contact"),
      part === 0 && pulling && exact(scene, "w", [at[0], at[1], -0.02], [0, -m0 * g, 0], "force", "weight"),
    ]);
    const BADGE: V3 = part <= 2 ? [-0.9, 2.05, 0] : [2.6, 2.1, 0];
    const Q = ["W_N,\\ W_G = ?", "W_{\\text{total}} = ?", "W_F = ?", "v_B = ?", "E_k(x) = ?", "\\mu_k = ?"];
    if (part === 3) { if (t >= m.events.B - 1e-9) items.push(ask("ask", [0, 0.3, 0], Q[3], [30, -40])); }
    else items.push(ask("ask", BADGE, Q[part], [0, 0]));
    return items;
  },
  parts: [
    {
      ...SLOPE,
      caption: "עבודה של כוח תלויה בזווית בינו לבין כיוון התנועה. איזה כוח מאונך למסלול? ואיזה כוח נגד העלייה?",
      panel: panel(given, [{ heb: "העבודה של הכוח הנורמלי והעבודה של כוח הכובד לאורך AB." }], [LEG.F, LEG.N, LEG.w]),
    },
    {
      ...SLOPE,
      caption: "הגוף מתחיל במנוחה ומגיע ל-A במנוחה. מה קרה לאנרגיה הקינטית שלו? חשבו על משפט עבודה-אנרגיה.",
      panel: panel(given, [{ heb: "העבודה הכוללת של כל הכוחות על הגוף לאורך AB:", tex: "W_{\\text{total}} = ?" }], [LEG.v]),
    },
    {
      ...SLOPE,
      caption: "את הכוח F אי אפשר לכפול בדרך, כי הוא לא קבוע. אבל את העבודות של שאר הכוחות כבר מצאתם. מה נשאר?",
      panel: panel(given, [{ heb: "העבודה של הכוח החיצוני לאורך AB:", tex: "W_F = ?" }], [LEG.F, LEG.v]),
    },
    {
      ...SLOPE,
      caption: "בירידה על המדרון החלק רק הכובד עושה עבודה. כמה אנרגיה גובה של 2 מטרים נותן לגוף בתחתית?",
      panel: panel(givenD, [{ heb: "גודל המהירות של הגוף כשהוא חולף ב-B:", tex: "v_B = ?" }], [LEG.v]),
    },
    {
      stress: "חיכוך",
      caption: "על BC החיכוך לוקח מהגוף אותה כמות אנרגיה בכל מטר. התחילו מהאנרגיה ב-B והורידו את העבודה של החיכוך עד x.",
      panel: panel(givenE, [{ heb: "ביטוי לאנרגיה הקינטית על BC לפי", tex: "x,\\ h,\\ g,\\ m,\\ \\mu_k", then: "." }], [LEG.v, LEG.f], true),
    },
    {
      stress: "חיכוך",
      caption: "בגרף האנרגיה יורדת בקו ישר. השוו את השיפוע שלו לביטוי מהסעיף הקודם: איזה חלק בביטוי הוא השיפוע? שם נמצא החיכוך.",
      panel: panel(givenE, [{ heb: "מקדם החיכוך הקינטי:", tex: "\\mu_k = ?" }], [LEG.v, LEG.f], true),
    },
  ],
};
