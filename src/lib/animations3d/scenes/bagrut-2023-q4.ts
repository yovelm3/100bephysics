import { spec as base, MAIN, LOW, RLOOP as R, HS, NS, SL, B0, H1 } from "../../animations/q/bagrut-2023-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, measure, SKETCH_NOTE, tex, moving } from "./_kit";

/**
 * 2023 q4 in 3D (batch 7), in a lab: a smooth track on the floor, from the release point P down to A, then around a
 * vertical loop of radius R (from the trend line of the table, R ≈ 0.157 m, as in the verified 2D model) through B and
 * the top C, where a force sensor sits on the track with a lamp beside it, to D. Two verified stories (`base.formula()`,
 * joined on one clock as in 2D): "h" released from h = 1.0 m (one row of the table, א1 to ד), "l" released from h₁,
 * where the trend line crosses the h axis (ה). The descent's shape is not given; the model's curve is drawn (on a smooth
 * track only the heights matter). The model's point is where the ball touches the track; the ball (7 cm across, rule 2:
 * "a small ball", drawn so it reads on a phone) rides on the track's inner side.
 * The lamp lights when the ball presses the sensor with at least N_C,min = 0.6 N: in the run from 1.0 m it does (the
 * model's N_C there is 2mgh/R − 5mg ≈ 0.73 N), so it lights from the moment the ball reaches C; from h₁ it does not.
 * Arrows: the speed at C is asked (ה), so the velocity has a fixed length; the mass is asked (ג), so the weight has a fixed
 * length, and so has N_C (asked in א2). א1 asks for the force diagram at C: no force there. Text never moves: the arrows
 * carry no labels (the legend names them), the points' names stand still, every badge has a fixed place.
 */
const k = 1, RB = 0.035, W = 0.06;
type Path = [number, number][];
const arcLen = (p: Path) => p.reduce<number[]>((a, q, i) => (i ? [...a, a[i - 1] + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])] : [0]), []);
const LM = arcLen(MAIN), LL = arcLen(LOW);
const normalAt = (p: Path, i: number): [number, number] => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
};
const idxOf = (s: number, L: number[]) => { let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L[mid] <= s) lo = mid; else hi = mid; } return lo; };
/** The ball's middle: the model's point lifted by the ball's radius along the track's inner normal. */
export const onTrack = (x: number, y: number, s: number, low: boolean): V3 => {
  const n = normalAt(low ? LOW : MAIN, idxOf(s, low ? LL : LM));
  return [x + RB * n[0], y + RB * n[1], 0];
};
const DESC = (p: Path) => p.slice(0, 301).filter((_, i) => i % 3 === 0).map(([x, y]): V3 => [x, y, 0]);
const LOOP3: V3[] = MAIN.slice(300).filter((_, i) => i % 3 === 0 || i === MAIN.length - 301).map(([x, y]): V3 => [x, y, 0]);
const C: V3 = [0, 2 * R, 0], O: V3 = [0, R, 0];
const N_MIN = 0.6, mg = -B0 / 5;
/** The force the ball presses on the sensor at C, released from h (the trend line: 2mgh/R − 5mg). */
const NC = (h: number) => (2 * mg * h) / R - 5 * mg;

