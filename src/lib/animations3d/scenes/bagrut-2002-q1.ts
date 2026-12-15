import { spec as base } from "../../animations/q/bagrut-2002-q1";
import type { Item, Panel3, Row3, Scene3D } from "../types";
import { ask, asked, compact, exact, measure, meetNote, road, roadIds, SKETCH_NOTE, tex } from "./_kit";

/**
 * 2002 q1 in 3D: a car drives away at a constant 108 km/h (30 m/s); when it is 87.5 m ahead, the police motorcycle
 * starts from rest at 4 m/s² (t = 0). Every place is the verified model's (`base.formula()`): x_M = 2t², x_c = 87.5 + 30t,
 * they meet at t = 17.5 s, 612.5 m from the start.
 * Rule 2 (owner): on a 650 m road a real car is a few pixels on a phone, so the vehicles are drawn about 13 times larger
 * than life (car 56 m, motorcycle 40 m; the gap of 87.5 m between their middles still shows as a gap). The point of each vehicle that moves is its middle, exactly the model's x, and
 * the two lanes are side by side, so the catch is where the two middles line up.
 * Arrows: the car's velocity is data (108 km/h, in proportion); the motorcycle's acceleration is data (4 m/s², in
 * proportion); the motorcycle's velocity is asked (part ה, its graph), so it has a fixed length, orange in ה.
 * Owner override (2026-12-15), part א only: the question asks what "4 m/s every second" means, so the motorcycle's
 * speed is shown as a reading taken every whole second: the arrow `vm1` is in proportion to the model's speed at the
 * last whole second (4n m/s after n seconds: 0, 4, 8, … 20) and its label shows that number, so both step up by 4 every
 * second. The part plays the first 5 seconds only (`to`), so the fixed picture is close enough to see every step.
 * These per-second numbers are the definition the part asks about, not an answer of another part (ה asks for the
 * graph to the catch at 17.5 s, where the speed is 70 m/s; that never shows).
 * Meeting rule (owner, 2026-12-15): at the catch (ד) the two places are marked equal, `x_M = x_c`, and a note under the
 * picture says to equate the two position equations (no algebra). Graph-sketch rule: ה's note says to mark every
 * critical time and value on the axes.
 */
