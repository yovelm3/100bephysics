import { spec as base } from "../../animations/q/bagrut-2020-q3";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, SKETCH_NOTE, tex } from "./_kit";

/**
 * 2020 q3 in 3D (batch 9): a roundabout with five lanes, seen from above as in the question's drawing (`plan`). The
 * verified model (`base.formula()`) is the car in lane 1 (R = 16 m) at its top speed from the table; the roads are the
 * plane y = 0, and the 2D figure's (x, y) is (x, −z) here. All five radii are to one scale; A is where the question's
 * drawing has it, on lane 1 at the left.
 * Rule 2: a real car is about 4.5 m long, some 20 pixels on a phone, so the cars are drawn 7 m long (still inside a 4 m lane);
 * the car's middle is the model's point, on the middle of its lane.
 * ו asks which car finishes its lap first: five moving cars would simply show the answer, so ו is a still picture of the
 * start, all five on one line with their velocities from the table. In the other parts only lane 1's car drives.
 * Arrows: the velocities are the table's data (in proportion). א asks for the force diagram: no force. In ב the friction
 * toward the center has a fixed length; the weight and N point along the line of sight (said in the note). Text never moves.
 */
const k = 0.1, R = [16, 20, 24, 28, 32], V = [11.31, 12.65, 13.86, 14.97, 16], V2 = [128, 160, 192, 224, 256];
const CAR = 7 * k, TOP = 0.3 * CAR + 0.06;
export const P = (x: number, y: number, up = 0): V3 => [x * k, up, -y * k];
/** The car's heading (about the vertical) at the angle `a` of its lane, counterclockwise from above. */
export const heading = (a: number) => a + Math.PI / 2;

