import { spec as base } from "../../animations/q/bagrut-2011-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, cornerPose, heb, measure, moving, SKETCH_NOTE, tex } from "./_kit";

/**
 * 2011 q4 in 3D (batch 10), in a lab: a crate let go on a track ABCD: a smooth slope AB, a rough level part BC and a
 * smooth rise to D. The verified model (`base.formula()`): x is the distance along the track from A; "h11", from
 * H_A = 1.1 m (up to D), and "low", from D's own height. As in the 2D model the slopes are straight (45° and 30°); the
 * answers do not depend on their shape. The model's point is the middle of the crate's lower face; at the corners B and C
 * the crate turns gradually (`cornerPose`).
 * Rule 2: the crate is drawn 12 cm across on a 3 m track (no size in the question).
 * א2 asks whether the crate reaches D from D's height: the part ends as it enters BC, so the picture never shows the answer.
 * Arrows: V_D is asked: the velocity grows and shrinks in proportion to the part's fastest moment (`moving`). ד: the
 * friction, crimson, against the motion, only on BC, fixed length. Text never moves.
 */
const k = 1, S = 0.12, Y0 = 0.08, LBC = 1, HD = 0.3, a1 = Math.PI / 4, a3 = Math.PI / 6, HTOP = 1.28;
const B: V3 = [0, Y0, 0], C: V3 = [LBC, Y0, 0], D: V3 = [LBC + HD / Math.tan(a3), Y0 + HD, 0];
/** The crate at the model's distance x along the track, let go from the height HA. */
export const pose = (HA: number, x: number) => {
  const d = x - HA / Math.sin(a1);
  return d < LBC / 2 ? cornerPose(B, d, S, -a1, 0) : cornerPose(C, d - LBC, S, 0, a3);
};
const given: Row3[] = [
  { heb: "AB ו-CD חלקים. ב-BC יש חיכוך." },
  { heb: "הגוף משוחרר ממנוחה בנקודה A, בגובה", tex: "H_A" },
  { heb: "בכל פעם משנים את הגובה ומודדים את המהירות ב-D." },
];
const HAS = ["0.6", "0.7", "0.8", "0.9", "1.2"], VDS = ["1.45", "2.00", "2.50", "2.80", "3.75"];
const TABLE: Row3 = { table: { rows: [{ head: "H_A\\,(\\text{m})", cells: HAS }, { head: "V_D\\,(\\text{m/s})", cells: VDS }] } };
const TABLE2: Row3 = { table: { rows: [...TABLE.table!.rows, { head: "V_D^2\\,(\\text{m}^2/\\text{s}^2)", cells: ["", "", "", "", ""] }] } };
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף" };
const FK: Legend3 = { tone: "force", tex: "\\vec f_k", heb: "החיכוך, נגד התנועה (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [V], more: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend, ...more });
const G2: Graph3 = { x: { label: "H_A\\,(\\text{m})", max: 1.4, ticks: [0.6, 0.8, 1.2] }, y: { label: "V_D^2\\,(\\text{m}^2/\\text{s}^2)", min: 0, max: 16, ticks: [] }, lines: [] };

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0.2, 0.65, 0], dir: [0, 0, 1], span: [3.5, 1.7] },
    persp: { target: [0.2, 0.65, 0], dir: [0.1, 0.06, 1], span: [3.5, 1.7] },
  },
  allowNumbers: ["0.6", "0.7", "0.8", "0.9", "1.2", "1.45", "2.00", "2.50", "2.80", "3.75"],
  setting: () => {
    const up = (h: number): V3 => [LBC + h / Math.tan(a3), Y0 + h, 0];
    return [
      { kind: "ground", id: "floor", y: 0, center: [0.2, 0], size: [7, 4], rough: false },
      { kind: "track", id: "AB", pts: [[-HTOP, Y0 + HTOP, 0], B], width: 0.24, smooth: true, floorY: 0 },
      { kind: "track", id: "BC", pts: [B, C], width: 0.24, smooth: false, floorY: 0 },
      { kind: "track", id: "CD", pts: [C, up(HD + 0.16)], width: 0.24, smooth: true, floorY: 0 },
      { kind: "label", id: "nB", at: [B[0], B[1], 0.13], label: tex("B", "data"), offsetPx: [0, 18] },
      { kind: "label", id: "nC", at: [C[0], C[1], 0.13], label: tex("C", "data"), offsetPx: [0, 18] },
      { kind: "sphere", id: "ptD", at: [D[0], D[1], 0.13], r: 0.018, tone: "data" },
      { kind: "label", id: "nD", at: [D[0], D[1], 0.13], label: tex("D", "data"), offsetPx: [16, 14] },
    ];
  },
  frame: (m, t, part) => {
    const low = part === 1, HA = low ? HD : 1.1, key = low ? "low.b" : "h11.b", b = m.state(t)[key], p = pose(HA, b.x), A: V3 = [-HA, Y0 + HA, 0];
    const dir: V3 = [Math.cos(p.tilt), Math.sin(p.tilt), 0], onBC = p.foot[0] > 0 && p.foot[0] < LBC && b.vx > 1e-6;
    const items: Item[] = compact([
      { kind: "box", id: "crate", at: p.center, size: [S, S, S], rotZ: p.tilt, tone: "body", look: "crate", label: { tex: "M", tone: "text", onBody: true } },
      b.vx > 1e-6 && moving(scene, m, part, [key], "v", [p.center[0] + p.n[0] * S, p.center[1] + p.n[1] * S, 0], [dir[0] * b.vx, dir[1] * b.vx, 0], 0.4),
      part === 5 && onBC && asked("f", [p.center[0] - S / 2, Y0 + 0.012, S / 2 + 0.01], [-1, 0, 0], 0.28, undefined, "force"),
      { kind: "label", id: "nA", at: A, label: tex("A", "data"), offsetPx: [-16, 8] },
      low && { kind: "line", id: "same", pts: [[-HD, Y0 + HD, 0.14], [D[0], D[1], 0.14]], tone: "data", dashed: true },
    ]);
    const xH = -HTOP - 0.12, BADGE: V3 = [0.75, 1.15, 0];
    if (part === 4) items.push(...measure("HAmin", [xH, 0.005 + Y0, 0], [xH, Y0 + HA, 0], "H_{A,\\min} = ?", [36, -14]));
    else items.push({ kind: "dim", id: "HA", from: [low ? -HD - 0.3 : xH, Y0, 0], to: [low ? -HD - 0.3 : xH, Y0 + HA, 0], text: part === 5 ? "1.1\\,\\text{m}" : "H_A" });
    if (part === 5) items.push({ kind: "dim", id: "hD", from: [D[0] + 0.35, Y0, 0], to: [D[0] + 0.35, D[1], 0], text: "0.3\\,\\text{m}" });
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    if (part === 0) lab("למה הגובה משנה?");
    if (part === 1) lab("האם יגיע ל-D?");
    if (part === 2) items.push(ask("ask", BADGE, "V_D^2 = ?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "V_D^2(H_A)\\;?", [0, 0]));
    if (part === 5) items.push(ask("ask", BADGE, "W_f = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "גובה הוא אנרגיה שמחכה. ככל שמשחררים את הגוף מגבוה יותר, מה יש לו יותר בתחילת הדרך, ומה זה הופך להיות בסוף?",
      panel: panel(given, [{ heb: "למה שינוי של", tex: "H_A", then: "משנה את" }, { tex: "V_D", then: "?" }]),
    },
    {
      to: (m) => m.events["low.B"] + 0.05,
      caption: "הפעם A ו-D באותו גובה בדיוק. בלי חיכוך זה היה מספיק בדיוק. אבל בדרך מחכה הקטע BC. מה הוא לוקח?",
      panel: panel([...given.slice(0, 2), { heb: "הפעם הגובה של A שווה לגובה של D." }], [{ heb: "האם הגוף יגיע ל-D? נמקו." }]),
    },
    {
      caption: "העלו בריבוע כל מהירות בטבלה. בסעיף הבא תראו למה דווקא הריבוע של המהירות נוח יותר מהמהירות עצמה.",
      panel: panel([...given, TABLE2], [{ heb: "השורה של ריבועי המהירויות בטבלה." }]),
    },
    {
      note: SKETCH_NOTE,
      caption: "סמנו חמש נקודות, והעבירו קו ישר שעובר קרוב לכולן. אל תניחו מראש שהקו עובר בראשית הצירים.",
      panel: panel([...given, TABLE], [{ heb: "גרף של", tex: "V_D^2", then: "לפי" }, { tex: "H_A" }], [V], { drawOn: { ...G2, title: "מערכת הצירים שלכם" } }),
      afterGraph: { ...G2, title: "ריבוע המהירות ב-D לפי הגובה של A", y: { ...G2.y, ticks: [5, 10, 15] }, lines: [{ pts: [[0.6, 2.1025], [0.7, 4], [0.8, 6.25], [0.9, 7.84], [1.2, 14.0625]], tone: "vel", dots: true }, { pts: [[0.495, 0], [1.29, 15.9]], tone: "data" }] },
    },
    {
      caption: "אם משחררים בדיוק מהגובה המזערי, הגוף מגיע ל-D ונעצר שם. איזו נקודה בגרף מתארת מהירות אפס ב-D?",
      panel: panel([...given, TABLE], [{ heb: "הגובה המזערי שממנו הגוף מגיע ל-D." }]),
    },
    {
      stress: "חיכוך",
      caption: "רק החיכוך לוקח אנרגיה בדרך. השוו את האנרגיה ב-A לאנרגיה ב-D. את המהירות ב-D אפשר לקרוא מהגרף.",
      panel: panel([given[0], { heb: "הנתונים:", tex: "H_A = 1.1\\,\\text{m},\\ h_D = 0.3\\,\\text{m}" }, { tex: "M = 0.2\\,\\text{kg}" }], [{ heb: "העבודה של כוח החיכוך על הגוף:", tex: "W_f = ?" }], [V, FK]),
    },
  ],
};
