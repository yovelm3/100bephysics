import { spec as base } from "../../animations/q/bagrut-2016-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, heb } from "./_kit";

/**
 * 2016 q4 in 3D (batch 5): a close-up (a macro view) of two small boxes on a smooth level track: m (0.5 kg) at 2 m/s
 * hits M, at rest, elastically. Every place is the verified model's (`base.formula()`): they touch at 1 ms, push each
 * other for 2 ms and part at 3 ms, m going back at 1.2 m/s and M on at 0.8 m/s, as in the question's graph. The whole
 * story is 3.5 ms, in which the boxes move only a few millimetres, so the picture is a close-up of a few centimetres.
 * The model's boxes are 2 mm wide and, in the contact, overlap by about a millimetre (they are not rigid): a short
 * buffer spring on m's front takes that overlap. m's box stands BUMP behind its front face (a.x + 1 mm), the buffer runs
 * from it to the contact face, and it is squeezed exactly by the model's overlap.
 * One scale for the whole scene (k = 10 units a metre, Pillar 1.3), so the painted names fit. Rule 2: the boxes are drawn 2.4 mm cubes, both the same size (M is asked in ב, so the picture never hints the mass).
 * Arrows: the velocities are data (the graph): in proportion, growing and shrinking. The average force on M is asked
 * (ג): exact direction, fixed length, only while they touch. ד asks why the two slopes differ (Newton's laws): no force
 * arrows there (two equal fixed arrows would give the third law away). ו is about another box M′ (outside the model): a
 * still picture before the hit. Text never moves.
 */
const k = 10, W = 0.0024 * k, BUMP = 0.0016 * k, HALF = 0.001 * k, Y = W / 2;
/** The boxes' middles: m behind its buffer, M ahead of its face (the model's centers ± 1 mm are the faces). */
export const boxM = (ax: number): V3 => [ax * k + HALF - BUMP - W / 2, Y, 0];
export const boxBig = (bx: number): V3 => [bx * k - HALF + W / 2, Y, 0];

