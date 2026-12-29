import { spec as base } from "../../animations/q/bagrut-2008-q1";
import type { Graph3, Item, Panel3, Row3, Scene3D } from "../types";
import { vehicleBox } from "../types";
import { ask, asked, compact, exact, forestRoad, heb, meetNote, roadIds, sceneryIds, tex } from "./_kit";

/**
 * 2008 q1 in 3D: at t = 0 a car crosses the red light (x = 0) at 25 m/s; it brakes evenly from 5 s and stops at 15 s.
 * A police motorcycle waits at x = 30 m and starts at the same moment at 2 m/s². Every place is the verified model's
 * (`base.formula()`): the car passes the motorcycle at 1.26 s, the motorcycle passes the car at 14.83 s, the speeds are
 * equal at 8.33 s, and at 15 s the car is at 250 m and the motorcycle at 255 m.
 * Rule 2 (owner): on a 280 m road the vehicles are drawn about 7 times larger than life (car 32 m, motorcycle 24 m),
 * so they show on a phone; the point that moves is the middle of each vehicle, exactly the model's x, in two lanes side
 * by side, so a pass is where the two middles line up.
 * Arrows: both velocities are data (the question's graph ב), in proportion. The accelerations are asked (א: the
 * motorcycle's, ב: the car's): exact direction, fixed length, only in their own part, orange.
 * Meeting rule (owner, 2026-12-15), part ד: at each passing (the model's `pass1`, `pass2`) the equality of the two
 * places, `x_M = x_c`, shows over the passing place for a moment only (so it never stays on the screen as a count,
 * not even on the part's last frame at 15 s, 0.17 s after the second passing); the player stops on each passing (a
 * hold), so the student still sees it. The note under the picture says to equate the two position equations. The
 * names are painted on the vehicles.
 * Look (owner, 2026-12-17, from his inspiration photos, approved for every scene on 2026-12-20): a yellow sports car
 * and a white police motorcycle with its rider, on a country road with marker posts, pines and a hazy ridge, all behind
 * the road. The car's line in the panel's graph is in the car's paint.
 */
/** ד: how long (story seconds) the equality stays on each side of a passing. */
export const MEET_SHOW = 0.15;
const k = 1 / 16;
export const CAR_LEN = 32, MOTO_LEN = 24;
export const Z_CAR = -9, Z_MOTO = 9;
const P = (x: number, y: number, z = 0): [number, number, number] => [x * k, y * k, z * k];
const SETTING: Item[] = [
  { kind: "ground", id: "ground", y: 0, center: [130 * k, -40 * k], size: [600 * k, 400 * k], rough: true },
  ...forestRoad("road", -30 * k, 300 * k, -20 * k, 20 * k, 1.4 * k),
  // the traffic light at x = 0, on the far side of the road
  { kind: "box", id: "pole", at: P(0, 7, -24), size: [0.9 * k, 14 * k, 0.9 * k], tone: "soft", look: "steel" },
  { kind: "box", id: "lamp", at: P(0, 15.5, -24), size: [2.6 * k, 6 * k, 2.2 * k], tone: "soft", look: "road" },
  { kind: "sphere", id: "red", at: P(0, 17.2, -22.8), r: 0.9 * k, tone: "force" },
  { kind: "label", id: "x0", at: P(0, -2, 22), label: tex("x = 0", "data"), offsetPx: [0, 16] },
  { kind: "label", id: "x30", at: P(30, -2, 22), label: tex("30\\,\\text{m}", "data"), offsetPx: [10, 38] },
];

