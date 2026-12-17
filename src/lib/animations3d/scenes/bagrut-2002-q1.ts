import { spec as base } from "../../animations/q/bagrut-2002-q1";
import type { Item, Legend3, Panel3, Row3, Scene3D } from "../types";
import { vehicleBox } from "../types";
import { ask, compact, exact, forestRoad, measure, meetNote, roadIds, sceneryIds, SKETCH_NOTE, tex } from "./_kit";

/**
 * 2002 q1 in 3D: a car drives away at a constant 108 km/h (30 m/s); when it is 87.5 m ahead, the police motorcycle
 * starts from rest at 4 m/s² (t = 0). Every place is the verified model's (`base.formula()`): x_M = 2t², x_c = 87.5 + 30t,
 * they meet at t = 17.5 s, 612.5 m from the start.
 * Rule 2 (owner): on a 650 m road a real car is a few pixels on a phone, so the vehicles are drawn about 13 times larger
 * than life (car 56 m, motorcycle 40 m; the gap of 87.5 m between their middles still shows as a gap). The point of each vehicle that moves is its middle, exactly the model's x, and
 * the two lanes are side by side, so the catch is where the two middles line up.
 * Velocity vectors (owner, 2026-12-16): each body's velocity vector starts at the body (over its middle, the model's
 * point, just above its roof) and points along the motion; its length is in exact proportion to the model's speed at
 * every moment, so the car's stays the same and the motorcycle's grows steadily with its acceleration (4 m/s²). The
 * length never shows a number (no scale on the screen), so it explains the motion without giving an answer. They stay
 * cobalt (a length in proportion always is); in ה the orange badge `v(t) = ?` marks what is asked.
 * Text never moves while a part plays (owner, 2026-12-16): the arrows riding on the vehicles carry no label (they are
 * named in the panel's legend), the vehicles' names are painted on them only (`onBody: "only"`), and every badge and
 * reading has a fixed place in the picture.
 * Part א: the question asks what "4 m/s every second" means. A reading in a fixed place shows the speed at the last
 * whole second (after n seconds, 4n m/s: 0, 4, 8, … 20), with holds after 1, 2 and 3 s, while the arrow on the
 * motorcycle grows; the part plays the first 5 seconds (`to`), so the fixed picture is close. These per-second numbers
 * are the definition the part asks about, not an answer of another part (ה asks for the graph to the catch at 17.5 s,
 * where the speed is 70 m/s; that never shows).
 * Meeting rule (owner, 2026-12-15): at the catch (ד) the two places are marked equal, `x_M = x_c`, and a note under the
 * picture says to equate the two position equations (no algebra). Graph-sketch rule: ה's note says to mark every
 * critical time and value on the axes.
 */
const k = 1 / 40;
export const CAR_LEN = 56, MOTO_LEN = 40;
export const Z_CAR = -12, Z_MOTO = 12;
/** The heights (m) of the arrows over each vehicle (just above its roof) and of the fixed badges and the x axis. */
export const Y_VC = vehicleBox("sportscar", CAR_LEN)[1] + 8, Y_VM = vehicleBox("policebike", MOTO_LEN)[1] + 8, Y_AM = Y_VM + 18;
const L_ASK = 95, L_AXIS = 130;
/** Part א: the whole seconds the motorcycle's speed is read at (0 … 5 s, the part's end), and the speed then (4 m/s more each second). */
export const SECONDS = Array.from({ length: 6 }, (_, n) => n);
export const speedAt = (n: number) => 4 * n;
const P = (x: number, y: number, z = 0): [number, number, number] => [x * k, y * k, z * k];
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [320 * k, -60 * k], size: [1000 * k, 600 * k], rough: true },
  // a country road through a pine forest (owner, 2026-12-17): the trees and the posts are sized to the enlarged
  // vehicles (scenery, not data), and stand only behind the road
  ...forestRoad("road", -60 * k, 720 * k, -26 * k, 26 * k, 3.6 * k),
];

