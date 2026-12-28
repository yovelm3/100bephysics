import { spec as base } from "../../animations/q/bagrut-2016-q3";
import type { Model } from "../../animations/engine";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, tex, moving } from "./_kit";

/**
 * 2016 q3 in 3D (batch 5): a lab model of the question's track: a smooth quarter circle ABC of radius R (A level with
 * the circle's center, C at its bottom), then a rough level stretch CD. A small block is released from rest at A,
 * slides down the arc and stops at D on the rough part, 2R after C. Every place is the verified model's
 * (`base.formula()`, its two pieces: `arc:b` on the quarter circle, `floor:b` on CD, R drawn 1 m and θ 40°, as in the 2D
 * spec): the block's bottom touches the model's point, its face along the tangent.
 * Rule 2 (documented enlargement): the block is drawn 12 cm across (the question calls it a body, with no size); its
 * bottom middle is the model's point. The whole track stands on a stand 0.5 m above the lab floor.
 * Arrows: the speed at B is asked (א), so the velocity has a fixed length in every part. The two accelerations at B
 * are asked (ב radial, ג tangential): exact directions, fixed lengths, only at B in their own part. No force arrows:
 * the question gives no numbers for them (and μ is asked in ד). ה1, ה2 ask which energy graph is right: the
 * question's four graphs are in the side panel. Text never moves: the arrow carries no label (the legend names it), the
 * points A, B, C, D, θ and R stand still, and every badge stands still.
 */
const k = 1, R = 1, TH = (40 * Math.PI) / 180, Y0 = 0.5, S = 0.12;
const O: V3 = [0, Y0 + R, 0];
const P = (x: number, y: number): V3 => [x, Y0 + y, 0];
const B_AT = P(-R * Math.cos(TH), R - R * Math.sin(TH));
/** The block's middle: on the arc, half a block in from the model's point toward the center; on CD, above the point. */
export function blockAt(x: number, y: number, onArc: boolean): { at: V3; rot: number } {
  if (!onArc) return { at: P(x, y + S / 2), rot: 0 };
  const nx = 0 - x, ny = R - y, r = Math.hypot(nx, ny) || 1;
  return { at: P(x + (nx / r) * (S / 2), y + (ny / r) * (S / 2)), rot: Math.atan2(ny, nx) - Math.PI / 2 };
}
const ARC: V3[] = Array.from({ length: 61 }, (_, i) => { const a = Math.PI + (Math.PI / 2) * (i / 60); return P(R * Math.cos(a), R + R * Math.sin(a)); });

/**
 * Dust from the rough stretch: a puff left at the block's rear edge every 0.03 s of the model's own past, rising a little,
 * widening and fading within 0.24 s; thinner as the block slows down, none after it stops.
 */
function dust(m: Model, t: number): Item {
  const puffs: { at: V3; r: number; a: number }[] = [], v0 = m.state(0)["floor:b"].vx || 1;
  for (let i = Math.max(0, Math.ceil((t - 0.24) / 0.03)); i * 0.03 <= t; i++) {
    const age = (t - i * 0.03) / 0.24, b = m.state(i * 0.03)["floor:b"], z = 0.05 * Math.sin(i * 2.4);
    puffs.push({ at: P(b.x - S / 2 - 0.01, 0.012 + 0.05 * age), r: 0.015 + 0.045 * age, a: 0.5 * (b.vx / v0) * (1 - age) });
    puffs[puffs.length - 1].at[2] = z;
  }
  return { kind: "dust", id: "dust", puffs };
}

