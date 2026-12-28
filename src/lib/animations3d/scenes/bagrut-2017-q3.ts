import { spec as base } from "../../animations/q/bagrut-2017-q3";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact } from "./_kit";

/**
 * 2017 q3 in 3D (batch 4): two crates on a smooth lab bench, A (300 g) on the left and B (100 g) on the right, a light
 * spring compressed between them (480 N/m, from 20 cm to 10 cm), and a thread tied between the rods on the crates. The
 * thread breaks at t = 0, the spring pushes them apart, and they move off at constant speeds. Every place is the verified
 * model's (`base.formula()`): its a.x and b.x are the spring's two ends, so A's right face is at a.x and B's left face at
 * b.x. When the crates leave the spring it stays where it was, at its free length, on the bench (it falls straight down).
 * On the left, the slope of ד rises to C, 0.1 m above the bench (the model ends before A gets there).
 * Documented enlargement (rule 2): A is drawn as a 12 cm crate and B as a 9 cm one (real ones would be 7 and 5 cm), so
 * the painted names read on a phone; the faces the spring touches are the model's.
 * Arrows: the speeds are asked (ג), so both velocities have the exact direction and a fixed length in every part. ה asks
 * how a pendulum hangs on A: the picture is that answer, so no pendulum is drawn. Text never moves: no labels on moving
 * arrows (the legend names them); the names are painted on the crates; the badges stand still.
 */
const k = 1, WA = 0.12, WB = 0.09, ROD = 0.12;
/** The crates' middles: A to the left of the spring's left end, B to the right of its right end. */
export const crateA = (ax: number): V3 => [ax - WA / 2, WA / 2, 0];
export const crateB = (bx: number): V3 => [bx + WB / 2, WB / 2, 0];
const RAMP0 = -0.75, RAMP1 = -1.25, RAMPH = 0.25, HC = 0.1;
const C_AT: V3 = [RAMP0 + ((RAMP1 - RAMP0) * HC) / RAMPH, HC, 0];

