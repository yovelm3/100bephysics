import { TRACK, spec as base } from "../../animations/q/bagrut-2021-q5";
import type { Graph3, Item, Legend3, Panel3, Part3, Row3, Scene3D, V3 } from "../types";
import { impact, ask, asked, compact, tex, cornerPose } from "./_kit";

/**
 * 2021 q5 in 3D (batch 8), in a lab: a smooth track ABCD on the floor (AB level, BC a short rise, CD level and higher).
 * The verified story (`base.formula()`): cart 1 (2 kg) at 1.875 m/s hits cart 2 at rest, head-on and elastic; cart 2
 * goes on at 1.25 m/s (given), climbs BC (the rise is not given: 5 cm on a 10° slope, the model's) and goes on along CD.
 * The model's points: cart 1's front face and cart 2's back face, so the two carts touch exactly at the hit; on the
 * track each cart's middle stays on the track half a cart ahead of (cart 2) or behind (cart 1) that point, and the cart
 * tilts with the track under its middle.
 * Rule 2: lab carts of 16 cm (cart 1) and 20 cm (cart 2), the question gives no sizes.
 * Arrows: cart 1's speed is asked (ג), and the speeds after the hit give the graph of ה away, so every velocity has a
 * fixed length. No force arrows: the force graph of the hit is in the side panel, and ד asks for the force on cart 1
 * (an arrow pair at the hit would be the answer). Text never moves: the arrows carry no label (the legend names them),
 * the names are painted on the carts, the points' names and the badges stand still.
 */
const k = 1, { xB, hC, th } = TRACK, Ls = hC / Math.sin(th), xC = xB + Ls * Math.cos(th), L1 = 0.16, L2 = 0.2, END = 2.3, X0 = -0.6;
/** A point on the track at arc length s from x = 0 (B at s = xB), with the track's angle there. */
export const onTrack = (s: number): { at: V3; tilt: number } =>
  pose(s, 0);
/** The same for a cart of length `len`: it tips bit by bit as it passes B and C. */
const pose = (s: number, len: number): { at: V3; tilt: number } => {
  const p = s < xB + Ls / 2 ? cornerPose([xB, 0, 0], s - xB, len, 0, th) : cornerPose([xC, hC, 0], s - xB - Ls, len, th, 0);
  return { at: p.foot, tilt: p.tilt };
};
/** The arc length of a model point (x, y) on the track. */
const arc = (x: number, y: number) => (x <= xB ? x : x < xC - 1e-9 && y < hC - 1e-9 ? xB + (x - xB) / Math.cos(th) : xB + Ls + (x - xC));
/** Cart 1's middle (half a cart behind its front face) and cart 2's middle (half a cart ahead of its back face). */
export const cart1At = (x: number) => pose(x - L1 / 2, L1);
export const cart2At = (x: number, y: number) => pose(arc(x, y) + L2 / 2, L2);