const given: Row3[] = [
  { heb: "מעגל תנועה אופקי עם חמישה נתיבים מעגליים." },
  { heb: "הרדיוס, ממרכז המעגל לאמצע הנתיב:", tex: "R" },
];
const g1: Row3[] = [...given, { heb: "מכונית נוסעת בנתיב 1 בתנועה מעגלית." }];
const gT: Row3[] = [
  ...given,
  { heb: "המהירות המרבית בלי לחרוג מהמסלול:", tex: "v_{\\max}" },
  { table: { rows: [{ head: "R\\,(\\text{m})", cells: R }, { head: "v_{\\max}\\,(\\tfrac{\\text{m}}{\\text{s}})", cells: V }, { head: "v_{\\max}^2\\,(\\tfrac{\\text{m}^2}{\\text{s}^2})", cells: V2 }] } },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של המכונית, משיקה למעגל" } as Legend3,
  f: { tone: "force", tex: "\\vec f_s", heb: "החיכוך הסטטי של הכביש על הגלגלים (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG.v]): Panel3 => ({ given: gv, asked: q, legend });
const AXES: Pick<Graph3, "x" | "y"> = {
  x: { label: "R\\,(\\text{m})", max: 38, ticks: R },
  y: { label: "v_{\\max}^2\\,(\\text{m}^2/\\text{s}^2)", min: 0, max: 300, ticks: V2 },
};
const AFTER: Graph3 = { ...AXES, lines: [{ pts: [[0, 0], [36, 288]], tone: "data" }, { pts: R.map((r, i): [number, number] => [r, V2[i]]), tone: "force", dots: true }], title: "נקודות הטבלה וקו המגמה" };

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "city" },
  base,
  k,
  // 16 m/s → 1.12: in proportion
  scale: { vel: 0.07 },
  growing: ["v", "v1", "v2", "v3", "v4", "v5"],
  plan: true,
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [7.6, 7.6] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.5], span: [7.6, 7.6] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  // the lanes' numbers and the table printed in the question's drawing
  allowNumbers: ["1", "2", "3", "4", "5", ...[...R, ...V, ...V2].map(String)],
  setting: () => [
    { kind: "ground", id: "grass", y: -0.01, center: [0, 0], size: [16, 16], rough: true },
    { kind: "roundabout", id: "circle", r0: 14 * k, r1: 34 * k, marks: [18, 22, 26, 30].map((r) => r * k) },
    // the lanes' numbers, along one spoke, as in the question's drawing
    ...R.map((r, i): Item => ({ kind: "label", id: `lane${i + 1}`, at: P(r * Math.cos(-0.42), r * Math.sin(-0.42), 0.02), label: tex(String(i + 1), "data"), offsetPx: [0, 0] })),
    { kind: "sphere", id: "center", at: [0, 0.06, 0], r: 0.05, tone: "line" },
  ],
  frame: (m, t, part) => {
    if (part === 6) {
      return [
        ...R.flatMap((r, i): Item[] => [
          { kind: "vehicle", id: `car${i + 1}`, at: P(r, 0, 0.09), len: CAR, look: "sportscar", tone: i % 2 ? "paint2" : "paint", yaw: heading(0), travel: 0 },
          exact(scene, `v${i + 1}`, P(r, 3.7, TOP), [0, 0, -V[i]], "vel", "vel"),
        ]),
        { kind: "line", id: "start", pts: [P(14, 0, 0.1), P(34, 0, 0.1)], tone: "line", dashed: true },
        { kind: "label", id: "ask", at: P(0, 5, 0.3), label: { heb: "מי תסיים ראשונה?", tone: "ask" }, offsetPx: [0, 0] },
      ];
    }
    const b = m.state(t).b, a = Math.atan2(b.y, b.x), travel = ((b.ang ?? a) as number) * R[0] * k;
    const c = Math.cos(a), s = Math.sin(a), car = P(b.x, b.y, 0.09);
    const items: Item[] = compact([
      { kind: "vehicle", id: "car1", at: car, len: CAR, look: "sportscar", tone: "paint", yaw: heading(a), travel },
      part !== 1 && exact(scene, "v", [car[0], TOP, car[2]], [b.vx, 0, -b.vy], "vel", "vel"),
      part === 1 && asked("f", [car[0] - c * 0.16, 0.24, car[2] + s * 0.16], [-c, 0, s], 0.8, undefined, "force"),
      { kind: "line", id: "R1", pts: [[0, 0.12, 0], P(R[0], 0, 0.12)], tone: "data", width: 1.5 },
      { kind: "label", id: "R1L", at: P(6.5, 0, 0.12), label: tex("R_1", "data"), offsetPx: [0, 13] },
      part <= 1 && { kind: "sphere", id: "A", at: P(-R[0], 0, 0.1), r: 0.05, tone: "text" },
      part <= 1 && { kind: "label", id: "AL", at: P(-R[0], 0, 0.1), label: tex("A", "data"), offsetPx: [22, 0] },
    ]);
    const BADGE = P(0, 6, 0.3);
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות?", tone: "ask" }, offsetPx: [0, 0] });
    else items.push(ask("ask", BADGE, ["", "\\Sigma \\vec F\\;?", "v_{\\max}^2(R)\\;?", "v_{\\max}^2(R)\\;?", "\\dfrac{\\Delta v_{\\max}^2}{\\Delta R} = ?", "\\mu_s = ?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      holds: (m) => [{ at: m.events.lap1 / 2, label: "המכונית בנקודה A" }],
      caption: "המכונית פונה כל הזמן, אז חייב לפעול עליה כוח אל מרכז המעגל. מה נוגע במכונית ויכול לדחוף אותה הצידה? ומה יקרה על קרח?",
      panel: panel(g1, [{ heb: "תרשים הכוחות על המכונית כשהיא עוברת בנקודה", tex: "A", then: ", עם שם ליד כל כוח." }]),
    },
    {
      caption: "כותבים שתי משוואות: בכיוון האנכי אין תאוצה, ובכיוון אל המרכז יש. החיכוך הסטטי הוא הכוח היחיד שמצביע אל המרכז.",
      stress: "חיכוך",
      note: "הכובד והכוח הנורמלי ניצבים לכביש, ולכן לא רואים אותם במבט מלמעלה. אל תשכחו אותם במשוואות.",
      panel: panel(g1, [{ heb: "משוואות הכוחות על המכונית." }], [LEG.f]),
    },
    {
      caption: "במהירות המרבית החיכוך הסטטי מגיע לגודל הכי גדול שלו. הציבו אותו במשוואה אל המרכז, ובודדו את ריבוע המהירות. מה קורה למסה?",
      panel: panel(gT, [{ heb: "ביטוי לריבוע המהירות המרבית לפי הרדיוס:", tex: "v_{\\max}^2(R) = ?" }]),
    },
    {
      caption: "כל נתיב הוא נקודה אחת בגרף: הרדיוס על הציר האופקי וריבוע המהירות על האנכי. קו המגמה עובר הכי קרוב לכולן. לא מחברים נקודה לנקודה.",
      note: SKETCH_NOTE,
      panel: { ...panel(gT, [{ heb: "גרף פיזור של", tex: "v_{\\max}^2", then: "לפי הרדיוס, עם קו מגמה." }]), drawOn: { ...AXES, lines: [], title: "מערכת הצירים שלכם" } },
      afterGraph: AFTER,
    },
    {
      caption: "שיפוע מחשבים משתי נקודות שנמצאות על קו המגמה עצמו, רחוקות זו מזו. קראו מהקו את הערך בכל אחד משני הרדיוסים.",
      panel: panel([...gT, { heb: "שתי הנקודות על הקו:", tex: "R = 18\\,\\text{m},\\ R = 36\\,\\text{m}" }], [{ heb: "השיפוע של קו המגמה." }]),
      afterGraph: AFTER,
    },
    {
      caption: "השוו בין הביטוי שמצאתם בסעיף ג לבין משוואה של קו ישר. איזה חלק בביטוי מכפיל את הרדיוס? זה השיפוע.",
      panel: panel(gT, [{ heb: "מקדם החיכוך הסטטי בין המכונית לכביש:", tex: "\\mu_s = ?" }]),
    },
    {
      still: 0,
      caption: "המכונית בנתיב החיצוני היא המהירה ביותר, אבל גם הדרך שלה ארוכה יותר. מה גדל יותר, הדרך או המהירות? חשבו זמן הקפה לשני הנתיבים הקיצוניים.",
      note: "הציור מראה רק את רגע הזינוק. מי מסיימת ראשונה, זה כבר החישוב שלכם.",
      panel: panel([...gT, { heb: "כל מכונית נעה במהירות המרבית של הנתיב שלה, ומשלימה הקפה אחת." }], [{ heb: "איזה מההיגדים 1 עד 4 על זמני ההקפה נכון? נמקו." }]),
    },
  ],
};