const given: Row3[] = [
  { heb: "המכונית נוסעת במהירות קבועה:", tex: "108\\,\\text{km/h}" },
  { heb: "ברגע", tex: "t = 0", then: "היא לפני השוטר:" },
  { tex: "87.5\\,\\text{m}" },
  { heb: "השוטר יוצא ממנוחה בתאוצה קבועה:", tex: "a = 4\\,\\text{m/s}^2" },
];
/** The arrows' legend: the vectors on the moving vehicles are named here, not by labels that would ride along. */
const LEG = {
  vm: (): Legend3 => ({ tone: "vel", tex: "\\vec v_M", heb: "המהירות של השוטר (מעל האופנוע)" }),
  vc: (): Legend3 => ({ tone: "vel", tex: "\\vec v_c", heb: "המהירות של המכונית (מעליה)" }),
  a: { tone: "acc", tex: "\\vec a", heb: "התאוצה של השוטר" } as Legend3,
};
const panel = (a: Row3[], legend: Legend3[]): Panel3 => ({ given, asked: a, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  // 30 m/s → 1.5 units (60 m), the catch's 70 m/s → 140 m; 4 m/s² → 0.6 units (24 m): arrows in proportion
  scale: { vel: 1.5 / 30, acc: 0.15 },
  axis: { dir: [1, 0, 0] },
  unframed: [...roadIds(SETTING, "road"), ...sceneryIds(SETTING)],
  views: {
    flat: { target: P(320, 20), dir: [0, 0, 1], span: [720 * k, 120 * k] },
    persp: { target: P(320, 20), dir: [0.12, 0.08, 1], span: [720 * k, 120 * k] },
  },
  // א (owner override): the per-second readings, after n = 1 … 5 s, 4n m/s
  allowNumbers: [...SECONDS.map(String), ...SECONDS.map((n) => String(speedAt(n)))],
  // each vehicle's velocity vector grows (or stays) with the motion in every part, ה included (owner, 2026-12-16)
  growing: ["vm", "vc"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), mo = s.m, c = s.c;
    const caught = t >= m.events.catch - 1e-9;
    // the badges' fixed place: over the middle of what the part shows (א plays only the first 5 s, near the start)
    const X_BADGE = part === 0 ? 120 : 320;
    const items = compact([
      { kind: "vehicle", id: "car", at: P(c.x, 0, Z_CAR), len: CAR_LEN * k, look: "sportscar", tone: "paint", facing: 1, label: { heb: "מכונית", tone: "text", onBody: "only" } },
      { kind: "vehicle", id: "moto", at: P(mo.x, 0, Z_MOTO), len: MOTO_LEN * k, look: "policebike", tone: "paint", facing: 1, label: { heb: "שוטר", tone: "text", onBody: "only" } },
      // each velocity vector starts at its vehicle and points along the motion, in exact proportion to the speed at this
      // moment: the car's stays the same, the motorcycle's grows with its acceleration (none at rest)
      exact(scene, "vc", P(c.x, Y_VC, Z_CAR), [c.vx, 0, 0], "vel", "vel"),
      mo.vx > 1e-6 && exact(scene, "vm", P(mo.x, Y_VM, Z_MOTO), [mo.vx, 0, 0], "vel", "vel"),
      // the acceleration is data (4 m/s²): in proportion, over the motorcycle's velocity
      (part === 0 || part === 1) && exact(scene, "am", P(mo.x, Y_AM, Z_MOTO), [4, 0, 0], "acc", "acc"),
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
    if (part === 0) {
      // א: the speed read at the last whole second, in a fixed place (its text steps, its place never moves)
      const n = Math.min(Math.floor(t + 1e-9), SECONDS[SECONDS.length - 1]), v = speedAt(n);
      items.push({ kind: "label", id: "read", at: P(X_BADGE, L_ASK + 35, 0), label: tex(`t = ${n}\\,\\text{s}:\\;\\; v_M = ${v}${v ? "\\,\\text{m/s}" : ""}`, "vel"), offsetPx: [0, 0] });
      // what the part asks, in orange: how much the speed grows from one reading to the next
      items.push(ask("askDv", P(X_BADGE, L_ASK, 0), "\\Delta v = ?", [0, 0]));
    }
    if (part === 1) items.push(ask("askXm", P(X_BADGE, L_ASK, 0), "x_M(t) = ?", [0, 0]));
    if (part === 2) items.push(ask("askXc", P(X_BADGE, L_ASK, 0), "x_c(t) = ?", [0, 0]));
    // ד (meeting rule): at the catch the two places are the same, the equality the student writes; the time stays asked
    if (part === 3 && caught) items.push(
      ...measure("tCatch", P(c.x, 1, 30), P(c.x, L_ASK, 30), "t = ?", [44, 0]),
      { kind: "label", id: "meet", at: P(c.x, L_ASK, 30), label: tex("x_M = x_c", "ask"), offsetPx: [0, -18] },
    );
    if (part === 4) items.push(ask("askV", P(X_BADGE, L_ASK, 0), "v(t) = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "השוטר יוצא ממנוחה, והחץ הסגול הוא התאוצה שלו: הוא לא משתנה לאורך כל הדרך. חץ המהירות הכחול שמעליו מתארך בקצב קבוע, ולמעלה רשומה המהירות בסוף כל שנייה. בכמה היא גדלה בכל שנייה?",
      to: () => SECONDS[SECONDS.length - 1],
      holds: () => [1, 2, 3].map((n) => ({ at: n, label: n === 1 ? "אחרי שנייה אחת" : `אחרי ${n} שניות` })),
      panel: panel([{ heb: "המשמעות של תאוצה קבועה של", tex: "4\\,\\text{m/s}^2" }], [LEG.vm(), LEG.a, LEG.vc()]),
    },
    {
      caption: "הראשית היא המקום שבו השוטר מתחיל, והכיוון החיובי הוא כיוון הנסיעה. איפה השוטר נמצא בכל רגע? צריך ביטוי שתלוי בזמן.",
      panel: panel([{ heb: "המקום של האופנוע לפי הזמן:", tex: "x_M(t) = ?" }], [LEG.vm(), LEG.a, LEG.vc()]),
    },
    {
      caption: "אותו ציר בדיוק, אבל עכשיו עוקבים אחרי המכונית. שימו לב איפה היא נמצאת כבר ברגע שהשוטר יוצא, ושהיא לא מאיצה.",
      panel: panel([{ heb: "המקום של המכונית לפי הזמן:", tex: "x_c(t) = ?" }], [LEG.vm(), LEG.vc()]),
    },
    {
      caption: "בהתחלה המכונית מתרחקת, אבל השוטר מאיץ בלי הפסקה ומצמצם את הפער. בסוף הוא מגיע בדיוק למקום של המכונית. אחרי כמה זמן?",
      panel: panel([{ heb: "הזמן עד שהשוטר משיג את המכונית:", tex: "t = ?" }], [LEG.vm(), LEG.vc()]),
      note: meetNote("השוטר", "המכונית"),
    },
    {
      caption: "עקבו אחרי שני חצי המהירות עד רגע ההשגה: החץ של המכונית לא משתנה. מה קורה למהירות של השוטר? את זה צריך לשרטט בגרף אחד לשניהם.",
      panel: panel([{ heb: "גרף המהירות של המכונית ושל האופנוע לפי הזמן:", tex: "v(t) = ?" }], [LEG.vm(), LEG.vc()]),
      note: SKETCH_NOTE,
    },
  ],
};