const AX = { x: { label: "t", max: 100 }, y: { label: "E", min: 0, max: 60 } };
const G = (title: string, pts: [number, number][]): Graph3 => ({ ...AX, lines: [{ pts, tone: "body" }], title });
const GRAPHS: Graph3[] = [
  G("I", [[0, 54], [72, 0]]),
  G("II", [[0, 36], [90, 36]]),
  G("III", [[0, 0], [9, 12.5], [18, 23.1], [27, 31.9], [36, 38.9], [45, 44.5], [54, 48.5], [63, 51.3], [72, 53], [81, 53.8], [90, 54]]),
  G("IV", [[0, 54], [9, 39.4], [18, 27.6], [27, 18.5], [36, 11.7], [45, 6.8], [54, 3.5], [63, 1.5], [72, 0.4], [81, 0.1], [90, 0]]),
];

const given: Row3[] = [
  { heb: "הקטע ABC חלק: רבע מעגל ברדיוס", tex: "R", then: "ו-A בגובה מרכז המעגל." },
  { heb: "הגוף", tex: "m", then: "משוחרר ממנוחה ב-A. התנגדות האוויר זניחה." },
  { heb: "הזווית בין הרדיוס ל-B לבין הרדיוס ל-A:", tex: "\\theta" },
];
const givenD: Row3[] = [...given, { heb: "הקטע CD אופקי ומחוספס. הגוף נעצר ב-D:", tex: "CD = 2R" }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של הגוף (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" }];
const LEG_A: Legend3[] = [...LEG, { tone: "ask", tex: "\\vec a", heb: "התאוצה שנשאלת, בנקודה B (האורך לא מראה את הגודל)" }];
const LEG_F: Legend3[] = [...LEG, { tone: "force", tex: "\\vec f", heb: "כוח החיכוך, נגד התנועה (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG, more?: Partial<Panel3>): Panel3 => ({ given: gv, asked: q, legend, ...more });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [0.5, 1.0, 0], dir: [0, 0, 1], span: [3.8, 1.8] },
    persp: { target: [0.5, 1.0, 0], dir: [0.12, 0.1, 1], span: [3.8, 1.8] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0.5, 0], size: [6, 4], rough: false },
    { kind: "track", id: "arcTrack", pts: [...ARC, P(0.001, 0)], width: 0.3, smooth: true, floorY: 0 },
    { kind: "track", id: "flat", pts: [P(0, 0), P(2.4, 0)], width: 0.3, smooth: false, floorY: 0 },
    { kind: "line", id: "OA", pts: [O, P(-R, R)], tone: "line", dashed: true },
    { kind: "line", id: "OB", pts: [O, B_AT], tone: "line", dashed: true },
    { kind: "line", id: "OC", pts: [O, P(0, 0)], tone: "line", dashed: true },
    { kind: "label", id: "A", at: P(-R, R), label: tex("A", "data"), offsetPx: [-16, -6] },
    { kind: "label", id: "B", at: B_AT, label: tex("B", "data"), offsetPx: [-16, 8] },
    { kind: "label", id: "C", at: P(0, 0), label: tex("C", "data"), offsetPx: [0, 18] },
    { kind: "label", id: "D", at: P(2 * R, 0), label: tex("D", "data"), offsetPx: [0, 18] },
    { kind: "label", id: "th", at: P(-0.2, R - 0.08), label: tex("\\theta", "data"), offsetPx: [0, 0] },
    { kind: "label", id: "R", at: P(0, R / 2), label: tex("R", "data"), offsetPx: [12, 0] },
  ],
  frame: (m, t, part) => {
    const onArc = part <= 2 || part === 4, b = m.state(t)[onArc ? "arc:b" : "floor:b"];
    const { at, rot } = blockAt(b.x, b.y, onArc);
    const sp = Math.hypot(b.vx, b.vy), atB = part <= 2 && t >= m.events["arc:B"] - 1e-9;
    const toO: V3 = [O[0] - B_AT[0], O[1] - B_AT[1], 0], tang: V3 = [Math.sin(TH), -Math.cos(TH), 0];
    const items: Item[] = compact([
      { kind: "box", id: "block", at, size: [S, S, S], rotZ: rot, tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      sp > 1e-6 && moving(scene, m, part, [onArc ? "arc:b" : "floor:b"], "v", [at[0], at[1] + S / 2 + 0.12, 0.16], [b.vx, b.vy, 0], 0.35),
      part === 1 && atB && asked("aR", B_AT, toO, 0.35),
      part === 2 && atB && asked("aT", [at[0] + (tang[0] * S) / 2, at[1] + (tang[1] * S) / 2, S / 2 + 0.02], tang, 0.35),
      // a little dust off the rough stretch, only behind the block
      !onArc && dust(m, t),
      // ד, ה2 (owner, 2026-12-28): the friction in crimson, against the motion, from the block's rear lower edge
      (part === 3 || part === 5) && sp > 1e-6 && asked("f", [at[0] - S / 2, Y0 + 0.02, S / 2 + 0.02], [-1, 0, 0], 0.3, undefined, "force"),
      // the measure's own text would sit over the block's way: the name stands under the line instead
      part === 3 && { kind: "dim", id: "CD", from: P(0, -0.14), to: P(2 * R, -0.14), text: "" },
      part === 3 && { kind: "label", id: "CDL", at: P(R, -0.14), label: tex("2R", "data"), offsetPx: [0, 18] },
    ]);
    const BADGE: V3 = P(1.4, 1.1);
    const Q: [string, boolean][] = [["V_B = ?", false], ["a_R = ?", false], ["a_T = ?", false], ["\\mu = ?", false], ["איזה גרף, מ-A עד C?", true], ["איזה גרף, מ-C עד D?", true]];
    const [q, hebrew] = Q[part], show = part <= 2 ? atB : true;
    if (show) items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "הקטע חלק, אז האנרגיה המכנית נשמרת. כמה גובה הגוף איבד מ-A עד B? הסתכלו על הרדיוס ל-B ועל הזווית θ.",
      panel: panel(given, [{ heb: "המהירות של הגוף בנקודה B:", tex: "V_B = ?" }]),
    },
    {
      caption: "התאוצה הרדיאלית מכוונת אל מרכז המעגל, וגודלה תלוי במהירות וברדיוס. את המהירות ב-B כבר מצאתם.",
      panel: panel(given, [{ heb: "התאוצה הרדיאלית בנקודה B:", tex: "a_R = ?" }], LEG_A),
    },
    {
      caption: "לאורך המשיק פועל רק חלק מהכובד: הכוח הנורמלי מאונך למשיק. מה הזווית בין הכובד למשיק בנקודה B?",
      panel: panel(given, [{ heb: "התאוצה המשיקית בנקודה B:", tex: "a_T = ?" }], LEG_A),
    },
    {
      stress: "חיכוך",
      caption: "ב-C יש לגוף את כל האנרגיה שאיבד בירידה, כאנרגיה קינטית. לאורך CD החיכוך לוקח את כולה. כמה עבודה עושה החיכוך בדרך של 2R?",
      panel: panel(givenD, [{ heb: "מקדם החיכוך בין הגוף למישור המחוספס:", tex: "\\mu = ?" }], LEG_F),
    },
    {
      continuous: true,
      caption: "בקטע החלק רק הכובד עושה עבודה. האנרגיה הקינטית גדלה והפוטנציאלית קטנה. מה קורה לסכום שלהן לאורך הזמן?",
      panel: panel(given, [{ heb: "איזה מהגרפים I עד IV מתאר את האנרגיה המכנית בקטע ABC?" }], LEG, { graphs: GRAPHS }),
    },
    {
      continuous: true,
      caption: "בקטע המחוספס החיכוך קבוע, אז התאוצה קבועה והגוף מאט בקצב קבוע. האם הוא עובר אותה דרך בכל שנייה? חשבו מה זה אומר על הקצב שבו האנרגיה יורדת.",
      panel: panel(givenD, [{ heb: "איזה מהגרפים I עד IV מתאר את האנרגיה המכנית בקטע CD?" }], LEG_F, { graphs: GRAPHS }),
    },
  ],
};