const TABLE: Row3 = { table: { rows: [{ head: "h\\,(\\text{m})", cells: HS }, { head: "N_C\\,(\\text{N})", cells: NS }] } };
const given: Row3[] = [
  { heb: "מסילה חלקה PABCD. הקטע ABCD הוא חלק ממעגל אנכי ברדיוס", tex: "R" },
  { heb: "בנקודה C, הגבוהה ביותר, יש חיישן. כוח של לפחות", tex: "N_{C,\\min}", then: "מדליק נורה." },
  { heb: "הכדור", tex: "m", then: "משוחרר ממנוחה בגובה h מעל הקרקע. אין התנגדות אוויר." },
];
const givenB: Row3[] = [...given, { heb: "המדידות מכמה גבהים:" }, TABLE];
const givenD: Row3[] = [...givenB, { tex: "N_{C,\\min} = 0.6\\,\\text{N}" }];
const givenE: Row3[] = [...givenB, { heb: "h₁: הנקודה שבה קו המגמה חותך את הציר האופקי." }];
const DRAW: Graph3 = { title: "סרטטו כאן: הכוח לפי הגובה", x: { label: "h\\,(\\text{m})", max: 1.6, ticks: [0.6, 0.8, 1.0, 1.2, 1.4] }, y: { label: "N_C\\,(\\text{N})", min: 0, max: 1.4, ticks: [0.2, 0.55, 0.75, 0.95, 1.2] }, lines: [] };
const DOTS: Graph3["lines"][number] = { pts: HS.map((h, i): [number, number] => [h, NS[i]]), tone: "force", dots: true };
const AFTER1: Graph3 = { ...DRAW, title: "דיאגרמת הפיזור של המדידות", lines: [DOTS] };
const AFTER2: Graph3 = { ...DRAW, title: "המדידות וקו המגמה", lines: [{ pts: [[H1, 0], [1.6, B0 + SL * 1.6]], tone: "data" }, DOTS] };
const L = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור (האורך לא מראה את הגודל)" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "הכובד על הכדור ב-C (האורך לא מראה את הגודל)" } as Legend3,
  N: { tone: "contact", tex: "\\vec N_C", heb: "הכוח שהחיישן מפעיל על הכדור ב-C (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [L.v], extra: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend, ...extra });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  framed: ["desc", "lowDesc"],
  views: {
    flat: { target: [-0.62, 0.55, 0], dir: [0, 0, 1], span: [1.9, 1.25] },
    persp: { target: [-0.62, 0.55, 0], dir: [0.1, 0.06, 1], span: [1.9, 1.25] },
  },
  allowNumbers: [...HS.map(String), ...NS.map(String), "1.0", "1.6", "0"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [-0.6, 0], size: [4, 2.4], rough: false },
    { kind: "track", id: "loop", pts: LOOP3, width: W, smooth: true },
    // the force sensor on top of the track at C, and its lamp on a short post beside the loop
    { kind: "box", id: "sensor", at: [0, 2 * R + 0.012, 0], size: [0.05, 0.016, W * 1.2], tone: "soft", look: "steel" },
    { kind: "line", id: "wire", pts: [[0.02, 2 * R + 0.02, 0], [0.1, 2 * R + 0.05, -0.02], [0.16, 2 * R + 0.05, -0.04]], tone: "line", width: 1 },
    { kind: "box", id: "lampPost", at: [0.16, (2 * R + 0.03) / 2, -0.04], size: [0.012, 2 * R + 0.03, 0.012], tone: "line", look: "steel" },
    { kind: "sphere", id: "O", at: O, r: 0.004, tone: "data" },
    { kind: "label", id: "nO", at: O, label: tex("O", "data"), offsetPx: [12, 0] },
    { kind: "label", id: "nA", at: [0, 0, 0], label: tex("A", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nB", at: [R, R, 0], label: tex("B", "data"), offsetPx: [16, 0] },
    { kind: "label", id: "nC", at: C, label: tex("C", "data"), offsetPx: [-14, -16] },
    { kind: "label", id: "nD", at: [-R, R, 0], label: tex("D", "data"), offsetPx: [-16, 0] },
  ],
  frame: (m, t, part) => {
    const low = part === 6, key = low ? "l" : "h", s = m.state(t)[`${key}:b`] as unknown as { x: number; y: number; vx: number; vy: number; s: number };
    const c = onTrack(s.x, s.y, s.s, low), sp = Math.hypot(s.vx, s.vy), p = low ? LOW : MAIN;
    const atC = t >= m.events[`${key}:C`] - 1e-9, h = low ? H1 : 1.0;
    const lit = atC && NC(h) >= N_MIN;
    const items: Item[] = compact([
      { kind: "track", id: low ? "lowDesc" : "desc", pts: DESC(p), width: W, smooth: true, floorY: 0 },
      { kind: "sphere", id: "ball", at: c, r: RB, tone: "body", look: "ball" },
      { kind: "sphere", id: "lamp", at: [0.16, 2 * R + 0.045, -0.04], r: 0.014, tone: lit ? "paint" : "soft" },
      { kind: "label", id: "nP", at: [p[0][0], p[0][1], 0], label: tex("P", "data"), offsetPx: [-14, -10] },
      sp > 1e-6 && (part === 6 ? asked("v", c, [s.vx, s.vy, 0], 0.14, undefined, "vel") : moving(scene, m, part, ["h:b"], "v", c, [s.vx, s.vy, 0], 0.14)),
      // at C (from א2 on): the weight and the sensor's push, both down, fixed lengths (m and N_C are asked)
      part >= 1 && part !== 6 && atC && asked("w", [c[0] - 0.006, c[1], 0], [0, -1, 0], 0.1, undefined, "weight"),
      part >= 1 && part !== 6 && atC && asked("N", [c[0] + 0.006, c[1] + RB, 0], [0, -1, 0], 0.1, undefined, "contact"),
    ]);
    const BADGE: V3 = [-0.95, 1.05, 0];
    if (part === 0 && atC) items.push(ask("ask", BADGE, "\\Sigma \\vec F_C\\;?", [0, 0]));
    if (part === 1) items.push(ask("ask", BADGE, "N_C(h) = ?", [0, 0]));
    if (part === 2 || part === 3) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: part === 2 ? "דיאגרמת פיזור?" : "קו מגמה?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 4) { items.push(...measure("R", O, [R, R, 0], "R = ?", [0, -14])); items.push(ask("ask", BADGE, "m = ?", [0, 0])); }
    if (part === 5) items.push(ask("ask", BADGE, "h_{min} = ?", [0, 0]));
    if (part === 6 && atC) items.push(ask("ask", BADGE, "v_C = ?", [0, 0]));
    // the release height, a given measure (not asked): a plain dimension line from the floor to P
    if (part !== 6) items.push({ kind: "dim", id: "hP", from: [p[0][0] - 0.06, 0.004, 0], to: [p[0][0] - 0.06, p[0][1], 0], text: "h" });
    else items.push({ kind: "dim", id: "hP", from: [p[0][0] - 0.06, 0.004, 0], to: [p[0][0] - 0.06, p[0][1], 0], text: "h_1" });
    return items;
  },
  parts: [
    {
      caption: "בנקודה C הכדור הפוך, בראש הלולאה. מי נוגע בו שם, ולאיזה כיוון הוא דוחף? ומה עוד פועל עליו תמיד?",
      panel: panel(given, [{ heb: "תרשים הכוחות על הכדור כשהוא חולף ב-C, עם השם של כל כוח ומי מפעיל אותו." }]),
    },
    {
      caption: "ב-C שני הכוחות מצביעים למרכז, ויחד הם הכוח הצנטריפטלי. את המהירות שם מוצאים משימור אנרגיה מגובה h עד גובה 2R.",
      panel: panel(given, [{ heb: "הכוח על החיישן כפונקציה של הגובה:", tex: "N_C(h) = ?" }], [L.v, L.w, L.N]),
    },
    {
      continuous: true,
      note: SKETCH_NOTE,
      caption: "כל שחרור מגובה אחר הוא נקודה אחת בדיאגרמה: הגובה על הציר האופקי, והכוח שהחיישן הראה על הציר האנכי.",
      panel: panel(givenB, [{ heb: "דיאגרמת פיזור של", tex: "N_C", then: "כפונקציה של h." }], [L.v], { drawOn: DRAW }),
      afterGraph: AFTER1,
    },
    {
      continuous: true,
      caption: "קו מגמה לא חייב לעבור דרך כל נקודה. הוא עובר באמצע ביניהן, כך שחלק מהנקודות מעליו וחלק מתחתיו.",
      panel: panel(givenB, [{ heb: "קו מגמה לדיאגרמת הפיזור." }], [L.v], { drawOn: DRAW }),
      afterGraph: AFTER2,
    },
    {
      caption: "השוו את הביטוי מסעיף א2 למשוואה של קו ישר: מה מתאים לשיפוע, ומה לנקודת החיתוך עם הציר האנכי?",
      panel: panel(givenB, [{ heb: "רדיוס המעגל ומסת הכדור:", tex: "R = ?,\\ m = ?" }], [L.v, L.w, L.N]),
    },
    {
      caption: "הנורה נדלקת רק כשהחיישן מקבל כוח גדול מספיק. מצאו על קו המגמה את הגובה שבו הכוח בדיוק מספיק.",
      panel: panel(givenD, [{ heb: "הגובה המינימלי שממנו הנורה נדלקת:", tex: "h_{min} = ?" }], [L.v, L.w, L.N]),
    },
    {
      caption: "בגובה h₁ הכוח על החיישן הוא אפס. האם זה אומר שהכדור עומד ב-C? חשבו מי מחזיק אותו אז על המעגל.",
      panel: panel(givenE, [{ heb: "האם המהירות ב-C אפס? אם לא, מה גודלה?", tex: "v_C = ?" }]),
    },
  ],
};
