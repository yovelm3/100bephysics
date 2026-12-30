import { spec as base } from "../../animations/q/bagrut-2023-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, impact, tex, cornerPose } from "./_kit";

/**
 * 2023 q5 in 3D (batch 7), in a workshop: a smooth incline (a glossy track) onto a rough concrete floor. Three verified
 * stories (`base.formula()`, joined on one clock as in 2D): "a" a body released from h = 0.6 m on an incline at 30°
 * (the angle is not given and does not matter on a smooth incline; the model's), down and along the floor until friction
 * stops it 1.5 m further (א1, א2, ב); "d" B arriving at 4 m/s and hitting A at rest, an elastic hit (ד); "e" A from the
 * same height H on two inclines, α = 25° and β = 50° (the model's examples; ה).
 * The model's point of a body on the incline is the middle of its bottom face (the body is drawn on the incline, half its
 * height off it, turned with it); on the floor the body's middle is over the model's x. In ד the model's point is the
 * face where the two bodies meet (A's back face, B's front face), so they touch exactly at the hit.
 * Rule 2: the crates are drawn 20 cm (A) and 29 cm (B, three times the mass; owner, 2026-12-30: larger), the question gives no sizes.
 * ג asks whether B (heavier) would slide farther: the motion would be the answer, so ג is a still picture of B at the
 * release. Arrows: the velocity on the incline and floor is not asked in א1 to ב (in proportion, growing with the
 * motion); in ד the impulse on B is asked, and the speeds after the hit would give it away, so both velocities have a
 * fixed length; in ה the speed at the bottom gives the impulse away, fixed too. ד defines the positive direction (right),
 * so only ד draws it. Text never moves: no labels on the arrows (the legend names them), names painted on the crates,
 * every badge has a fixed place.
 */
const k = 1, th = Math.PI / 6, h = 0.6, L = h / Math.sin(th), SA = 0.2, SB = 0.29, xA = 1.5;
const H = 0.4, aa = (25 * Math.PI) / 180, bb = (50 * Math.PI) / 180;
type S2 = { x: number; y: number };
/** A body's middle: on an incline at angle `a` (going down to the right) or on the floor after its foot, turning at the foot. */
export const onPath = (x: number, y: number, s: number, a: number, foot = x + y / Math.tan(a)): { at: V3; rot: number } => {
  const p = cornerPose([foot, 0, 0], y > 1e-9 ? -y / Math.sin(a) : x - foot, s, -a, 0);
  return { at: p.center, rot: p.tilt };
};
export const aAt = (b: S2, s = SA) => onPath(b.x, b.y, s, th, 0);
/** ד: the model's points are the meeting faces. */
export const hitA = (x: number): V3 => [x + SA / 2, SA / 2, 0];
export const hitB = (x: number): V3 => [x - SB / 2, SB / 2, 0];
const START: V3 = [-L * Math.cos(th), h, 0];
const SLOPE: V3[] = [START, [0, 0, 0]];
const SLOPE_A: V3[] = [[-H / Math.tan(aa), H, 0], [0, 0, 0]];
const SLOPE_B: V3[] = [[1.4 - H / Math.tan(bb), H, 0], [1.4, 0, 0]];
const RUN = ["a", "a", "a", "a", "d", "e"];

const given: Row3[] = [
  { heb: "מישור משופע חלק, ואחריו משטח אופקי מחוספס. התנגדות האוויר זניחה." },
  { heb: "הגוף משוחרר ממנוחה במישור המשופע, ונעצר על המשטח האופקי." },
];
const givenB: Row3[] = [
  ...given,
  { tex: "m_A = 0.4\\,\\text{kg},\\ m_B = 1.2\\,\\text{kg}", then: ". מקדם החיכוך זהה לשניהם." },
  { heb: "A משוחרר מגובה", tex: "h = 0.6\\,\\text{m}", then: "ונעצר אחרי" },
  { tex: "x_A = 1.5\\,\\text{m}", then: "על המשטח האופקי." },
];
const givenD: Row3[] = [
  ...givenB,
  { heb: "A עומד על המשטח, ו-B מתנגש בו התנגשות אלסטית לחלוטין." },
  { heb: "גודל המהירות של B רגע לפני ההתנגשות:", tex: "4\\,\\text{m/s}", then: ". הכיוון החיובי: ימינה." },
];
const givenE: Row3[] = [
  ...given,
  { heb: "A משוחרר פעמיים מאותו גובה", tex: "H", then: ": פעם בזווית" },
  { tex: "\\alpha", then: "ופעם בזווית גדולה יותר," },
  { tex: "\\beta" },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מעליו)" } as Legend3,
  f: { tone: "force", tex: "\\vec f_k", heb: "כוח החיכוך, נגד התנועה (האורך לא מראה את הגודל)" } as Legend3,
  vf: { tone: "vel", tex: "\\vec v_A,\\ \\vec v_B", heb: "המהירויות של הגופים (האורך לא מראה את הגודל)" } as Legend3,
  ve: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף בכל מישור (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG.v]): Panel3 => ({ given: gv, asked: q, legend });