/** The question's graph ב: the speeds of the car and of the motorcycle (data). */
const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 17, ticks: [5, 15] },
  y: { label: "v\\,(\\text{m/s})", min: 0, max: 33, ticks: [25, 30] },
  lines: [
    { pts: [[0, 25], [5, 25], [15, 0]], tone: "paint", name: "מכונית" },
    { pts: [[0, 0], [15, 30]], tone: "body", name: "אופנוע" },
  ],
  title: "תרשים ב בשאלה:",
};
const given: Row3[] = [
  { heb: "ציר", tex: "x", then: "שראשיתו ברמזור, והכיוון החיובי ימינה." },
  { heb: "השוטר מחכה בנקודה", tex: "x = 30\\,\\text{m}" },
  { heb: "ברגע", tex: "t = 0", then: "המכונית חוצה ברמזור, והשוטר יוצא." },
];
const panel = (a: Row3[]): Panel3 => ({ given, asked: a, graph: GRAPH });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 30 m/s → 2.4 units (38 m): arrows in proportion
  scale: { vel: 0.08 },
  axis: { dir: [1, 0, 0] },
  unframed: [...roadIds(SETTING, "road"), ...sceneryIds(SETTING)],
  views: {
    flat: { target: P(130, 15), dir: [0, 0, 1], span: [310 * k, 60 * k] },
    persp: { target: P(130, 15), dir: [0.12, 0.08, 1], span: [310 * k, 60 * k] },
  },
  allowNumbers: ["0", "25"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), c = s.c, mo = s.m;
    const carTop = vehicleBox("sportscar", CAR_LEN)[1], moTop = vehicleBox("policebike", MOTO_LEN)[1];
    const items = compact([
      { kind: "vehicle", id: "car", at: P(c.x, 0, Z_CAR), len: CAR_LEN * k, look: "sportscar", tone: "paint", facing: 1, label: { heb: "מכונית", tone: "text", onBody: true } },
      { kind: "vehicle", id: "moto", at: P(mo.x, 0, Z_MOTO), len: MOTO_LEN * k, look: "policebike", tone: "paint", facing: 1, label: { heb: "שוטר", tone: "text", onBody: true } },
      // the velocities are data (the graph): in proportion, above each vehicle; none at rest
      c.vx > 1e-6 && exact(scene, "vc", P(c.x - 8, carTop + 10, Z_CAR), [c.vx, 0, 0], "vel", "vel", "\\vec v_c"),
      mo.vx > 1e-6 && exact(scene, "vm", P(mo.x - 8, moTop + 8, Z_MOTO), [mo.vx, 0, 0], "vel", "vel", "\\vec v_M"),
      // the asked accelerations: fixed length, exact direction, only in their own part
      part === 0 && asked("am", P(mo.x - 8, moTop + 20, Z_MOTO), [1, 0, 0], 1.3, "\\vec a_M"),
      part === 1 && t >= 5 - 1e-9 && t < 15 - 1e-9 && asked("ac", P(c.x + 8, carTop + 22, Z_CAR), [-1, 0, 0], 1.3, "\\vec a_c"),
    ]);
    if (part === 0) items.push(ask("askA", P(mo.x, moTop, Z_MOTO), "a_M = ?", [0, -64]));
    if (part === 1 && t >= 5 - 1e-9) items.push(ask("askA", P(c.x, carTop, Z_CAR), "a_c = ?", [0, -64]));
    if (part === 2 && t >= 15 - 1e-9) items.push({ kind: "label", id: "askWho", at: P((c.x + mo.x) / 2, moTop + 30, 0), label: heb("מי לפני מי?", "ask"), offsetPx: [0, -20] });
    if (part === 3) for (const e of ["pass1", "pass2"]) {
      const te = m.events[e];
      if (Math.abs(t - te) <= MEET_SHOW + 1e-9) items.push({ kind: "label", id: `meet${e}`, at: P(m.state(te).c.x, carTop + 18, 0), label: tex("x_M = x_c", "ask"), offsetPx: [0, -12] });
    }
    if (part === 3) items.push({ kind: "label", id: "askCount", at: P(130, moTop + 30, 0), label: heb("כמה פעמים חולפים?", "ask"), offsetPx: [0, -20] });
    if (part === 4 && t >= 15 - 1e-9) items.push(ask("askAvg", P((c.x + mo.x) / 2, moTop + 30, 0), "\\bar v_M \\;?\\; \\bar v_c", [0, -20]));
    if (part === 5) items.push(ask("askV", P((c.x + mo.x) / 2, moTop + 36, 0), "v_c = v_M\\;?", [0, -20]));
    return items;
  },
  parts: [
    {
      caption: "השוטר מחכה בצד ויוצא ממנוחה באותו רגע שהמכונית עוברת באדום. לפי הגרף, כמה מהירות הוא מוסיף בכל שנייה? זה בדיוק מה שהתאוצה אומרת.",
      panel: panel([{ heb: "התאוצה של האופנוע, והמשמעות שלה:", tex: "a_M = ?" }]),
    },
    {
      caption: "חמש שניות המכונית נוסעת במהירות קבועה, ואז הנהג בולם עד שהיא נעצרת. החץ של המהירות מתקצר. לאן מכוונת התאוצה, ומה אומר הסימן שלה?",
      panel: panel([{ heb: "התאוצה של המכונית לפי ציר", tex: "x", then: "בזמן הבלימה:" }, { tex: "a_c = ?" }]),
    },
    {
      caption: "עוקבים אחרי שניהם עד שהמכונית עוצרת. ברגע האחרון, מי נמצא רחוק יותר מהרמזור? כדאי לחשב, כי בעין קשה להכריע.",
      panel: panel([{ heb: "מי מקדים את מי ברגע", tex: "t = 15\\,\\text{s}", then: "?" }]),
    },
    {
      caption: "בהתחלה המכונית מהירה, אחר כך היא מאטה והאופנוע ממשיך להאיץ. ספרו כמה פעמים אחד מהם עוקף את השני בדרך.",
      panel: panel([{ heb: "כמה פעמים כלי הרכב חולפים זה על פני זה עד", tex: "t = 15\\,\\text{s}", then: "?" }]),
      note: meetNote("השוטר", "המכונית"),
      holds: (m) => ["pass1", "pass2"].map((e) => ({ at: m.events[e], label: "חולפים זה על פני זה" })),
    },
    {
      caption: "מהירות ממוצעת היא הדרך שעברו חלקי הזמן. שניהם נוסעים אותו זמן, אז השאלה היא מאיפה כל אחד התחיל ואיפה הוא סיים.",
      panel: panel([{ heb: "המהירות הממוצעת של האופנוע לעומת המכונית, עד", tex: "t = 15\\,\\text{s}", then: ": גדולה, קטנה או שווה?" }]),
    },
    {
      caption: "חץ אחד מתארך וחץ אחד מתקצר. יש רגע אחד שבו הם בדיוק באותו אורך. מתי זה קורה? הגרף בצד יכול לעזור.",
      panel: panel([{ heb: "מתי המהירויות שוות:", tex: "t = ?" }]),
    },
  ],
};
