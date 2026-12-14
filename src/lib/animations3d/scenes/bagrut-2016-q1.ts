import { spec as base } from "../../animations/q/bagrut-2016-q1";
import type { Item, Panel3, Row3, Scene3D } from "../types";
import { asked, compact, heb, measure, tex, ask } from "./_kit";

/**
 * 2016 q1 in 3D: on the floor, a toy is pushed from A toward B and a cat starts running from A at the same moment.
 * The cat speeds up at 1 m/s² for 2 s, runs at 2 m/s for 5 s and stops in 1 s at B; the toy slides with friction only
 * and stops at B 1.5 s before the cat. Every place is the verified model's (`base.formula()`): AB = 13 m, the toy stops
 * at 6.5 s, the cat at 8 s; in ה a second toy with twice the friction stops halfway (its own verified scenario).
 * Rule 2 (owner): the cat is drawn 1 m long (about twice life size), so it shows on a phone; its point is the middle of
 * its body, the model's x. The toys are real size (35 cm). The bodies run in lanes side by side.
 * Arrows: the cat's speed (א, its graph) and the toy's speed (ג) are asked: fixed length, exact direction. ד asks the
 * toy's forces (its mass is not given), so they are drawn with a fixed length from their points of action.
 */
const k = 1;
export const CAT_LEN = 1, TOY: [number, number, number] = [0.35, 0.22, 0.26];
export const Z_CAT = -0.8, Z_TOY = 0.4, Z_TOY2 = 1.2;
const AB = 13;
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [6.5, 0], size: [26, 12], rough: false },
  ...([[0, "A"], [AB, "B"]] as const).flatMap(([x, n]): Item[] => [
    { kind: "box", id: `mark${n}`, at: [x, 0.004, 0.2], size: [0.06, 0.008, 3.2], tone: "soft", look: "marking" },
    { kind: "label", id: `mark${n}L`, at: [x, 0, 1.8], label: tex(n, "data"), offsetPx: [0, 16] },
  ]),
];