/** The incline and the floor up to where A stops, level and from the front: the still ג (B at the top) sees the same run as א–ב. */
const RUN_VIEWS: Scene3D["views"] = {
  flat: { target: [0.25, 0.36, 0], dir: [0, 0, 1], span: [3.0, 1.0] },
  persp: { target: [0.25, 0.36, 0], dir: [0.1, 0.06, 1], span: [3.0, 1.0] },
};

/** ד: close to the hit, level and from the front. */
const HIT_VIEWS: Scene3D["views"] = {
  flat: { target: [0.75, 0.3, 0], dir: [0, 0, 1], span: [1.9, 0.9] },
  persp: { target: [0.75, 0.3, 0], dir: [0.1, 0.06, 1], span: [1.9, 0.9] },
};

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  fx: { room: true, beams: true },
  base,
  k,
  // 3.5 m/s → 0.7 m: in proportion
  scale: { vel: 0.2 },
  framed: ["slope", "slopeA", "slopeB"],
  views: {
    flat: { target: [0.6, 0.45, 0], dir: [0, 0, 1], span: [3.6, 1.2] },
    persp: { target: [0.6, 0.45, 0], dir: [0.1, 0.06, 1], span: [3.6, 1.2] },
  },
  allowNumbers: ["0.4", "1.2", "0.6", "1.5", "4"],
  growing: ["v"],
  setting: () => [{ kind: "ground", id: "floor", y: 0, center: [0.6, 0], size: [6, 3], rough: true }],
  frame: (m, t, part) => {
    const run = RUN[part], st = m.state(part === 3 ? 0 : t), items: Item[] = [];
    const BADGE: V3 = [1.3, 0.95, 0];
    if (run === "a") {
      const b = st["a.b"], big = part === 3, s = big ? SB : SA, { at, rot } = aAt(b, s), sp = Math.hypot(b.vx, b.vy);
      items.push(...compact([
        { kind: "track", id: "slope", pts: SLOPE, width: 0.3, smooth: true, floorY: 0 },
        { kind: "box", id: big ? "B" : "A", at, size: [s, s, s], rotZ: rot, tone: big ? "b2" : "body", look: "crate", label: { tex: big ? "B" : "A", tone: "text", onBody: true } },
        sp > 1e-6 && exact(scene, "v", [at[0], at[1] + s / 2 + 0.16, 0], [b.vx, b.vy, 0], "vel", "vel"),
        // ב (owner, 2026-12-28): the friction in crimson along the floor, against the motion
        part === 2 && b.y < 1e-6 && b.x > 1e-6 && sp > 1e-6 && asked("f", [at[0] - s / 2, 0.02, s / 2 + 0.02], [-1, 0, 0], 0.25, undefined, "force"),
      ]));
      // ב: the given distance on the floor, from the foot of the incline to where A stops (a plain dimension)
      if (part === 2 && t >= m.events["a.stop"] - 1e-9) items.push({ kind: "dim", id: "xA", from: [0, 0.005, 0.25], to: [xA, 0.005, 0.25], text: "x_A" });
      if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "האנרגיה המכנית נשמרת? בכל קטע", tone: "ask" }, offsetPx: [0, 0] });
      if (part === 1) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "התנע נשמר? בכל קטע", tone: "ask" }, offsetPx: [0, 0] });
      if (part === 2) items.push(ask("ask", BADGE, "\\mu = ?", [0, 0]));
      if (part === 3) items.push(ask("ask", BADGE, "x_B\\;?\\;x_A", [0, 0]));
      items.push({ kind: "label", id: "nh", at: [START[0] - 0.08, h / 2, 0], label: tex("h", "data"), offsetPx: [-10, 0] });
      items.push({ kind: "line", id: "hLine", pts: [[START[0] - 0.08, 0.005, 0], [START[0] - 0.08, h, 0]], tone: "line", dashed: true });
    } else if (run === "d") {
      const contact = (x: number): V3 => [x, SA / 2, SA / 2];
      const A = st["d.A"], B = st["d.B"], cA = hitA(A.x), cB = hitB(B.x);
      items.push(...compact([
        { kind: "track", id: "slope", pts: SLOPE, width: 0.3, smooth: true, floorY: 0 },
        { kind: "box", id: "A", at: cA, size: [SA, SA, SA], tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
        { kind: "box", id: "B", at: cB, size: [SB, SB, SB], tone: "b2", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
        A.vx > 1e-6 && asked("vA", [cA[0], SA + 0.08, 0], [1, 0, 0], 0.3, undefined, "vel"),
        B.vx > 1e-6 && asked("vB", [cB[0], SB + 0.08, 0], [1, 0, 0], 0.3, undefined, "vel"),
        { kind: "arrow", id: "plus", from: [1.45, 0.62, 0], vec: [0.18, 0, 0], tone: "data", label: tex("+", "data") },
      ]));
      const hit = m.events["d.hit"], boom = impact(scene, m, part, "boom", contact(m.state(hit)["d.A"].x), t, hit, 0.24);
      if (boom) items.push(boom);
      if (t >= hit - 1e-9) items.push(ask("ask", [0.7, 0.62, 0], "\\vec J_B = ?", [0, 0]));
    } else {
      const p = st["e.p"], q = st["e.q"], P = onPath(p.x, p.y, SA, aa), Q = onPath(q.x, q.y, SA, bb);
      const vp = Math.hypot(p.vx, p.vy), vq = Math.hypot(q.vx, q.vy);
      items.push(...compact([
        { kind: "track", id: "slopeA", pts: SLOPE_A, width: 0.3, smooth: true, floorY: 0 },
        { kind: "track", id: "slopeB", pts: SLOPE_B, width: 0.3, smooth: true, floorY: 0 },
        { kind: "box", id: "A1", at: P.at, size: [SA, SA, SA], rotZ: P.rot, tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
        { kind: "box", id: "A2", at: Q.at, size: [SA, SA, SA], rotZ: Q.rot, tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
        vp > 1e-6 && asked("vp", [P.at[0], P.at[1] + SA / 2 + 0.1, 0], [p.vx / vp, p.vy / vp, 0], 0.26, undefined, "vel"),
        vq > 1e-6 && asked("vq", [Q.at[0], Q.at[1] + SA / 2 + 0.1, 0], [q.vx / vq, q.vy / vq, 0], 0.26, undefined, "vel"),
        { kind: "label", id: "nAlpha", at: [-0.22, 0.02, 0], label: tex("\\alpha", "data"), offsetPx: [0, -6] },
        { kind: "label", id: "nBeta", at: [1.33, 0.02, 0], label: tex("\\beta", "data"), offsetPx: [0, -6] },
        { kind: "dim", id: "H", from: [0.25, 0.005, -0.2], to: [0.25, H, -0.2], text: "H" },
      ]));
      items.push(ask("ask", BADGE, "J_1\\;?\\;J_2", [0, 0]));
    }
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "על המישור החלק רק הכובד עושה עבודה. ועל המשטח המחוספס? חשבו לאן הולכת האנרגיה כשהגוף נעצר.",
      panel: panel(given, [{ heb: "האם האנרגיה המכנית נשמרת במישור המשופע? ובמשטח האופקי?" }]),
    },
    {
      continuous: true,
      caption: "תנע נשמר רק כשהכוח השקול על הגוף הוא אפס. שימו לב לחץ המהירות: האם הוא נשאר באותו גודל ובאותו כיוון בכל קטע?",
      panel: panel(given, [{ heb: "האם התנע של הגוף נשמר במישור המשופע? ובמשטח האופקי?" }]),
    },
    {
      stress: "חיכוך",
      caption: "כל האנרגיה שהייתה לגוף בגובה h נעלמת על המשטח בגלל החיכוך. כתבו את זה כמשוואה אחת, ותראו מה מצטמצם.",
      panel: panel(givenB, [{ heb: "מקדם החיכוך בין המשטח האופקי לבין A:", tex: "\\mu = ?" }], [LEG.v, LEG.f]),
    },
    {
      still: 0, follow: false, views: RUN_VIEWS,
      caption: "B כבד פי שלושה. בדקו במשוואה מהסעיף הקודם: איפה מופיעה המסה, ומה קורה לה בסוף?",
      panel: panel(givenB, [{ heb: "אם B משוחרר מאותו גובה, המרחק שלו על המשטח:", tex: "x_B", then: "גדול מ-x_A, שווה לו או קטן ממנו?" }], []),
    },
    {
      // only the moments around the hit, slowly: what is asked happens there (the bodies slide on for meters after it)
      to: (m) => m.events["d.hit"] + 0.11, pace: 30, follow: false, views: HIT_VIEWS,
      caption: "בהתנגשות אלסטית נשמרים גם התנע וגם האנרגיה הקינטית. מצאו את המהירות של B מיד אחרי, ואז את השינוי בתנע שלו.",
      panel: panel(givenD, [{ heb: "המתקף על B בהתנגשות, גודל וכיוון:", tex: "\\vec J_B = ?" }], [LEG.vf]),
    },
    {
      caption: "מתקף הוא שינוי בתנע. הגוף יוצא ממנוחה בשתי הפעמים. מה קובע את המהירות שלו בתחתית: הזווית, או הגובה שממנו הוא יצא?",
      panel: panel(givenE, [{ heb: "איזה ביטוי נכון: הקשר בין", tex: "J_1", then: "לבין" }, { tex: "J_2" }], [LEG.ve]),
    },
  ],
};
