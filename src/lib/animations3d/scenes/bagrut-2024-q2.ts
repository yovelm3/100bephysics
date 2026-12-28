import type { Model } from "../../animations/engine";
import { spec as base } from "../../animations/q/bagrut-2024-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, heb, SKETCH_NOTE } from "./_kit";

/**
 * 2024 q2 in 3D (batch 5): a lab bench, a crate on its rough top, a string from the crate over a pulley clamped to the
 * bench's edge and straight down, and the student who pulls its end down with a force F. Every place is the verified
 * model's (`base.formula()`): in the measured case F = 4.5 N (one of the table's rows) the crate starts from rest and
 * speeds up evenly; in ה (F = 1.5 N, below the largest static friction) it stays at rest. The string's length never
 * changes: its end goes down exactly as far as the crate moves, and the pulley turns with it.
 * The parts with the crate moving play until it has moved 0.3 m (the model's own times, `to`), so the student's hand
 * stays above the lab floor; the 2D story goes on to 0.8 m.
 * Rule 2 (documented enlargement): the crate is drawn 20 cm across (the question gives no size) and the pulley 8 cm.
 * The student is a Rocketbox person (`filmer`, her hands on the string's end).
 * Arrows: א asks to draw the forces, so it shows none. From ב on, the pull F is data (4.5 N, then 1.5 N in ה): in
 * proportion, at the string's end where the hand pulls. The acceleration is asked (ב, ה): exact direction, fixed
 * length. No friction arrow anywhere (its size gives μ, asked in ד2). Text never moves: the arrows carry no labels (the
 * legend names them), the name is painted on the crate, and every badge stands still.
 */
const k = 1, S = 0.2, RP = 0.04, PX = 0.96, EDGE = 0.92, END0 = -0.05, FLOOR = -1.25;
const PY = S / 2 - RP;
/** The crate's middle: the model's x on the bench top. */
export const crateAt = (x: number): V3 => [x, S / 2, 0];
/** The string's end, where the hand pulls: as far down below its start as the crate has moved. */
export const endAt = (x: number): V3 => [PX + RP, END0 - x, 0];
const MOVED = 0.3;
const toMoved = (m: Model) => Math.sqrt((2 * MOVED) / (m.state(0.1)["a.b"].vx / 0.1));

const TABLE: Row3 = { table: { rows: [
  { head: "F\\,(\\text{N})", cells: ["3.5", "4.0", "4.5", "5.0", "5.5"] },
  { head: "a\\,(\\text{m/s}^2)", cells: ["1.9", "2.7", "3.4", "4.2", "5.0"] },
] } };
const AX = { x: { label: "F\\,(\\text{N})", max: 6, ticks: [1, 2, 3, 4, 5, 6] }, y: { label: "a\\,(\\text{m/s}^2)", min: -4, max: 6, ticks: [-4, -2, 2, 4, 6] } };
const SCATTER: Graph3 = { ...AX, lines: [{ pts: [[3.5, 1.9], [4, 2.7], [4.5, 3.4], [5, 4.2], [5.5, 5]], tone: "data", dots: true, name: "המדידות" }], title: "המדידות מהטבלה:" };
const EMPTY: Graph3 = { ...AX, lines: [], title: "מערכת צירים לשרטוט:" };

