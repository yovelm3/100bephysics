import { Ax, Bx, spec as base, trackY } from "../../animations/q/bagrut-2010-q4";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, measure, moving, tex } from "./_kit";

/**
 * 2010 q4 in 3D (batch 10), in a lab: a block let go at A runs down the smooth track to B and up to C, crosses the rough
 * level part CD, presses the spring up to F, and comes back. Every place is the verified model's (`base.formula()`,
 * checked step by step): on the curve and on CD the model's point is the middle of the block's lower face. The track is
 * the model's own curve (`trackY`), so the block follows it exactly; it tilts with the track and is raised by the few
 * millimetres that keep both its edges on the curved dip.
 * The spring's loose end stands half a block past D, so it is touched exactly when the model's point is at D, and it is
 * pressed by the model's own 0.1 m (to scale, not enlarged).
 * Rule 2: the block is drawn 18 cm across on a 5 m track (no size in the question).
 * Arrows: the speeds at C and D are asked: the velocity grows and shrinks relative to the part's fastest moment
 * (`moving`). ב2 and ד: friction, crimson, against the motion, only on CD, fixed length. ג, ה: the spring's push, fixed.
 * א asks which energies are zero: the stops are only named (B, C, D, F). ה ends at the deepest press. Text never moves.
 */
const k = 1, S = 0.18, HC = 1, HA = 3, L = 1, WALL = 1.5 + S / 2, Y0 = 0.1;
const surf = (x: number) => (x < 0 ? trackY(Math.max(Ax, x)) : HC);
/** The block for the model's point x: the tilt of the track there, and the block's middle above it. */
export const blockAt = (x: number, y: number): { at: V3; tilt: number } => {
  const e = 1e-4, tilt = x <= Ax + 2 * e ? Math.atan2(surf(Ax + e) - surf(Ax), e) : Math.atan2(surf(x + e) - surf(x - e), 2 * e), c = Math.cos(tilt), s = Math.sin(tilt);
  // how far the lower face must rise, along its normal, to clear the curve under it
  let up = 0;
  for (const d of [-1, -0.5, 0.5, 1]) { const px = x + (d * S * c) / 2, py = y + (d * S * s) / 2; if (px > Ax) up = Math.max(up, (surf(px) - py) * c); }
  const h = S / 2 + up;
  return { at: [x - s * h, Y0 + y + c * h, 0], tilt };
};
const TRACK: V3[] = Array.from({ length: 121 }, (_, i) => { const x = Ax + ((0 - Ax) * i) / 120; return [x, Y0 + trackY(x), 0]; });

