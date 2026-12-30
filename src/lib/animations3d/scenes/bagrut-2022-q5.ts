import { spec as base } from "../../animations/q/bagrut-2022-q5";
import type { Item, Legend3, Panel3, Pick3, Row3, Scene3D, V3 } from "../types";
import { impact, ask, asked, compact, tex, moving } from "./_kit";

/**
 * 2022 q5 in 3D (batch 8), in a hall: a student of rhythmic gymnastics throws a 400 g ball straight up from 1 m; it
 * reaches 6 m, falls to the floor and bounces up at the same speed. Second exercise (ה, ו): on its way up, ball 1 reaches
 * 1 m just as she releases ball 2 from rest there, and they collide. Every height is the verified model's
 * (`base.formula()`). The student is the library character "filmer" (Rocketbox, a made-up face), standing beside the
 * path with her hands where the balls start.
 * The model's point of ball 1 is its bottom (its center one radius above it), so it bounces with its bottom on the floor
 * exactly when the model says. Ball 2 is drawn on top of ball 1's path, one ball higher than its model point, so at the
 * hit (a head-on collision: one ball right above the other) the two balls touch.
 * Rule 2: the balls are drawn 24 cm across (a real one is about 18 cm), so they read on a phone next to 6 m.
 * Arrows: the speeds are asked (א, ב, ה), so every velocity has a fixed length. ה asks the speeds right after the hit:
 * the part ends at the hit (the motion after it would be the answer), and ו is a still picture at the hit, with the
 * question's four pictures in the side panel. Text never moves: the arrows carry no label (the legend names them), the
 * heights' names and the badges stand still.
 */
const k = 1, R = 0.12, XB = 0, XG = -0.5;
/** Ball 1's center: the model's point is its bottom. Ball 2's center: one ball higher, on top of ball 1's path. */
export const ball1At = (y: number): V3 => [XB, y + R, 0];
export const ball2At = (y: number): V3 => [XB, y + 3 * R, 0];
const TOE = base.formula().events["e.hit"];