const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{ms})", max: 3.5, ticks: [1, 2, 3], tScale: 1000 },
  y: { label: "v\\,(\\text{m/s})", min: -1.5, max: 2.5, ticks: [-1, 1, 2] },
  lines: [
    { pts: [[0, 2], [1, 2], [3, -1.2], [3.5, -1.2]], tone: "body", name: "m" },
    { pts: [[0, 0], [1, 0], [3, 0.8], [3.5, 0.8]], tone: "b2", name: "M" },
  ],
  title: "הגרף בשאלה:",
};
const given: Row3[] = [
  { heb: "משטח אופקי חלק. התיבה", tex: "m = 0.5\\,\\text{kg}", then: "נעה אל M שעומדת." },
  { heb: "ההתנגשות אלסטית. הזמן בגרף באלפיות שנייה." },
];
const givenF: Row3[] = [{ heb: "משטח אופקי חלק:", tex: "m = 0.5\\,\\text{kg}" }, { heb: "מחליפים את M בתיבה", tex: "M'", then: "וההתנגשות שוב אלסטית." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v_m,\\ \\vec v_M", heb: "המהירויות של התיבות" }];
const LEG_F: Legend3[] = [...LEG, { tone: "ask", tex: "\\bar{\\vec F}", heb: "הכוח הממוצע על M בזמן המגע (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend, graph: GRAPH });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: "blur", floorShine: 0.3 },
  base,
  k,
  // 2 m/s → 2 mm (20 mm in the scene): the velocities in proportion
  scale: { vel: 0.001 * k },
  axis: { dir: [1, 0, 0] },
  growing: ["vm", "vM"],
  views: {
    flat: { target: [-0.001 * k, 0.003 * k, 0], dir: [0, 0, 1], span: [0.014 * k, 0.007 * k] },
    persp: { target: [-0.001 * k, 0.003 * k, 0], dir: [0.12, 0.1, 1], span: [0.014 * k, 0.007 * k] },
  },
  // the question's graph prints 1, 2, 3 ms and −1, 1, 2 m/s on its axes
  allowNumbers: ["1", "2", "3"],
  setting: () => [
    { kind: "track", id: "track", pts: [[-0.009 * k, 0, 0], [0.007 * k, 0, 0]], width: 0.005 * k, smooth: true, floorY: -0.03 * k },
    { kind: "ground", id: "floor", y: -0.03 * k, center: [0, 0], size: [0.6 * k, 0.4 * k], rough: false },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), a = s.a, b = s.b, A = boxM(a.x), B = boxBig(b.x);
    const front = a.x * k + HALF, face = b.x * k - HALF, touching = face < front;
    const items: Item[] = compact([
      { kind: "box", id: "m", at: A, size: [W, W, W], tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      { kind: "box", id: "M", at: B, size: [W, W, W], tone: "b2", look: "crate", label: { tex: part === 5 ? "M'" : "M", tone: "text", onBody: true } },
      { kind: "spring", id: "buffer", from: [front - BUMP, Y, 0], to: [Math.min(front, face), Y, 0], coils: 5, radius: 0.0004 * k, wire: 0.00008 * k, tone: "line" },
      Math.abs(a.vx) > 1e-6 && exact(scene, "vm", [A[0], W + 0.0008 * k, 0], [a.vx, 0, 0], "vel", "vel"),
      Math.abs(b.vx) > 1e-6 && exact(scene, "vM", [B[0], W + 0.0008 * k, 0], [b.vx, 0, 0], "vel", "vel"),
      part === 2 && touching && asked("F", [B[0], Y, W / 2 + 0.0002 * k], [1, 0, 0], 0.002 * k),
    ]);
    const BADGE: V3 = [-0.001 * k, 0.0062 * k, 0];
    const Q: [string, boolean][] = [["איך נעה m?", true], ["M = ?", false], ["\\bar F = ?", false], ["למה השיפועים שונים?", true], ["E_k = \\text{const}\\;?", false], ["M'_{max} = ?", false]];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "עקבו אחרי הקו של m בגרף: קודם קבוע, אחר כך יורד, עובר דרך אפס ונעשה שלילי. מה אומר כל אחד מהשלבים על התנועה שלה?",
      panel: panel(given, [{ heb: "תארו במילים איך נעה התיבה m בזמן שבגרף." }]),
    },
    {
      caption: "אין כוח חיצוני אופקי, אז התנע הכולל נשמר. כל המהירויות לפני ואחרי ההתנגשות כתובות בגרף, וחסרה רק מסה אחת.",
      panel: panel(given, [{ heb: "המסה של התיבה M:", tex: "M = ?" }]),
    },
    {
      caption: "הכוח הממוצע על M הוא שינוי התנע שלה חלקי זמן המגע. כמה זמן נמשך המגע לפי הגרף? שימו לב שהזמן באלפיות שנייה.",
      panel: panel(given, [{ heb: "הכוח השקול הממוצע על M בזמן ההתנגשות:", tex: "\\bar F = ?" }], LEG_F),
    },
    {
      caption: "השיפוע בגרף הוא התאוצה. בזמן המגע כל תיבה דוחפת את השנייה. מה החוק השלישי אומר על הכוחות, ומה החוק השני אומר כשהמסות שונות?",
      panel: panel(given, [{ heb: "הסבירו בעזרת חוקי ניוטון למה השיפועים שונים בגודל ובסימן." }]),
    },
    {
      caption: "התנגשות אלסטית היא התנגשות שבה האנרגיה הקינטית הכוללת לפני שווה לאנרגיה הקינטית הכוללת אחרי. חשבו את שתיהן.",
      panel: panel(given, [{ heb: "הוכיחו שההתנגשות אלסטית." }]),
    },
    {
      still: 0,
      caption: "בהתנגשות אלסטית יש נוסחה למהירות של m אחרי, לפי שתי המסות. מתי היא חיובית, כלומר m ממשיכה קדימה?",
      panel: panel(givenF, [{ heb: "המסה המרבית של", tex: "M'", then: "כך ש-m לא תשנה כיוון:" }, { tex: "M'_{max} = ?" }]),
    },
  ],
};
