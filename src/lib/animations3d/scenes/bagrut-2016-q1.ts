import { spec as base } from "../../animations/q/bagrut-2016-q1";
import type { Item, Panel3, Row3, Scene3D } from "../types";
import { CAT_STRIDE, vehicleBox } from "../types";
import { ask, asked, compact, heb, measure, SKETCH_NOTE, tex, moving } from "./_kit";

/**
 * 2016 q1 in 3D: on the floor, a toy is pushed from A toward B and a cat starts running from A at the same moment.
 * The cat speeds up at 1 m/s² for 2 s, runs at 2 m/s for 5 s and stops in 1 s at B; the toy slides with friction only
 * and stops at B 1.5 s before the cat. Every place is the verified model's (`base.formula()`): AB = 13 m, the toy stops
 * at 6.5 s, the cat at 8 s; in ה a second toy with twice the friction stops halfway (its own verified scenario).
 * Rule 2 (owner): on a 13 m floor the cat is drawn 2.6 m long (about 5 times life size) and the toy cars 1.9 m (their size
 * is not given), so they show on a phone; each point is the middle of the body, the model's x. The bodies run in lanes
 * side by side. ה is about the two toys only: the cat is not drawn there.
 * Arrows: the cat's speed (א, its graph) and the toy's speed (ג) are asked: fixed length, exact direction. ד asks for
 * the friction coefficient: the friction in crimson, fixed length (the mass is not given), against the motion.
 * Look (owner, 2026-12-17, approved for every scene on 2026-12-20): the toy is a small radio-controlled racing car in
 * racing yellow, and the rougher toy of ה the same car in racing green (strong paints that are never an arrow's color).
 * The cat (owner, 2026-12-28) is a ready Siamese that really walks: its steps follow the distance of the model, so a
 * planted paw does not slide. The place is a living room: an oak floor, and a sofa, an armchair and a rug at the back.
 * ד (owner, 2026-12-28): the force diagram is only in the full solution; the animation shows the friction alone.
 */
const k = 1;
const AB = 13;
/** The cat walks 16 whole cycles of its legs from A to B, and its length is the one whose planted paws then never slide. */
export const STRIDE = AB / 16, CAT_LEN = STRIDE / CAT_STRIDE;
export const TOY_LEN = 1.9;
/** It stands at A and at B; the first and the last step take it into its walk and out of it. */
export const gaitAt = (x: number) => { const f = Math.min(1, Math.max(0, Math.min(x, AB - x) / 0.35)); return f * f * (3 - 2 * f); };
export const TOY = vehicleBox("sportscar", TOY_LEN);
export const Z_CAT = -1.4, Z_TOY = 0.5, Z_TOY2 = 1.9;
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [6.5, 0], size: [26, 12], rough: false },
  ...([[0, "A"], [AB, "B"]] as const).flatMap(([x, n]): Item[] => [
    { kind: "box", id: `mark${n}`, at: [x, 0.004, 0.2], size: [0.08, 0.008, 4.6], tone: "line" },
    { kind: "label", id: `mark${n}L`, at: [x, 0, 2.5], label: tex(n, "data"), offsetPx: [0, 16] },
  ]),
];

/** The cat's license (CC BY 4.0) asks for this line where the cat is shown. */
const CREDIT = "דמות החתול: Siamese Cat, vinish.dev, CC BY 4.0";

