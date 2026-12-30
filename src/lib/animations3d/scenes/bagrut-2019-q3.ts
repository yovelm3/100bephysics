import { spec as base } from "../../animations/q/bagrut-2019-q3";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, exact, tex, relevantOnly } from "./_kit";

/**
 * 2019 q3 in 3D (batch 2): an amusement-park rotor, a cylinder of r = 3 m turning about its upright axis OP. A person
 * (70 kg; 90 kg in ד and ה) stands with the back against the wall; the floor has been lowered, the feet hang free.
 * The person's place is the verified model's (`base.formula()`, drawn at ω = 2.6 s⁻¹, the value of ה): the 2D model's
 * plane (x, y), seen from above, is the floor's plane (x, −z), so it turns counterclockwise seen from above. The wall's
 * ribs turn with the same angle, so the person never slides along the wall.
 * The 3D view is level and from the front (the person passes in front of and behind the see-through wall); the textbook
 * view ("מבט מלמעלה") is from above, like the question's drawing. Real sizes (a 1.8 m person in a 6 m drum).
 * Arrows: weight is data (exact, 700 N or 900 N); the normal force from the wall is not asked in any part (exact, at
 * ω = 2.6 s⁻¹); the friction is asked in ה, so it has the exact direction (up, along the wall) and a fixed length in every
 * part. Part א asks to draw the force diagram, so no force arrow is drawn there (it would be the answer). The velocity
 * is the person's own vector, along the motion, in proportion. Text never moves: no label rides on the person.
 */
const k = 1, g = 10, R = 3, W = 2.6;
/** The drum: its floor level 1.4 m above the ground, 3.6 m high; the floor lowered 1.1 m under the feet. */
export const FLOOR_Y = 1.4, DRUM_H = 3.6, DROP = 1.1, PERSON = 1.8;
/** The person's middle stands 0.16 m in from the wall (the back touches it). */
const RP = R - 0.16;
/** The model's point (2D: x, y in the floor's plane) at a radius ρ and a height y. */
export const place = (x: number, y: number, rho: number, h: number): V3 => [(x / R) * rho, h, -(y / R) * rho];
const mass = (part: number) => (part >= 3 ? 90 : 70);

