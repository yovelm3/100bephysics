import { spec as base } from "../../animations/q/bagrut-2002-q1";
import type { Item, Panel3, Row3, Scene3D } from "../types";
import { ask, asked, compact, exact, heb, measure, road, roadIds, tex } from "./_kit";

/**
 * 2002 q1 in 3D: a car drives away at a constant 108 km/h (30 m/s); when it is 87.5 m ahead, the police motorcycle
 * starts from rest at 4 m/s² (t = 0). Every place is the verified model's (`base.formula()`): x_M = 2t², x_c = 87.5 + 30t,
 * they meet at t = 17.5 s, 612.5 m from the start.
 * Rule 2 (owner): on a 650 m road a real car is a few pixels on a phone, so the vehicles are drawn about 13 times larger
 * than life (car 56 m, motorcycle 40 m; the gap of 87.5 m between their middles still shows as a gap). The point of each vehicle that moves is its middle, exactly the model's x, and
 * the two lanes are side by side, so the catch is where the two middles line up.
 * Arrows: the car's velocity is data (108 km/h, in proportion); the motorcycle's acceleration is data (4 m/s², in
 * proportion); the motorcycle's velocity is asked (part ה, its graph), so it has a fixed length, orange in ה.
 */
const k = 1 / 40;
export const CAR_LEN = 56, MOTO_LEN = 40;
export const Z_CAR = -12, Z_MOTO = 12;
const P = (x: number, y: number, z = 0): [number, number, number] => [x * k, y * k, z * k];
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [320 * k, 0], size: [1000 * k, 300 * k], rough: true },
  ...road("road", -60 * k, 720 * k, -26 * k, 26 * k),
];