const given: Row3[] = [
  { heb: "החתול מאיץ ממנוחה:", tex: "1\\,\\text{m/s}^2", then: "במשך" },
  { tex: "2\\,\\text{s}", then: ", ממשיך במהירות קבועה" },
  { tex: "5\\,\\text{s}", then: ", ונעצר ב-B בשנייה אחת." },
  { heb: "הצעצוע יוצא מ-A באותו רגע, ועוצר ב-B שנייה וחצי לפני החתול." },
  { heb: "מקדם החיכוך של הצעצוע קבוע." },
];
const panel = (a: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [6.5, 1, 0], dir: [0, 0, 1], span: [15, 4] },
    persp: { target: [6.5, 1, 0], dir: [0.12, 0.08, 1], span: [15, 4] },
  },
  allowNumbers: [],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), cat = s["base.cat"], toy = s["base.toy"], toy2 = s["double.toy"];
    const catTop = 0.62 * CAT_LEN;
    const items = compact([
      part !== 3 && { kind: "vehicle", id: "cat", at: [cat.x, 0, Z_CAT], len: CAT_LEN, look: "cat", tone: "body", facing: 1, label: heb("חתול", "text") },
      part !== 3 && cat.vx > 1e-6 && asked("vCat", [cat.x - 0.4, catTop + 0.3, Z_CAT], [1, 0, 0], 1.3, "\\vec v", part === 0 ? "ask" : "vel"),
      part >= 2 && { kind: "box", id: "toy", at: [toy.x, TOY[1] / 2, Z_TOY], size: TOY, tone: "b2", label: heb("צעצוע", "text") },
      part >= 2 && part !== 3 && toy.vx > 1e-6 && asked("vToy", [toy.x - 0.4, TOY[1] + 0.35, Z_TOY], [1, 0, 0], 1.3, "\\vec v", part === 2 ? "ask" : "vel"),
      part === 4 && { kind: "box", id: "toy2", at: [toy2.x, TOY[1] / 2, Z_TOY2], size: TOY, tone: "body", label: tex("\\mu' = 2\\mu", "text") },
      part === 4 && toy2.vx > 1e-6 && asked("vToy2", [toy2.x - 0.4, TOY[1] + 0.35, Z_TOY2], [1, 0, 0], 1.3, "\\vec v'", "vel"),
    ]);
    if (part === 0) items.push(ask("askV", [cat.x, catTop, Z_CAT], "v(t) = ?", [0, -64]));
    if (part === 1 && t >= m.events["base.catStop"] - 1e-9) items.push(...measure("dAB", [0, 1.6, Z_CAT], [AB, 1.6, Z_CAT], "d = ?", [0, -16]));
    if (part === 2) items.push(ask("askV0", [0, TOY[1], Z_TOY], "v_0 = ?", [-10, -70]));
    if (part === 3 && toy.vx > 1e-6) {
      // the toy's forces from their points of action (its mass is not given: fixed lengths); friction is asked
      const c = toy.x, top = TOY[1];
      items.push(
        asked("W", [c - 0.06, top / 2, Z_TOY], [0, -1, 0], 0.9, "m\\vec g", "weight"),
        asked("N", [c + 0.06, top, Z_TOY], [0, 1, 0], 0.9, "\\vec N", "contact"),
        asked("f", [c - TOY[0] / 2, 0.03, Z_TOY], [-1, 0, 0], 0.9, "\\vec f", "ask"),
        ask("askMu", [c, top, Z_TOY], "\\mu = ?", [70, -60]),
      );
    }
    if (part === 4 && t >= m.events["double.toyStop"] - 1e-9) items.push({ kind: "label", id: "askSame", at: [AB / 2, 1.3, Z_TOY2], label: heb("מה לא משתנה?", "ask"), offsetPx: [0, -16] });
    return items;
  },
  parts: [
    {
      caption: "החתול מתחיל ממנוחה, מאיץ, רץ קצת במהירות קבועה, ואז בולם ונעצר. עקבו אחרי השלבים: את המהירות שלו בכל שלב צריך לשרטט בגרף.",
      panel: panel([{ heb: "גרף המהירות של החתול לפי הזמן:", tex: "v(t) = ?" }]),
    },
    {
      caption: "החתול יוצא מ-A ועוצר בדיוק ב-B. כל שלב של הריצה מוסיף מרחק משלו, וכשמחברים את כולם מקבלים את המרחק מ-A ל-B.",
      panel: panel([{ heb: "המרחק בין A ל-B:", tex: "d = ?" }]),
    },
    {
      caption: "הצעצוע יוצא מ-A יחד עם החתול, מאט כל הזמן בגלל החיכוך, ועוצר בדיוק ב-B, קצת לפני שהחתול מגיע. באיזו מהירות שמעון שלח אותו?",
      panel: panel([{ heb: "המהירות ההתחלתית של הצעצוע:", tex: "v_0 = ?" }]),
    },
    {
      caption: "רק הצעצוע. אחרי שעזב את היד, אף אחד לא דוחף אותו. אילו כוחות פועלים עליו, ואיזה מהם מאט אותו? מזה מוצאים את מקדם החיכוך.",
      panel: panel([{ heb: "תרשים הכוחות על הצעצוע, ומקדם החיכוך:", tex: "\\mu = ?" }]),
    },
    {
      caption: "שני צעצועים יוצאים יחד באותה מהירות, אבל לשני יש חיכוך כפול. השוו ביניהם: התאוצה, הזמן עד העצירה, המרחק והמהירות הממוצעת. מה מהם לא משתנה?",
      panel: panel([{ heb: "איזה גודל לא משתנה כש-", tex: "\\mu' = 2\\mu", then: "?" }], [{ heb: "בפעם השנייה: אותה מהירות התחלתית, ו-", tex: "\\mu' = 2\\mu" }]),
    },
  ],
};