const given: Row3[] = [
  { heb: "רדיוס הגליל:", tex: "r = 3\\,\\text{m}" },
  { heb: "מסת האדם:", tex: "m = 70\\,\\text{kg}" },
  { heb: "מקדם החיכוך הסטטי עם הדופן:", tex: "\\mu_s = 0.6" },
  { heb: "הרצפה הורדה, והרגליים לא נוגעות בה." },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של האדם (לפני החזה)" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "הכובד, מהמרכז של האדם" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח שהדופן מפעילה, אל הציר" } as Legend3,
  f: { tone: "contact", tex: "\\vec f_s", heb: "החיכוך הסטטי, לאורך הדופן (באורך קבוע)" } as Legend3,
};
const FORCES = [LEG.w, LEG.N, LEG.f];
const panel = (a: Row3[], legend: Legend3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "fair" },
  base,
  k,
  // 900 N → 1.5 m; 7.8 m/s → 1.56 m: in proportion
  scale: { force: 1.5 / 900, vel: 0.2 },
  views: {
    flat: { target: [0, FLOOR_Y, 0], dir: [0, 1, 0.002], span: [8, 8] },
    persp: { target: [0, 2.6, 0], dir: [0.1, 0.08, 1], span: [8, 6] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  allowNumbers: ["90"],
  growing: ["v"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, 0], size: [24, 18], rough: true },
    // a concrete plinth under the drum, the axle's bearing
    { kind: "box", id: "plinth", at: [0, 0.15, 0], size: [1.4, 0.3, 1.4], tone: "soft", look: "steel" },
    // the radius, on the drum's top rim (given data)
    { kind: "dim", id: "rDim", from: [0, FLOOR_Y + DRUM_H + 0.05, 0], to: [R, FLOOR_Y + DRUM_H + 0.05, 0], text: "r = 3\\,\\text{m}" },
    // the sense of turning, once, over the drum
    ...turnArrow(),
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, ang = b.ang ?? Math.atan2(b.y, b.x);
    const feet = place(b.x, b.y, RP, FLOOR_Y), mid = add(feet, [0, 0.55 * PERSON, 0]), chest = add(feet, [0, 0.72 * PERSON, 0]);
    const inward = mul(place(b.x, b.y, 1, 0), -1 / R) as V3;
    const back = add(mid, mul(inward, -0.12));
    const mw = mass(part);
    const items: Item[] = compact([
      { kind: "drum", id: "drum", at: [0, FLOOR_Y, 0], r: R, h: DRUM_H, angle: ang, floorDrop: DROP },
      // facing the axle, the back to the wall
      { kind: "actor", id: "person", at: feet, facing: 1, yaw: Math.atan2(-inward[2], inward[0]), height: PERSON, pose: "stand", character: "rider" },
      exact(scene, "v", add(chest, mul(inward, 0.35)), [b.vx, 0, -b.vy], "vel", "vel"),
    ]);
    if (part !== 0) {
      items.push(exact(scene, "w", mid, [0, -mw * g, 0], "force", "weight"));
      // the wall pushes toward the axle (the centripetal force, at ω = 2.6 s⁻¹: m·ω²·r), from the back
      items.push(exact(scene, "N", add(back, [0, 0.12, 0]), mul(inward, mw * W * W * RP), "force", "contact"));
      // the static friction along the wall, up: asked in ה, so a fixed length everywhere
      items.push(asked("f", back, [0, 1, 0], 1.1, undefined, part === 4 ? "ask" : "contact"));
    }
    const BADGE: V3 = [-4.6, FLOOR_Y + DRUM_H + 0.6, 0];
    if (part === 0) items.push({ kind: "label", id: "askF", at: BADGE, label: { heb: "אילו כוחות פועלים על האדם?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1) items.push(ask("askEq", BADGE, "\\Sigma F_y = ?,\\;\\; \\Sigma F_r = ?", [0, 0]));
    if (part === 2) items.push(ask("askW", BADGE, "\\omega_{min} = ?", [0, 0]));
    if (part === 3) items.push(ask("askW90", BADGE, "m = 90\\,\\text{kg}:\\;\\omega_{min}\\;?", [0, 0]));
    if (part === 4) items.push(ask("askF", BADGE, "f_s = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "שיטה קבועה לתרשים כוחות: קודם הכובד, ואחר כך כל מי שנוגע בגוף. כאן רק הדופן נוגעת באדם, אבל היא יכולה להפעיל שני כוחות שונים. אילו?",
      panel: panel([{ heb: "תרשים הכוחות על האדם, עם שם לכל כוח" }], []),
    },
    {
      continuous: true,
      caption: "שני צירים, שתי שאלות: בציר האנכי האדם לא זז, ובציר הרדיאלי הוא נע במעגל. ובתנועה מעגלית הציר הרדיאלי תמיד מצביע אל מרכז המעגל.",
      panel: panel([{ heb: "משוואות הכוחות בציר האנכי ובציר הרדיאלי" }], FORCES),
    },
    {
      continuous: true,
      caption: "'הכי איטי שעוד מחזיק' זה מצב גבול: החיכוך הסטטי בדיוק במקסימום שלו. השתמשו בשתי המשוואות מסעיף ב, ובדקו מה מצטמצם בדרך.",
      panel: panel([{ heb: "המהירות הזוויתית הקטנה ביותר:", tex: "\\omega_{min} = ?" }], FORCES),
    },
    {
      continuous: true,
      caption: "לפני שמחשבים מחדש, הסתכלו על הביטוי שקיבלתם בסעיף ג: האם המסה בכלל מופיעה בו? טריק קטן לבגרות: התשובה מחכה בסעיף הקודם.",
      panel: panel([{ heb: "האם", tex: "\\omega_{min}", then: "משתנה כשהמסה 90 ק\"ג?" }], FORCES, [{ heb: "בסעיף הזה:", tex: "m = 90\\,\\text{kg}" }]),
    },
    {
      continuous: true,
      caption: "זהירות, מלכודת נפוצה: חיכוך סטטי הוא לא תמיד מקדם כפול נורמלי. זה רק המקסימום שלו. האדם לא זז למטה, אז בדקו מה החיכוך צריך לאזן בציר האנכי.",
      panel: panel([{ heb: "כוח החיכוך הסטטי על אדם של 90 ק\"ג:", tex: "f_s = ?" }], FORCES, [{ heb: "בסעיף הזה:", tex: "m = 90\\,\\text{kg},\\;\\; \\omega = 2.6\\,\\text{s}^{-1}" }]),
    },
  ],
};

/** One curved arrow over the drum: the sense of turning (counterclockwise seen from above), drawn once. */
function turnArrow(): Item[] {
  const y = FLOOR_Y + DRUM_H + 0.35, r = R * 0.55, a0 = -0.4, a1 = 1.9;
  const pt = (a: number): V3 => [r * Math.cos(a), y, -r * Math.sin(a)];
  const pts = Array.from({ length: 25 }, (_, i) => pt(a0 + ((a1 - a0) * i) / 24));
  const tip = pt(a1);
  return [
    { kind: "line", id: "turn", pts, tone: "text", width: 1.5 },
    { kind: "arrow", id: "turnTip", from: tip, vec: [-Math.sin(a1) * 0.3, 0, -Math.cos(a1) * 0.3], tone: "text", label: tex("\\omega", "text") },
  ];
}

// only the arrows each part is about (owner, 2026-12-21)
relevantOnly(scene, { 0: ["v"], 1: ["v"], 2: ["v"], 3: ["v"], 4: ["v"] });