const given: Row3[] = [
  { heb: "המכונית נוסעת במהירות קבועה:", tex: "108\\,\\text{km/h}" },
  { heb: "ברגע", tex: "t = 0", then: "היא לפני השוטר:" },
  { tex: "87.5\\,\\text{m}" },
  { heb: "השוטר יוצא ממנוחה בתאוצה קבועה:", tex: "a = 4\\,\\text{m/s}^2" },
];
const panel = (a: Row3[]): Panel3 => ({ given, asked: a });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  // 30 m/s → 3 units (120 m); 4 m/s² → 1.8 units: arrows in proportion
  scale: { vel: 3 / 30, acc: 0.45 },
  axis: { dir: [1, 0, 0] },
  unframed: roadIds(SETTING, "road"),
  views: {
    flat: { target: P(320, 20), dir: [0, 0, 1], span: [720 * k, 120 * k] },
    persp: { target: P(320, 20), dir: [0.12, 0.08, 1], span: [720 * k, 120 * k] },
  },
  allowNumbers: ["0"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), mo = s.m, c = s.c;
    const caught = t >= m.events.catch - 1e-9;
    const moTop = 0.78 * MOTO_LEN, carTop = 0.36 * CAR_LEN;
    const items = compact([
      { kind: "vehicle", id: "car", at: P(c.x, 0, Z_CAR), len: CAR_LEN * k, look: "car", tone: "b2", facing: 1, label: heb("מכונית", "text") },
      { kind: "vehicle", id: "moto", at: P(mo.x, 0, Z_MOTO), len: MOTO_LEN * k, look: "motorcycle", tone: "body", facing: 1, label: heb("שוטר", "text") },
      // the car's velocity is data (108 km/h): in proportion, above the car
      exact(scene, "vc", P(c.x - 20, carTop + 18, Z_CAR), [c.vx, 0, 0], "vel", "vel", "\\vec v_c"),
      // the motorcycle's velocity is asked in ה (its graph): exact direction, fixed length, orange in ה; none at rest
      mo.vx > 1e-6 && asked("vm", P(mo.x - 20, moTop + 22, Z_MOTO), [1, 0, 0], 2.2, "\\vec v_M", part === 4 ? "ask" : "vel"),
      // the acceleration is data (4 m/s²): in proportion, under the motorcycle's velocity
      (part === 0 || part === 1) && exact(scene, "am", P(mo.x - 20, moTop + 6, Z_MOTO), [4, 0, 0], "acc", "acc", "\\vec a"),
    ]);
    // the given 87.5 m, while the motorcycle has hardly moved
    if (t <= 2) items.push({ kind: "dim", id: "d0", from: P(0, -8, 30), to: P(87.5, -8, 30), text: "87.5\\,\\text{m}" });
    if (part === 1 || part === 2) {
      // the axis the question chooses: origin where the motorcycle starts, positive in the direction of driving
      items.push(
        // above everything that moves (an arrow under the road would be hidden by the ground)
        { kind: "line", id: "x0", pts: [P(0, 0, 30), P(0, 84, 30)], tone: "text", width: 2 },
        { kind: "label", id: "x0L", at: P(0, 0, 30), label: tex("x = 0", "text"), offsetPx: [0, 16] },
        { kind: "arrow", id: "xAxis", from: P(0, 84, 30), vec: [160 * k, 0, 0], tone: "text", label: tex("x", "text") },
      );
    }
    // א asks what a steady 4 m/s² means: the badge sits on the (given, proportional) acceleration arrow
    if (part === 0) items.push(ask("askMean", P(mo.x, moTop + 6, Z_MOTO), "a = 4\\,\\text{m/s}^2\\;?", [0, -56]));
    if (part === 1) items.push(ask("askXm", P(mo.x, moTop, Z_MOTO), "x_M(t) = ?", [0, -56]));
    if (part === 2) items.push(ask("askXc", P(c.x, carTop, Z_CAR), "x_c(t) = ?", [0, -56]));
    if (part === 3 && caught) items.push(...measure("tCatch", P(c.x, -14, 30), P(c.x, carTop + 60, 30), "t = ?", [44, 0]));
    if (part === 4) items.push(ask("askV", P(mo.x, moTop, Z_MOTO), "v(t) = ?", [0, -56]));
    return items;
  },
  parts: [
    {
      caption: "השוטר יוצא ממנוחה, והחץ הסגול הוא התאוצה שלו: הוא לא משתנה לאורך כל הדרך. מה זה אומר על המהירות של השוטר בכל שנייה שעוברת?",
      panel: panel([{ heb: "המשמעות של תאוצה קבועה של", tex: "4\\,\\text{m/s}^2" }]),
    },
    {
      caption: "הראשית היא המקום שבו השוטר מתחיל, והכיוון החיובי הוא כיוון הנסיעה. איפה השוטר נמצא בכל רגע? צריך ביטוי שתלוי בזמן.",
      panel: panel([{ heb: "המקום של האופנוע לפי הזמן:", tex: "x_M(t) = ?" }]),
    },
    {
      caption: "אותו ציר בדיוק, אבל עכשיו עוקבים אחרי המכונית. שימו לב איפה היא נמצאת כבר ברגע שהשוטר יוצא, ושהיא לא מאיצה.",
      panel: panel([{ heb: "המקום של המכונית לפי הזמן:", tex: "x_c(t) = ?" }]),
    },
    {
      caption: "בהתחלה המכונית מתרחקת, אבל השוטר מאיץ בלי הפסקה ומצמצם את הפער. בסוף הוא מגיע בדיוק למקום של המכונית. אחרי כמה זמן?",
      panel: panel([{ heb: "הזמן עד שהשוטר משיג את המכונית:", tex: "t = ?" }]),
    },
    {
      caption: "עקבו אחרי שני חצי המהירות עד רגע ההשגה: החץ של המכונית לא משתנה. מה קורה למהירות של השוטר? את זה צריך לשרטט בגרף אחד לשניהם.",
      panel: panel([{ heb: "גרף המהירות של המכונית ושל האופנוע לפי הזמן:", tex: "v(t) = ?" }]),
    },
  ],
};