const k = 1 / 40;
export const CAR_LEN = 56, MOTO_LEN = 40;
export const Z_CAR = -12, Z_MOTO = 12;
/** Part א: the whole seconds the motorcycle's speed is read at (0 … 5 s, the part's end), and the speed then (4 m/s more each second). */
export const SECONDS = Array.from({ length: 6 }, (_, n) => n);
export const speedAt = (n: number) => 4 * n;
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
  // א (owner override): the per-second readings, after n = 1 … 5 s, 4n m/s
  allowNumbers: [...SECONDS.map(String), ...SECONDS.map((n) => String(speedAt(n)))],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), mo = s.m, c = s.c;
    const caught = t >= m.events.catch - 1e-9;
    // fixed lanes (m above the road): the scene is 720 m wide, so each lane gets its own height and no label rides on
    // another while the vehicles drive (the picture's scale is set by the width, so the lanes cost no zoom)
    const L_VC = 60, L_ACC = 95, L_VM = 130, L_ASK = 170, L_AXIS = 205;
    const items = compact([
      { kind: "vehicle", id: "car", at: P(c.x, 0, Z_CAR), len: CAR_LEN * k, look: "car", tone: "b2", facing: 1, label: { heb: "מכונית", tone: "text", onBody: true } },
      { kind: "vehicle", id: "moto", at: P(mo.x, 0, Z_MOTO), len: MOTO_LEN * k, look: "motorcycle", tone: "body", facing: 1, label: { heb: "שוטר", tone: "text", onBody: true } },
      // the car's velocity is data (108 km/h): in proportion, above the car
      exact(scene, "vc", P(c.x - 20, L_VC, Z_CAR), [c.vx, 0, 0], "vel", "vel", "\\vec v_c"),
      // the motorcycle's velocity is asked in ה (its graph): exact direction, fixed length, orange in ה; none at rest
      part !== 0 && mo.vx > 1e-6 && asked("vm", P(mo.x - 20, L_VM, Z_MOTO), [1, 0, 0], 2.2, "\\vec v_M", part === 4 ? "ask" : "vel"),
      // the acceleration is data (4 m/s²): in proportion, under the motorcycle's velocity
      (part === 0 || part === 1) && exact(scene, "am", P(mo.x - 20, L_ACC, Z_MOTO), [4, 0, 0], "acc", "acc", "\\vec a"),
    ]);
    // the given 87.5 m, while the motorcycle has hardly moved
    if (t <= 2) items.push({ kind: "dim", id: "d0", from: P(0, 2, 30), to: P(87.5, 2, 30), text: "87.5\\,\\text{m}" });
    if (part === 1 || part === 2) {
      // the axis the question chooses: origin where the motorcycle starts, positive in the direction of driving
      items.push(
        // above everything that moves (an arrow under the road would be hidden by the ground)
        { kind: "line", id: "x0", pts: [P(0, 0, 30), P(0, L_AXIS, 30)], tone: "text", width: 2 },
        { kind: "label", id: "x0L", at: P(0, 0, 30), label: tex("x = 0", "text"), offsetPx: [0, 16] },
        { kind: "arrow", id: "xAxis", from: P(0, L_AXIS, 30), vec: [160 * k, 0, 0], tone: "text", label: tex("x", "text") },
      );
    }
    // א (owner override): the speed read at the last whole second, in proportion, with its number; 0 before the first second
    if (part === 0) {
      const n = Math.min(Math.floor(t + 1e-9), SECONDS[SECONDS.length - 1]), v = speedAt(n), from = P(mo.x - 20, L_VM, Z_MOTO);
      const read = `v_M = ${v}${v ? "\\,\\text{m/s}" : ""}`;
      items.push(v ? exact(scene, "vm1", from, [v, 0, 0], "vel", "vel", read) : { kind: "label", id: "vm1", at: from, label: tex(read, "vel"), offsetPx: [0, -10] });
      // what the part asks, in orange: how much the speed grows from one reading to the next
      items.push(ask("askDv", P(mo.x, L_ASK, Z_MOTO), "\\Delta v = ?", [0, -10]));
    }
    if (part === 1) items.push(ask("askXm", P(mo.x, L_ASK, Z_MOTO), "x_M(t) = ?", [0, -10]));
    if (part === 2) items.push(ask("askXc", P(c.x, L_ASK, Z_CAR), "x_c(t) = ?", [0, -10]));
    // ד (meeting rule): at the catch the two places are the same, the equality the student writes; the time stays asked
    if (part === 3 && caught) items.push(
      ...measure("tCatch", P(c.x, 1, 30), P(c.x, L_ASK, 30), "t = ?", [44, 0]),
      { kind: "label", id: "meet", at: P(c.x, L_ASK, 30), label: tex("x_M = x_c", "ask"), offsetPx: [0, -18] },
    );
    if (part === 4) items.push(ask("askV", P(mo.x, L_ASK, Z_MOTO), "v(t) = ?", [0, -10]));
    return items;
  },
  parts: [
    {
      caption: "השוטר יוצא ממנוחה, והחץ הסגול הוא התאוצה שלו: הוא לא משתנה לאורך כל הדרך. החץ הכחול מראה את המהירות שלו בסוף כל שנייה. בכמה היא גדלה בכל שנייה?",
      to: () => SECONDS[SECONDS.length - 1],
      holds: () => [1, 2, 3].map((n) => ({ at: n, label: n === 1 ? "אחרי שנייה אחת" : `אחרי ${n} שניות` })),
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
      note: meetNote("השוטר", "המכונית"),
    },
    {
      caption: "עקבו אחרי שני חצי המהירות עד רגע ההשגה: החץ של המכונית לא משתנה. מה קורה למהירות של השוטר? את זה צריך לשרטט בגרף אחד לשניהם.",
      panel: panel([{ heb: "גרף המהירות של המכונית ושל האופנוע לפי הזמן:", tex: "v(t) = ?" }]),
      note: SKETCH_NOTE,
    },
  ],
};