const given: Row3[] = [
  { heb: "תיבה שמסתה", tex: "m", then: "על משטח אופקי מחוספס, ומקדם החיכוך (הסטטי והקינטי)" },
  { tex: "\\mu" },
  { heb: "החוט והגלגלת חסרי מסה. התלמידה מושכת את קצה החוט כלפי מטה בכוח", tex: "F" },
];
const givenT: Row3[] = [...given, { heb: "המדידות:" }, TABLE];
const givenE: Row3[] = [...given, { heb: "מדידה נוספת:", tex: "F = 1.5\\,\\text{N}" }];
const LEG: Legend3[] = [{ tone: "force", tex: "\\vec F", heb: "המשיכה בקצה החוט" }];
const LEG_FR: Legend3[] = [{ tone: "force", tex: "\\vec f_k", heb: "כוח החיכוך, נגד התנועה (האורך לא מראה את הגודל)" }];
const LEG_A: Legend3[] = [...LEG, { tone: "ask", tex: "\\vec a", heb: "התאוצה של התיבה (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG, g?: Partial<Panel3>): Panel3 => ({ given: gv, asked: q, legend, ...g });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 4.5 N → 0.25 m: arrows in proportion
  scale: { force: 0.055 },
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [0.55, -0.3, 0], dir: [0, 0, 1], span: [2.0, 1.5] },
    persp: { target: [0.55, -0.3, 0], dir: [0.15, 0.1, 1], span: [2.0, 1.5] },
  },
  // the axes of the student's sheet (whole newtons and m/s²), and the measurements of the table in the question's figure
  allowNumbers: ["1", "2", "3", "4", "5", "6", "3.5", "4.0", "4.5", "5.0", "5.5", "1.9", "2.7", "3.4", "4.2"],
  setting: () => [
    { kind: "ground", id: "floor", y: FLOOR, center: [0.5, 0], size: [5, 3], rough: false },
    { kind: "track", id: "bench", pts: [[-0.35, 0, 0], [EDGE, 0, 0]], width: 0.4, smooth: false, floorY: FLOOR },
    { kind: "box", id: "clamp", at: [PX - 0.01, PY - 0.03, 0], size: [0.05, 0.07, 0.03], tone: "soft", look: "steel" },
  ],
  frame: (m, t, part) => {
    const key = part === 6 ? "b.b" : "a.b", s = m.state(t)[key], x = s.x;
    const C = crateAt(x), E = endAt(x), F = part === 6 ? 1.5 : 4.5;
    const arc: V3[] = Array.from({ length: 9 }, (_, i) => { const a = Math.PI / 2 - (Math.PI / 2) * (i / 8); return [PX + RP * Math.cos(a), PY + RP * Math.sin(a), 0]; });
    const items: Item[] = compact([
      { kind: "box", id: "crate", at: C, size: [S, S, S], tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      { kind: "pulley", id: "pulley", at: [PX, PY, 0], r: RP, angle: -x / RP },
      { kind: "line", id: "string", pts: [[x + S / 2, S / 2, 0], ...arc, E], tone: "soft", width: 2 },
      { kind: "actor", id: "student", at: [PX + 0.3, FLOOR, 0.04], facing: -1, height: 1.7, pose: "reach", hands: [[E[0] + 0.012, E[1] + 0.03, 0.012], [E[0] + 0.012, E[1] - 0.03, -0.012]], character: "filmer" },
      part >= 1 && part !== 5 && exact(scene, "F", [E[0] + 0.07, E[1] - 0.05, 0], [0, -F, 0], "force", "force"),
      // ו (owner, 2026-12-28): the friction alone, in crimson, against the motion
      part === 5 && asked("f", [C[0] - S / 2, 0.015, S / 2 + 0.02], [-1, 0, 0], 0.2, undefined, "force"),
      (part === 1 || part === 6) && asked("a", [C[0], S + 0.06, 0], [1, 0, 0], 0.18),
    ]);
    const BADGE: V3 = [0.35, 0.45, 0];
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: heb("הכוחות על התיבה?", "ask"), offsetPx: [0, 0] });
    if (part === 1) items.push(ask("ask", BADGE, "a(F) = ?", [0, 0]));
    if (part === 2 || part === 3) items.push(ask("ask", BADGE, "a(F)", [0, 0]));
    if (part === 4) items.push(ask("ask", BADGE, "m = ?", [0, 0]));
    if (part === 5) items.push(ask("ask", BADGE, "\\mu = ?", [0, 0]));
    if (part === 6) items.push(ask("ask", BADGE, "a = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      to: toMoved,
      caption: "מי נוגע בתיבה? המשטח מלמטה (בשני אופנים: דוחף למעלה ומתנגד להחלקה) והחוט מקדימה. ומה פועל עליה תמיד, בלי לגעת?",
      panel: panel(given, [{ heb: "תרשים הכוחות על התיבה: שם כל כוח ומי מפעיל אותו" }], []),
    },
    {
      stress: "חיכוך",
      to: toMoved,
      caption: "החוט מעביר את המשיכה של היד אל התיבה. כתבו את החוק השני לאורך התנועה, ואת שיווי המשקל בכיוון האנכי בשביל הכוח הנורמלי. בלעדיו אין חיכוך.",
      panel: panel(given, [{ heb: "ביטוי לתאוצה כפונקציה של הכוח, בעזרת", tex: "m,\\ \\mu,\\ g" }, { tex: "a(F) = ?" }], LEG_A),
    },
    {
      to: toMoved,
      note: SKETCH_NOTE,
      caption: "כל משיכה בכוח אחר נותנת תאוצה אחרת. כל שורה בטבלה היא נקודה אחת במערכת הצירים: הכוח על הציר האופקי, התאוצה על האנכי.",
      panel: panel(givenT, [{ heb: "דיאגרמת פיזור של התאוצה כפונקציה של הכוח" }], LEG, { drawOn: EMPTY }),
    },
    {
      to: toMoved,
      caption: "הנקודות כמעט על קו אחד. הקו הכי מתאים עובר ביניהן, עם בערך אותו מספר נקודות מעליו ומתחתיו, ולא חייב לעבור בראשית.",
      panel: panel(givenT, [{ heb: "הקו הישר שמתאים לנקודות ביותר (קו מגמה)" }], LEG, { graph: SCATTER }),
    },
    {
      to: toMoved,
      caption: "השוו את הביטוי מסעיף ב לקו ישר. מה עומד מול F, ומה זה אומר על השיפוע של הקו?",
      panel: panel(givenT, [{ heb: "המסה של התיבה:", tex: "m = ?" }], LEG, { graph: SCATTER }),
    },
    {
      stress: "חיכוך",
      to: toMoved,
      caption: "המשיכו את הקו שמאלה עד הציר האנכי. בביטוי מסעיף ב, איזה חלק לא תלוי ב-F בכלל? שם מסתתר מקדם החיכוך.",
      panel: panel(givenT, [{ heb: "מקדם החיכוך בין התיבה למשטח:", tex: "\\mu = ?" }], LEG_FR, { graph: SCATTER }),
    },
    {
      still: 0,
      caption: "משיכה חלשה במיוחד. לפני שמציבים בביטוי מסעיף ב, בדקו: האם הכוח הזה בכלל מצליח לנצח את החיכוך הסטטי הגדול ביותר?",
      panel: panel(givenE, [{ heb: "התאוצה של התיבה במקרה הזה:", tex: "a = ?" }], LEG_A, { graph: SCATTER }),
    },
  ],
};