const AX = { x: { label: "t\\,(\\text{ms})", max: 1.15, ticks: [1] }, y: { label: "F\\,(10^{4}\\,\\text{N})", min: 0, max: 1.2, ticks: [1] } };
const FG: Graph3 = { ...AX, lines: [{ pts: [[0, 0], [0.5, 1], [1, 0]], tone: "body" }], title: "תרשים 2: הכוח של קרונית 1 על קרונית 2" };
const VX = { x: { label: "t", max: 1 }, y: { label: "v", min: 0, max: 1 } };
const V = (title: string, pts: [number, number][]): Graph3 => ({ ...VX, lines: [{ pts, tone: "body" }], title });
const VGRAPHS: Graph3[] = [
  V("(1)", [[0, 0.75], [0.35, 0.75], [0.55, 0.45], [1, 0.45]]),
  V("(2)", [[0, 0.45], [0.35, 0.45], [0.55, 0.75], [1, 0.75]]),
  V("(3)", [[0, 0.8], [0.3, 0.8], [0.3, 0.6], [0.6, 0.6], [0.6, 0.4], [1, 0.4]]),
];
const given: Row3[] = [
  { heb: "מסילה חלקה ABCD. קרונית 1,", tex: "m_1 = 2\\,\\text{kg}", then: ", נעה ימינה על AB" },
  { heb: "במהירות", tex: "v_1", then: "ומתנגשת התנגשות מצח אלסטית בקרונית 2, שעומדת במנוחה." },
  { heb: "תרשים 2: הכוח שקרונית 1 מפעילה על קרונית 2 בזמן ההתנגשות." },
];
const givenB: Row3[] = [...given, { heb: "אחרי ההתנגשות קרונית 2 נעה ימינה ב-", tex: "u_2 = 1.25\\,\\text{m/s}" }];
const givenE: Row3[] = [...givenB, { heb: "אחר כך קרונית 2 עולה לקטע BC, וממשיכה על הקטע CD." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v_1,\\ \\vec v_2", heb: "המהירויות של הקרוניות (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], graphs: Graph3[] = [FG]): Panel3 => ({ given: gv, asked: q, legend: LEG, graphs });

/** א to ד are about the hit alone, so their fixed picture holds the stretch around it, not the whole track (owner, 2026-12-30: bodies large enough to see). */
const HIT_PART: Pick<Part3, "follow" | "views"> = { follow: false, views: {
  flat: { target: [0.65, 0.2, 0], dir: [0, 0, 1], span: [1.75, 0.75] },
  persp: { target: [0.65, 0.2, 0], dir: [0.1, 0.08, 1], span: [1.75, 0.75] },
} };

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0.85, 0.2, 0], dir: [0, 0, 1], span: [3.1, 0.6] },
    persp: { target: [0.85, 0.2, 0], dir: [0.1, 0.1, 1], span: [3.1, 0.6] },
  },
  framed: ["track"],
  allowNumbers: ["2", "1.25", "1"],
  setting: () => [
    { kind: "ground", id: "floor", y: -0.03, center: [0.8, 0], size: [6, 3], rough: false },
    { kind: "track", id: "track", pts: [[X0, 0, 0], [xB, 0, 0], [xC, hC, 0], [END, hC, 0]], width: 0.18, smooth: true, floorY: -0.03 },
    { kind: "label", id: "nA", at: [X0 + 0.05, 0, 0.12], label: tex("A", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nB", at: [xB, 0, 0.12], label: tex("B", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nC", at: [xC, hC, 0.12], label: tex("C", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nD", at: [END - 0.05, hC, 0.12], label: tex("D", "data"), offsetPx: [0, 16] },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), c1 = cart1At(s.c1.x), c2 = cart2At(s.c2.x, s.c2.y), hit = t >= m.events.hit - 1e-9;
    const v2 = Math.hypot(s.c2.vx, s.c2.vy);
    const items: Item[] = compact([
      { kind: "vehicle", id: "cart1", at: c1.at, len: L1, look: "cart", tone: "paint", facing: 1, tilt: c1.tilt, label: { tex: "1", tone: "text", onBody: "only" } },
      { kind: "vehicle", id: "cart2", at: c2.at, len: L2, look: "cart", tone: "paint2", facing: 1, tilt: c2.tilt, label: { tex: "2", tone: "text", onBody: "only" } },
      Math.abs(s.c1.vx) > 1e-6 && asked("v1", [c1.at[0], 0.16, 0], [Math.sign(s.c1.vx), 0, 0], 0.22, undefined, "vel"),
      v2 > 1e-6 && asked("v2", [c2.at[0], c2.at[1] + 0.18, 0], [s.c2.vx / v2, s.c2.vy / v2, 0], 0.22, undefined, "vel"),
    ]);
    const BADGE: V3 = [part < 4 ? 0.65 : 0.85, 0.42, 0], HIT: V3 = [0.5, 0.12, 0];
    const boom = impact(scene, m, part, "boom", [0.5, 0.035, 0.08], t, m.events.hit, 0.11);
    if (boom) items.push(boom);
    if (part === 0) { if (hit) items.push(ask("ask", HIT, "J = ?", [0, -40])); }
    if (part === 1) items.push(ask("ask", BADGE, "m_2 = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "v_1 = ?", [0, 0]));
    if (part === 3) { if (hit) items.push(ask("ask", HIT, "F_{21}(t)\\;?", [0, -40])); }
    if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "איזה גרף מתאר את גודל המהירות?", tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      ...HIT_PART,
      caption: "השטח מתחת לגרף כוח-זמן הוא מכפלה של כוח בזמן. איזה גודל פיזיקלי שווה למכפלה הזאת, ומה הוא משנה?",
      panel: panel(given, [{ heb: "איזה גודל פיזיקלי מייצג השטח בין העקומה בתרשים 2 לבין ציר הזמן?" }]),
    },
    {
      ...HIT_PART,
      caption: "המתקף שקרונית 2 קיבלה שווה לשינוי בתנע שלה. היא התחילה במנוחה, ואתם יודעים את המהירות שלה אחרי.",
      panel: panel(givenB, [{ heb: "המסה של קרונית 2:", tex: "m_2 = ?" }]),
    },
    {
      ...HIT_PART,
      caption: "בהתנגשות אלסטית נשמרים שני דברים. כתבו משוואה לכל אחד מהם, עם המהירויות לפני ואחרי של שתי הקרוניות.",
      panel: panel(givenB, [{ heb: "שתי משוואות לחישוב המהירות של קרונית 1 לפני ההתנגשות, עם הערכים (בלי לפתור):", tex: "v_1 = ?" }]),
    },
    {
      ...HIT_PART,
      caption: "באותו רגע שקרונית 1 דוחפת את קרונית 2, גם קרונית 2 דוחפת את קרונית 1. איזה חוק של ניוטון קובע את הגודל והכיוון?",
      panel: panel(givenB, [{ heb: "העתיקו את תרשים 2, והוסיפו עקומה של הכוח שקרונית 2 מפעילה על קרונית 1." }]),
    },
    {
      continuous: true,
      caption: "בעלייה BC הכובד מושך אחורה, ועל CD שוב אין כוח שקול. מה קורה לגודל המהירות בכל קטע?",
      panel: panel(givenE, [{ heb: "איזה מהגרפים (1) עד (3) מתאר את גודל המהירות של קרונית 2, מסוף ההתנגשות ועד D?" }], VGRAPHS),
    },
  ],
};
