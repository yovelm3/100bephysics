import { spec as base } from "../../animations/q/bagrut-2012-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, heb, measure, moving, tex } from "./_kit";

/**
 * 2012 q2 in 3D (batch 10), in a workshop: a crate on a rough wooden incline. Two verified stories (`base.formula()`):
 * "slide" (א), down at a constant speed; "up" (ב, ג, ד), sent up with V₀, stops and stays, then pushed down by F for a
 * while. The question is all in letters: the drawn angle (25°), V₀, F and t are the model's example and are never shown.
 * The model's x is the distance along the incline from its bottom; the middle of the crate's lower face is that point.
 * The whole incline stands 0.4 m above the floor, so the crate never cuts into it.
 * Rule 2: the crate is drawn 60 cm across on a 6.5 m incline (the question gives no size).
 * Arrows: א asks for the force diagram and ב why it stays: no force there. In ג the way up slows down (the arrow shrinks).
 * ד1: F has the exact direction and a fixed length. ד2 asks whether the speed is kept: a still picture at the moment F
 * ends, with a fixed arrow and no motion after it. Text never moves.
 */
const k = 1, th = (25 * Math.PI) / 180, S = 0.6, Y0 = 0.4, L = 6.9;
const u: V3 = [Math.cos(th), Math.sin(th), 0], n: V3 = [-Math.sin(th), Math.cos(th), 0], FOOT: V3 = [0, Y0, 0];
/** The crate's middle for the model's distance along the incline. */
export const crateAt = (x: number): V3 => add(FOOT, add(mul(u, x), mul(n, S / 2)));
const MODEL = base.formula(), F_OFF = MODEL.events["up.Foff"], D = MODEL.state(MODEL.events["up.stop"])["up.b"].x;

const given: Row3[] = [
  { heb: "גוף שמסתו", tex: "m", then: "מחליק במהירות קבועה במורד מישור משופע." },
  { heb: "זווית השיפוע:", tex: "\\theta" },
];
const givenUp: Row3[] = [...given, { heb: "אחר כך: תנועה במעלה המישור, במהירות התחלתית", tex: "V_0", then: ", עד לעצירה." }];
const givenF: Row3[] = [...given, { heb: "אחרי העצירה: כוח קבוע", tex: "F", then: "במורד המישור," }, { heb: "במשך", tex: "t", then: "שניות." }];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מתארך כשהוא מאיץ, מתקצר כשהוא מאט)" };
const VF: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף" };
const FL: Legend3 = { tone: "force", tex: "\\vec F", heb: "הכוח שדוחף את הגוף במורד (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [3, 1.8, 0], dir: [0, 0, 1], span: [7.5, 4] },
    persp: { target: [3, 1.8, 0], dir: [0.1, 0.06, 1], span: [7.5, 4] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [3, 0], size: [14, 7], rough: false },
    { kind: "track", id: "incline", pts: [add(FOOT, mul(u, -0.45)), add(FOOT, mul(u, L))], width: 1, smooth: false, floorY: 0 },
    // the angle at the foot
    { kind: "line", id: "level", pts: [add(FOOT, [-0.4, -0.17, 0.52]), add(FOOT, [1.5, -0.17, 0.52])], tone: "data", dashed: true },
    { kind: "label", id: "nTheta", at: add(FOOT, [1.15, 0.12, 0.52]), label: tex("\\theta", "data"), offsetPx: [0, 0] },
  ],
  frame: (m, t, part) => {
    const key = part === 0 ? "slide.b" : "up.b", b = m.state(t)[key], C = crateAt(b.x), over = add(C, mul(n, S / 2 + 0.16));
    const pushed = part === 3 && t < F_OFF - 1e-9;
    const items: Item[] = compact([
      { kind: "box", id: "crate", at: C, size: [S, S, S], rotZ: th, tone: "body", look: "crate", label: { tex: "m", tone: "text", onBody: true } },
      part === 0 && asked("v", over, mul(u, -1), 0.9, undefined, "vel"),
      part >= 1 && part <= 3 && moving(scene, m, part, [key], "v", over, mul(u, b.vx), part === 3 ? 0.9 : 1.1),
      part === 4 && asked("v", over, mul(u, -1), 0.9, undefined, "vel"),
      pushed && asked("F", add(C, mul(u, S / 2 + 0.95)), mul(u, -1), 0.9, undefined, "force"),
    ]);
    const BADGE: V3 = [1.4, 3.1, 0];
    const lab = (s: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(s, "ask"), offsetPx: [0, 0] });
    if (part === 0) lab("אילו כוחות, ומה השקול?");
    if (part === 1) lab("למה הוא נשאר במקום?");
    if (part === 2) items.push(...measure("d", add(FOOT, mul(n, S + 0.45)), add(FOOT, add(mul(u, D), mul(n, S + 0.45))), "d = ?", [-14, -16]));
    if (part === 3) items.push(ask("ask", BADGE, "v = ?", [0, 0]));
    if (part === 4) lab("המהירות הזו עד למטה?");
    return items;
  },
  parts: [
    {
      caption: "הגוף מחליק למטה והמהירות שלו לא משתנה. מי נוגע בו, ומי מושך אותו? ומה אומר החוק הראשון על גוף שהמהירות שלו קבועה?",
      panel: panel(given, [{ heb: "תרשים הכוחות על הגוף, והכוח השקול עליו." }], [VF]),
    },
    {
      caption: "הגוף עולה, מאט, ונעצר. ברגע שהוא עומד החיכוך כבר לא קינטי אלא סטטי. כמה גדול הוא יכול להיות, לעומת מה שמושך את הגוף למטה?",
      panel: panel(givenUp, [{ heb: "מדוע הגוף לא מחליק למטה אחרי שהוא נעצר?" }], [V]),
    },
    {
      caption: "בעלייה שני כוחות מושכים את הגוף אחורה, במורד. סעיף א אומר לכם בדיוק כמה גדול כל אחד מהם. מה התאוצה?",
      panel: panel(givenUp, [{ heb: "המרחק לאורך המישור שהגוף עובר בעלייה:", tex: "d = ?" }], [V]),
    },
    {
      caption: "עכשיו הגוף נע במורד, כמו בסעיף א, אבל עם כוח אחד נוסף. מה הכוח השקול עליו הפעם?",
      panel: panel(givenF, [{ heb: "גודל המהירות בסוף פרק הזמן", tex: "t", then: ":" }, { tex: "v = ?" }], [V, FL]),
    },
    {
      still: F_OFF,
      caption: "זה הרגע שבו הכוח F נפסק, והגוף עדיין נע במורד. אילו כוחות נשארו עליו? איפה כבר ראיתם את המצב הזה בשאלה?",
      panel: panel(givenF, [{ heb: "האם הגוף יגיע לתחתית המישור באותה מהירות? נמקו." }], [VF]),
    },
  ],
};