const given: Row3[] = [
  { heb: "החתול מאיץ ממנוחה בתאוצה", tex: "1\\,\\text{m/s}^2" },
  { heb: "במשך", tex: "2\\,\\text{s}", then: ", ואז רץ במהירות קבועה" },
  { heb: "במשך", tex: "5\\,\\text{s}", then: ", ונעצר ב-B בשנייה אחת." },
  { heb: "הצעצוע יוצא מ-A באותו רגע, ועוצר ב-B שנייה וחצי לפני החתול." },
  { heb: "מקדם החיכוך של הצעצוע קבוע." },
];
const panel = (a: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: "living", beams: true, floorShine: 0.2 },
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
    const catTop = 0.65 * CAT_LEN;
    const items = compact([
      part < 3 && { kind: "vehicle", id: "cat", at: [cat.x, 0, Z_CAT], len: CAT_LEN, look: "cat", tone: "body", facing: 1, stride: STRIDE, gait: gaitAt(cat.x) },
      part < 3 && cat.vx > 1e-6 && moving(scene, m, part, ["base.cat"], "vCat", [cat.x - 0.4, catTop + 0.4, Z_CAT], [cat.vx, 0, 0], 2, { label: "\\vec v", tone: part === 0 ? "ask" : "vel" }),
      part >= 2 && { kind: "vehicle", id: "toy", at: [toy.x, 0, Z_TOY], len: TOY_LEN, look: "sportscar", tone: "paint", facing: 1 },
      part >= 2 && toy.vx > 1e-6 && moving(scene, m, part, ["base.toy", "double.toy"], "vToy", [toy.x - 0.4, TOY[1] + 0.35, Z_TOY], [toy.vx, 0, 0], 2, { label: part === 4 ? undefined : "\\vec v", tone: part === 2 ? "ask" : "vel" }),
      part === 4 && { kind: "vehicle", id: "toy2", at: [toy2.x, 0, Z_TOY2], len: TOY_LEN, look: "sportscar", tone: "paint2", facing: 1 },
      // its friction, written under it (above it, it would hang over the other toy)
      part === 4 && { kind: "label", id: "toy2L", at: [toy2.x, 0, Z_TOY2 + TOY[2] / 2], label: tex("\\mu' = 2\\mu", "text"), offsetPx: [0, 16] },
      part === 4 && toy2.vx > 1e-6 && moving(scene, m, part, ["base.toy", "double.toy"], "vToy2", [toy2.x - 0.4, TOY[1] + 0.35, Z_TOY2], [toy2.vx, 0, 0], 2),
    ]);
    if (part === 0) items.push(ask("askV", [cat.x, catTop, Z_CAT], "v(t) = ?", [0, -64]));
    if (part === 1 && t >= m.events["base.catStop"] - 1e-9) items.push(...measure("dAB", [0, 1.6, Z_CAT], [AB, 1.6, Z_CAT], "d = ?", [0, -16]));
    if (part === 2) items.push(ask("askV0", [0, TOY[1], Z_TOY], "v_0 = ?", [-10, -70]));
    if (part === 3) {
      if (toy.vx > 1e-6) items.push(asked("f", [toy.x - TOY_LEN / 2, 0.22, Z_TOY + TOY[2] / 2 + 0.05], [-1, 0, 0], 1.7, "\\vec f", "force"));
      items.push(ask("askMu", [AB / 2, 2.6, Z_TOY], "\\mu = ?", [0, 0]));
    }
    if (part === 4 && t >= m.events["double.toyStop"] - 1e-9) items.push({ kind: "label", id: "askSame", at: [AB / 2, 1.3, Z_TOY2], label: heb("מה לא משתנה?", "ask"), offsetPx: [0, -16] });
    return items;
  },
  parts: [
    {
      pace: 1.5,
      fine: CREDIT,
      caption: "החתול מתחיל ממנוחה, מאיץ, רץ קצת במהירות קבועה, ואז בולם ונעצר. עקבו אחרי השלבים: את המהירות שלו בכל שלב צריך לשרטט בגרף.",
      panel: panel([{ heb: "גרף המהירות של החתול לפי הזמן:", tex: "v(t) = ?" }]),
      note: SKETCH_NOTE,
    },
    {
      pace: 1.5,
      fine: CREDIT,
      caption: "החתול יוצא מ-A ועוצר בדיוק ב-B. כל שלב של הריצה מוסיף מרחק משלו, וכשמחברים את כולם מקבלים את המרחק מ-A ל-B.",
      panel: panel([{ heb: "המרחק בין A ל-B:", tex: "d = ?" }]),
    },
    {
      pace: 1.5,
      fine: CREDIT,
      caption: "הצעצוע יוצא מ-A יחד עם החתול, מאט כל הזמן בגלל החיכוך, ועוצר בדיוק ב-B, קצת לפני שהחתול מגיע. באיזו מהירות שמעון שלח אותו?",
      panel: panel([{ heb: "המהירות ההתחלתית של הצעצוע:", tex: "v_0 = ?" }]),
    },
    {
      stress: "חיכוך",
      caption: "רק הצעצוע. אחרי שעזב את היד אף אחד לא דוחף אותו, ורק החיכוך מאט אותו. שרטטו את כל הכוחות שפועלים עליו, ומהחיכוך מצאו את המקדם.",
      panel: panel([{ heb: "תרשים הכוחות על הצעצוע, ומקדם החיכוך:", tex: "\\mu = ?" }]),
    },
    {
      caption: "שני צעצועים יוצאים יחד באותה מהירות, אבל לשני יש חיכוך כפול. השוו ביניהם: התאוצה, הזמן עד העצירה, המרחק והמהירות הממוצעת. מה מהם לא משתנה?",
      panel: panel([{ heb: "איזה גודל לא משתנה כש-", tex: "\\mu' = 2\\mu", then: "?" }], [{ heb: "בפעם השנייה: אותה מהירות התחלתית, ו-", tex: "\\mu' = 2\\mu" }]),
    },
  ],
};