const given: Row3[] = [
  { heb: "תלמידה זורקת כדור שמסתו", tex: "400\\,\\text{g}", then: "אנכית למעלה מגובה" },
  { tex: "1\\,\\text{m}", then: ". הוא מגיע לגובה מרבי של" },
  { tex: "6\\,\\text{m}", then: "מעל הקרקע ונופל חזרה. התנגדות האוויר זניחה." },
];
const givenC: Row3[] = [...given, { heb: "אחרי הפגיעה בקרקע הכדור ניתר אנכית למעלה, באותו גודל מהירות שבו פגע." }];
const givenE: Row3[] = [
  ...given,
  { heb: "תרגיל שני: שני כדורים זהים. כדור 1 נזרק כמו קודם." },
  { heb: "כדור 2 משוחרר ממנוחה בגובה", tex: "1\\,\\text{m}", then: "ברגע שכדור 1, בחזרה מהקרקע, מגיע לגובה הזה." },
  { heb: "ההתנגשות אלסטית, קצרה מאוד ומצחית." },
];
const givenF: Row3[] = [
  ...given,
  { heb: "התרגיל עם שני הכדורים חוזר כמה פעמים. ההתנגשות תמיד אלסטית, לפעמים מצחית ולפעמים לא." },
  { heb: "בתרשימים 1–4: שני הכדורים מיד אחרי ההתנגשות, והחצים הם המהירויות שלהם." },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור (האורך לא מראה את הגודל)" } as Legend3,
  v2: { tone: "vel", tex: "\\vec v_1", heb: "המהירות של כדור 1 (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG.v], picks?: Pick3[]): Panel3 => ({ given: gv, asked: q, legend, ...(picks ? { picks } : {}) });
/** ו: the question's four pictures (ball 1 below, ball 2 above it, in a 100 × 100 box) with their velocities. */
const B1: [number, number] = [55, 35], B2: [number, number] = [55, 60], B2L: [number, number] = [42, 57];
const PICKS: Pick3[] = [
  { title: "תרשים 1", dots: [{ at: B1, tex: "1" }, { at: B2, tex: "2" }], arrows: [{ from: B2, to: [55, 90] }, { from: B1, to: [55, 8] }] },
  { title: "תרשים 2", dots: [{ at: B1, tex: "1" }, { at: B2L, tex: "2" }], arrows: [{ from: B2L, to: [22, 88] }] },
  { title: "תרשים 3", dots: [{ at: B1, tex: "1" }, { at: B2L, tex: "2" }], arrows: [{ from: B2L, to: [26, 82] }, { from: B1, to: [80, 52] }] },
  { title: "תרשים 4", dots: [{ at: B1, tex: "1" }, { at: B2L, tex: "2" }], arrows: [{ from: B2L, to: [26, 82] }, { from: B1, to: [80, 12] }] },
];

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [-0.1, 3.35, 0], dir: [0, 0, 1], span: [2.2, 6.9] },
    persp: { target: [-0.1, 3.35, 0], dir: [0.12, 0.04, 1], span: [2.2, 6.9] },
  },
  allowNumbers: ["1", "6", "400"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [6, 4], rough: false },
    { kind: "line", id: "y1", pts: [[-1, 1, -0.2], [0.6, 1, -0.2]], tone: "line", dashed: true },
    { kind: "line", id: "y6", pts: [[-1, 6, -0.2], [0.6, 6, -0.2]], tone: "line", dashed: true },
    { kind: "label", id: "n1", at: [-1, 1, -0.2], label: tex("1\\,\\text{m}", "data"), offsetPx: [-24, 0] },
    { kind: "label", id: "n6", at: [-1, 6, -0.2], label: tex("6\\,\\text{m}", "data"), offsetPx: [-24, 0] },
  ],
  frame: (m, t, part) => {
    const two = part >= 4, tt = part === 5 ? TOE : t, st = m.state(tt), b = st[two ? "e.b" : "a.b"], c = two ? st["e.c"] : undefined;
    const B = ball1At(b.y), C = c ? ball2At(c.y) : undefined;
    const hold: V3 = two ? [C![0] - 0.1, C![1], 0.04] : [XB - 0.1, 1 + R, 0.04];
    const items: Item[] = compact([
      { kind: "actor", id: "gymnast", at: [XG, 0, 0.08], facing: 1, height: 1.65, pose: "reach", hands: [hold, [hold[0], hold[1] - 0.05, -0.04]], character: "filmer" },
      { kind: "sphere", id: "ball1", at: B, r: R, tone: "paint", look: "ball" },
      C && { kind: "sphere", id: "ball2", at: C, r: R, tone: "paint2", look: "ball" },
      part !== 5 && Math.abs(b.vy) > 1e-6 && (part === 1 ? asked("v", [XB + 0.3, B[1], 0], [0, Math.sign(b.vy), 0], 0.45, undefined, "vel") : moving(scene, m, part, [two ? "e.b" : "a.b"], "v", [XB + 0.3, B[1], 0], [0, b.vy, 0], 0.45, { floor: 0 })),
    ]);
    // the two balls meet: ball 1's top, ball 2's bottom
    const boom = two ? impact(scene, m, part, "boom", [XB, B[1] + R, R], tt, TOE, 0.3) : null;
    if (boom) items.push(boom);
    const BADGE: V3 = [0.25, 4.4, 0];
    const ground = t >= m.events["a.ground"] - 1e-9;
    if (part === 0 && ground) items.push(ask("ask", [XB, 0.05, 0], "v = ?", [50, -20]));
    if (part === 1) items.push(ask("ask", BADGE, "v_0\\;?\\;v", [0, 0]));
    if (part === 2) items.push(ask("ask", [XB, 0.05, 0], "J = ?", [50, -20]));
    if (part === 3) items.push(ask("ask", [XB, 0.05, 0], "W = ?", [50, -20]));
    if (part === 4 && t >= TOE - 1e-9) items.push(ask("ask", [XB, 1 + 2 * R, 0], "u_1,\\ u_2 = ?", [60, 0]));
    if (part === 5) items.push({ kind: "label", id: "ask", at: [XB, 1 + 2 * R, 0], label: { heb: "איזה תרשים אפשרי?", tone: "ask" }, offsetPx: [70, 0] });
    return items;
  },
  parts: [
    {
      caption: "מהגובה המרבי הכדור נופל ממנוחה. מאיזה גובה בדיוק הוא נופל עד הקרקע? שימו לב: לא מהגובה שבו נזרק.",
      panel: panel(given, [{ heb: "גודל המהירות של הכדור ברגע הפגיעה בקרקע:", tex: "v = ?" }]),
    },
    {
      caption: "הכדור יצא מהיד בגובה מטר, ופגע בקרקע נמוך יותר. בכל נקודה בדרך, מה קובע את גודל המהירות שלו?",
      panel: panel(given, [{ heb: "המהירות כשהכדור יצא מהידיים: קטנה מהמהירות בפגיעה בקרקע, גדולה ממנה או שווה לה?" }]),
    },
    {
      caption: "אותו גודל מהירות לפני ואחרי, אבל הכיוון התהפך. האם התנע השתנה? זכרו שתנע הוא וקטור.",
      panel: panel(givenC, [{ heb: "האם הקרקע הפעילה על הכדור מתקף? אם כן, מה גודלו:", tex: "J = ?" }]),
    },
    {
      caption: "עבודה משנה את האנרגיה הקינטית. בדקו את גודל המהירות רגע לפני הפגיעה ורגע אחריה: האם האנרגיה הקינטית השתנתה?",
      panel: panel(givenC, [{ heb: "האם בזמן הפגיעה בקרקע בוצעה על הכדור עבודה? אם כן, מה גודלה:", tex: "W = ?" }]),
    },
    {
      to: () => TOE,
      caption: "שני כדורים זהים, התנגשות אלסטית ומצחית: נשמרים התנע והאנרגיה הקינטית. כתבו את שתי המשוואות לרגע ההתנגשות.",
      panel: panel(givenE, [{ heb: "גודל המהירות של כל כדור מיד בתום ההתנגשות:", tex: "u_1,\\ u_2 = ?" }], [LEG.v2]),
    },
    {
      still: TOE, follow: false,
      caption: "לפני ההתנגשות התנע של שני הכדורים כלפי מעלה, ולכן גם אחריה. ובהתנגשות אלסטית לא מצחית של כדורים זהים, מה הזווית בין המהירויות?",
      note: "הרגע של ההתנגשות. התרשימים מהשאלה בלוח שבצד.",
      panel: panel(givenF, [{ heb: "איזה מהתרשימים 1–4 יכול לתאר את הכדורים מיד אחרי ההתנגשות? נמקו." }], [], PICKS),
    },
  ],
};