const given: Row3[] = [
  { heb: "משטח אופקי חלק. המסות:", tex: "m_A = 300\\,\\text{g},\\ m_B = 100\\,\\text{g}" },
  { heb: "קבוע הקפיץ:", tex: "K = 480\\,\\text{N/m}" },
  { heb: "אורך הקפיץ המכווץ", tex: "10\\,\\text{cm}", then: "והאורך הרפוי 20 cm." },
  { heb: "החוט נקרע, הקפיץ דוחף את התיבות, והן נעות במהירויות קבועות." },
];
const givenAB: Row3[] = [{ heb: "המערכת: שתי התיבות והקפיץ, מהרגע שהחוט נקרע עד שהתיבות עוזבות את הקפיץ." }, ...given];
const givenD: Row3[] = [...given, { heb: "A עולה במדרון עד C, בגובה", tex: "h_C = 0.1\\,\\text{m}", then: "וגולשת חזרה." }];
const givenE: Row3[] = [...given, { heb: "על המוט של A תולים מטוטלת קטנה, בזמן ש-A נעה על המשטח האופקי." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec U_A,\\ \\vec U_B", heb: "המהירויות של התיבות (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[]): Panel3 => ({ given: gv, asked: q, legend: LEG });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [0.2, 0.15, 0], dir: [0, 0, 1], span: [3.0, 0.7] },
    persp: { target: [0.2, 0.15, 0], dir: [0.15, 0.1, 1], span: [3.0, 0.7] },
  },
  setting: () => [
    { kind: "track", id: "bench", pts: [[RAMP0, 0, 0], [1.7, 0, 0]], width: 0.22, smooth: true, floorY: -0.6 },
    { kind: "ground", id: "floor", y: -0.6, center: [0.2, 0], size: [5, 3], rough: false },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), free = t >= m.events.free - 1e-9;
    const A = crateA(s.a.x), B = crateB(s.b.x);
    const sp = m.state(m.events.free);
    const restL = sp.b.x - sp.a.x, restC = (sp.a.x + sp.b.x) / 2;
    const tops: [V3, V3] = [[A[0], WA + ROD, 0], [B[0], WB + ROD, 0]];
    const items: Item[] = compact([
      { kind: "box", id: "A", at: A, size: [WA, WA, WA], tone: "body", look: "crate", label: { tex: "A", tone: "text", onBody: true } },
      { kind: "box", id: "B", at: B, size: [WB, WB, WB], tone: "b2", look: "crate", label: { tex: "B", tone: "text", onBody: true } },
      { kind: "box", id: "rodA", at: [A[0], WA + ROD / 2, 0], size: [0.008, ROD, 0.008], tone: "soft", look: "steel" },
      { kind: "box", id: "rodB", at: [B[0], WB + ROD / 2, 0], size: [0.008, ROD, 0.008], tone: "soft", look: "steel" },
      t < 0.005 && { kind: "line", id: "thread", pts: tops, tone: "soft", width: 2 },
      free
        ? { kind: "spring", id: "spring", from: [restC - restL / 2, 0.018, 0], to: [restC + restL / 2, 0.018, 0], coils: 9, radius: 0.016, wire: 0.003, tone: "line" }
        : { kind: "spring", id: "spring", from: [s.a.x, 0.045, 0], to: [s.b.x, 0.045, 0], coils: 9, radius: 0.016, wire: 0.003, tone: "line" },
      Math.abs(s.a.vx) > 1e-6 && asked("uA", [A[0], WA + ROD + 0.06, 0], [Math.sign(s.a.vx), 0, 0], 0.15, undefined, "vel"),
      Math.abs(s.b.vx) > 1e-6 && asked("uB", [B[0], WB + ROD + 0.06, 0], [Math.sign(s.b.vx), 0, 0], 0.15, undefined, "vel"),
    ]);
    if (part === 0 || part === 1) {
      const x0 = A[0] - WA / 2 - 0.02, x1 = B[0] + WB / 2 + 0.02, y1 = WA + 0.02;
      items.push({ kind: "line", id: "system", pts: [[x0, -0.005, 0.07], [x1, -0.005, 0.07], [x1, y1, 0.07], [x0, y1, 0.07], [x0, -0.005, 0.07]], tone: "ask", dashed: true });
    }
    if (part === 3) {
      items.push(
        { kind: "track", id: "ramp", pts: [[RAMP0, 0, 0], [RAMP1, RAMPH, 0]], width: 0.22, smooth: false, floorY: -0.6 },
        { kind: "pin", id: "C", at: C_AT, h: 0.06, tone: "data", label: { tex: "C", tone: "data" } },
        { kind: "line", id: "hC", pts: [[C_AT[0], 0, 0.12], [C_AT[0], HC, 0.12]], tone: "data", dashed: true },
        { kind: "label", id: "hCL", at: [C_AT[0], HC / 2, 0.12], label: { tex: "h_C = 0.1\\,\\text{m}", tone: "data" }, offsetPx: [-62, 0] },
      );
    }
    items.push(ask("ask", [0.2, 0.55, 0], ["\\vec p = \\text{const}\\;?", "E = \\text{const}\\;?", "U_A,\\ U_B = ?", "\\mu_k\\;?", "\\text{I, II, III}\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "הקפיץ דוחף את A שמאלה ואת B ימינה, בכוחות שווים ומנוגדים. הקפיץ הוא חלק מהמערכת. האם יש כוח מבחוץ שפועל על המערכת בכיוון האופקי?",
      panel: panel(givenAB, [{ heb: "האם התנע של המערכת נשמר בזמן הזה? נמקו." }]),
    },
    {
      caption: "בהתחלה שום דבר לא זז, ובכל זאת אחר כך שתי התיבות נעות. מאיפה הגיעה האנרגיה הקינטית? האם יש חיכוך שגוזל ממנה?",
      panel: panel(givenAB, [{ heb: "האם האנרגיה המכנית של המערכת נשמרת בזמן הזה? נמקו." }]),
    },
    {
      continuous: true,
      caption: "שתי משוואות, שני נעלמים: שימור התנע (התחלתי אפס) ושימור האנרגיה (האנרגיה של הקפיץ המכווץ הופכת לקינטית של שתיהן).",
      panel: panel(given, [{ heb: "גודלי המהירויות:", tex: "U_A,\\ U_B = ?" }]),
    },
    {
      continuous: true,
      caption: "אם המדרון חלק, האנרגיה נשמרת: כמה גבוה A הייתה מגיעה עם המהירות שלה? השוו לגובה של C.",
      panel: panel(givenD, [{ heb: "הוכיחו שהמדרון לא חלק." }]),
    },
    {
      continuous: true,
      caption: "על המשטח האופקי A נעה במהירות קבועה. מה הכוח השקול על המטוטלת שנעה איתה? חשבו מה זה אומר על הכיוון של החוט שלה.",
      panel: panel(givenE, [{ heb: "איזה מהאיורים I עד III בתרשים 2 מתאר נכון את המטוטלת? הסבירו." }]),
    },
  ],
};