const given: Row3[] = [
  { heb: "ABC חלק. CD אופקי ומחוספס, עם מקדם חיכוך", tex: "\\mu_k" },
  { heb: "ב-D קפיץ רפוי. המשטח שמתחתיו חלק." },
  { heb: "הגוף משוחרר ממנוחה ב-A, ונעצר לרגע ב-F." },
];
const data: Row3[] = [...given, { tex: "CD = 1\\,\\text{m},\\ DF = 0.1\\,\\text{m},\\ m = 1.5\\,\\text{kg}" }, { tex: "H = 3\\,\\text{m},\\ h = 1\\,\\text{m},\\ \\mu_k = 0.3" }];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף" };
const FK: Legend3 = { tone: "force", tex: "\\vec f_k", heb: "החיכוך, נגד התנועה (האורך לא מראה את הגודל)" };
const FE: Legend3 = { tone: "contact", tex: "\\vec F_e", heb: "הקפיץ דוחף את הגוף (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [V]): Panel3 => ({ given: gv, asked: q, legend });
const TABLE: Row3 = { table: { rows: [
  { head: "", cells: ["A", "B", "C", "D", "F"] },
  { head: "E_k", cells: ["0", "", "", "", ""] },
  { head: "U_G", cells: ["+", "", "", "", ""] },
  { head: "U_{sp}", cells: ["0", "", "", "", ""] },
] } };

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [-0.6, 1.5, 0], dir: [0, 0, 1], span: [5, 3.6] },
    persp: { target: [-0.6, 1.5, 0], dir: [0.1, 0.05, 1], span: [5, 3.6] },
  },
  place: (x, y) => [x, Y0 + y, 0],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [-0.6, 0], size: [11, 6], rough: false },
    { kind: "track", id: "ABC", pts: TRACK, width: 0.3, smooth: true, floorY: 0 },
    { kind: "track", id: "CD", pts: [[0, Y0 + HC, 0], [L, Y0 + HC, 0]], width: 0.3, smooth: false, floorY: 0 },
    { kind: "track", id: "DF", pts: [[L, Y0 + HC, 0], [WALL, Y0 + HC, 0]], width: 0.3, smooth: true, floorY: 0 },
    { kind: "box", id: "wall", at: [WALL + 0.04, Y0 + HC + 0.12, 0], size: [0.08, 0.5, 0.34], tone: "soft", look: "steel" },
    { kind: "line", id: "MN", pts: [[Ax - 0.35, Y0, 0.16], [WALL, Y0, 0.16]], tone: "data", dashed: true },
    { kind: "label", id: "nM", at: [Ax - 0.35, Y0, 0.16], label: tex("M", "data"), offsetPx: [-6, -14] },
    { kind: "label", id: "nN", at: [WALL, Y0, 0.16], label: tex("N", "data"), offsetPx: [6, -14] },
    ...([["A", Ax, HA, -18, 4], ["B", Bx, 0, 0, 20], ["C", 0, HC, 0, 20], ["D", L, HC, -4, 20], ["F", L + 0.1, HC, 8, 20]] as const).map(([n, x, y, dx, dy]): Item => ({ kind: "label", id: `n${n}`, at: [x, Y0 + y, 0.16], label: tex(n, "data"), offsetPx: [dx, dy] })),
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, { at: C, tilt } = blockAt(b.x, b.y), back = C[0] + S / 2, press = b.x > L, front = Math.max(L, b.x) + S / 2;
    const n: V3 = [-Math.sin(tilt), Math.cos(tilt), 0], onCD = b.x > 1e-6 && b.x < L - 1e-6 && Math.abs(b.vx) > 1e-6, ySp = Y0 + HC + S / 2;
    const items: Item[] = compact([
      { kind: "box", id: "block", at: C, size: [S, S, S], rotZ: tilt, tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      { kind: "box", id: "cap", at: [front + 0.008, ySp, 0], size: [0.016, 0.13, 0.13], tone: "line", look: "steel" },
      { kind: "spring", id: "spring", from: [front + 0.016, ySp, 0], to: [WALL, ySp, 0], coils: 9, radius: 0.045, wire: 0.009, tone: "line" },
      moving(scene, m, part, ["b"], "v", [C[0] + n[0] * S * 0.85, C[1] + n[1] * S * 0.85, 0], [b.vx, b.vy, 0], 0.55),
      (part === 2 || part === 4) && onCD && asked("f", [C[0] - (Math.sign(b.vx) * S) / 2, Y0 + HC + 0.015, S / 2 + 0.01], [-Math.sign(b.vx), 0, 0], 0.32, undefined, "force"),
      (part === 3 || part === 5) && press && asked("Fe", [back, ySp, S / 2 + 0.02], [-1, 0, 0], 0.34, undefined, "contact"),
      part !== 4 && { kind: "dim", id: "H", from: [Ax - 0.35, Y0, 0], to: [Ax - 0.35, Y0 + HA, 0], text: part === 0 ? "H" : "3\\,\\text{m}" },
      { kind: "dim", id: "h", from: [0.42, Y0, 0.16], to: [0.42, Y0 + HC - 0.06, 0.16], text: part === 0 ? "h" : "1\\,\\text{m}" },
    ]);
    const BADGE: V3 = [0.35, Y0 + 2.45, 0];
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    if (part === 0) lab("אילו אנרגיות בכל נקודה?");
    if (part === 1) items.push(ask("ask", BADGE, "V_C = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "V_D = ?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "K = ?", [0, 0]));
    if (part === 4) {
      const top = m.state(m.events.top).b;
      if (t >= m.events.top - 1e-9) items.push(...measure("hUp", [top.x - 0.3, Y0, 0], [top.x - 0.3, Y0 + top.y, 0], "h_{\\max} = ?", [-14, 0]));
      else items.push(ask("ask", BADGE, "h_{\\max} = ?", [0, 0]));
    }
    if (part === 5) lab("קפיץ קשה יותר: מה הגובה?");
    return items;
  },
  parts: [
    {
      continuous: true,
      holds: (m) => ([["B", Bx, 0], ["C1", 0, HC], ["D", L, HC], ["F", L + 0.1, HC]] as const).map(([e, x, y]) => ({ at: m.events[e], label: `הנקודה ${e[0]}`, where: [x, y] as [number, number] })),
      caption: "בכל עצירה שאלו שלוש שאלות: האם הגוף זז? האם הוא מעל המישור MN? האם הקפיץ מכווץ?",
      panel: panel([...given, TABLE], [{ heb: "השלימו בטבלה: +", then: "אם האנרגיה לא אפס, ו-0 אם היא אפס." }]),
    },
    {
      caption: "מ-A עד C הכול חלק, אז אין מי שייקח אנרגיה. השוו רק את ההתחלה ואת הסוף: כמה גובה הגוף איבד בסך הכול?",
      panel: panel(data, [{ heb: "המהירות בנקודה C, בדרך אל F:", tex: "V_C = ?" }]),
    },
    {
      stress: "חיכוך",
      caption: "בקטע CD פועל חיכוך, והגוף מאט. הגובה לא משתנה כאן, אז כל מה שהחיכוך לוקח בא מהאנרגיה הקינטית.",
      panel: panel(data, [{ heb: "המהירות בנקודה D, בדרך אל F:", tex: "V_D = ?" }], [V, FK]),
    },
    {
      caption: "מתחת לקפיץ המשטח חלק. ב-F הגוף עומד לרגע. לאן עברה כל האנרגיה הקינטית שהייתה לו ב-D?",
      panel: panel(data, [{ heb: "קבוע הקפיץ:", tex: "K = ?" }], [V, FE]),
    },
    {
      stress: "חיכוך",
      caption: "הקפיץ מחזיר את כל האנרגיה שאגר. אבל בדרך חזרה מחכה שוב הקטע המחוספס, והחיכוך לוקח ממנה עוד פעם.",
      panel: panel(data, [{ heb: "הגובה שאליו הגוף עולה אחרי שעזב את הקפיץ:", tex: "h_{\\max} = ?" }], [V, FK]),
    },
    {
      to: (m) => m.events.F,
      caption: "קפיץ קשה יותר מתכווץ פחות. אבל כמה אנרגיה מגיעה אליו, וכמה הוא מחזיר? מה מכל זה באמת קובע את הגובה?",
      panel: panel([...given, { heb: "מחליפים לקפיץ באותו אורך, עם קבוע גדול יותר." }], [{ heb: "הגובה שאליו הגוף יעלה: קטן מבסעיף ד, גדול ממנו או שווה לו?" }], [V, FE]),
    },
  ],
};
