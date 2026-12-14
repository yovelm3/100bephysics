import { spec as base } from "../../animations/q/bagrut-1984-q1";
import type { Model } from "../../animations/engine";
import type { Graph3, Item, Panel3, Row3, Scene3D } from "../types";
import { ask, asked, compact, exact, measure } from "./_kit";

/**
 * 1984 q1 in 3D: a weather rocket is launched straight up. Its engines work for 10 s (20 m/s²), it coasts up to its
 * highest point at 30 s, 3000 m up, and from there a helper engine lowers it at a constant 0.05 m/s², back to the
 * ground at 376.4 s. Every height is the verified model's (`base.formula()`, the areas under the question's graph).
 * Rule 2 (owner): the rocket is drawn 260 m tall, so it shows next to 3 km; the point that moves is the bottom of its
 * nozzle, the model's height. The flame shows while an engine works: the main engines up to 10 s, the helper engine on
 * the way down.
 * ה: a 0.5 kg body hangs on a spring scale inside the rocket. It is drawn beside the rocket, magnified, moving with it:
 * the weight is data (mg = 5 N, in proportion), the scale's force is asked (fixed length, and the spring keeps one
 * length, so it never shows the reading).
 * Arrows: velocity and acceleration are not asked (they are the graph and its slopes), so both are in proportion.
 */
const k = 1 / 250;
export const ROCKET = 260;
const SETTING: Item[] = [{ kind: "ground", id: "ground", y: 0, center: [0, 0], size: [5000 * k, 3000 * k], rough: true }];

/** The question's graph (data), with the numbers printed on it (the first 45 s, as in the question). */
export const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 47, ticks: [10, 20, 30] },
  y: { label: "v\\,(\\text{m/s})", min: -30, max: 220, ticks: [100, 200] },
  lines: [{ pts: [[0, 0], [10, 200], [30, 0], [45, -0.75]], tone: "body" }],
  title: "הגרף בשאלה:",
};
const given: Row3[] = [{ heb: "הרקטה שוגרה אנכית כלפי מעלה, בלי התנגדות אוויר." }, { heb: "המהירות לפי הזמן: בגרף." }];
const panel = (a: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked: a, graph: GRAPH });
const helper: Row3 = { heb: "מהגובה המרבי: ירידה בתאוצה קבועה", tex: "0.05\\,\\text{m/s}^2" };
const after = (m: Model, t: number, e: string) => t >= m.events[e] - 1e-9;

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  // 200 m/s → 2.4 units; 20 m/s² → 1.6 units; 5 N → 0.9 units
  scale: { vel: 0.012, acc: 0.08, force: 0.18 },
  axis: { dir: [0, 1, 0] },
  views: {
    flat: { target: [0, 1600 * k, 0], dir: [0, 0, 1], span: [1500 * k, 3500 * k] },
    persp: { target: [0, 1600 * k, 0], dir: [0.12, 0.06, 1], span: [1500 * k, 3500 * k] },
  },
  allowNumbers: ["10", "20", "30", "100", "200"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const b = m.state(t).b, y = b.x;
    const flame = t > 0 && (t < m.events.burnout - 1e-9 || (t > m.events.top + 1e-9 && t < m.events.land - 1e-9));
    const items = compact([
      { kind: "vehicle", id: "rocket", at: [0, y * k, 0], len: ROCKET * k, look: "rocket", tone: "b2", flame },
      Math.abs(b.vx) > 1e-6 && exact(scene, "v", [150 * k, (y + 130) * k, 0], [0, b.vx, 0], "vel", "vel", "\\vec v"),
      Math.abs(b.a) > 1e-6 && t < m.events.land - 1e-9 && exact(scene, "a", [-150 * k, (y + 130) * k, 0], [0, b.a, 0], "acc", "acc", "\\vec a"),
    ]);
    if (part === 0 && after(m, t, "burnout")) items.push(ask("askT", [0, m.values["x@burnout"] * k, 0], "t = ?", [-70, 0]));
    if (part === 1 && after(m, t, "top")) items.push(ask("askT", [0, m.values["x@top"] * k, 0], "t = ?", [-70, 0]));
    if (part === 2 && after(m, t, "top")) items.push(...measure("H", [-320 * k, 0, 0], [-320 * k, y * k, 0], "H = ?", [-36, 0]));
    if (part === 3 && after(m, t, "land")) items.push(ask("askT", [0, 0, 0], "t = ?", [-70, -20]));
    if (part === 4) {
      // the spring scale inside the rocket, magnified beside it: a hook, a spring of one length, the 0.5 kg body
      const x0 = 520, top = y + 240, bot = y + 120;
      items.push(
        { kind: "box", id: "hook", at: [x0 * k, (top + 8) * k, 0], size: [70 * k, 16 * k, 40 * k], tone: "soft", look: "steel" },
        { kind: "spring", id: "scale", from: [x0 * k, top * k, 0], to: [x0 * k, (bot + 24) * k, 0], coils: 9, radius: 12 * k, wire: 2.4 * k, tone: "contact" },
        { kind: "box", id: "body", at: [x0 * k, bot * k, 0], size: [48 * k, 48 * k, 48 * k], tone: "body", look: "steel" },
        exact(scene, "W", [(x0 - 10) * k, (bot - 24) * k, 0], [0, -5, 0], "force", "weight", "m\\vec g"),
        asked("T", [(x0 + 10) * k, (bot + 24) * k, 0], [0, 1, 0], 0.9, "\\vec T", "ask"),
        ask("askT", [x0 * k, bot * k, 0], "T = ?", [70, 0]),
      );
    }
    return items;
  },
  parts: [
    {
      caption: "הרקטה ממריאה, והלהבה אומרת שהמנועים עובדים. כל עוד הם עובדים המהירות גדלה. ברגע שהלהבה נעלמת הדלק נגמר. איפה זה רואים בגרף?",
      panel: panel([{ heb: "כעבור כמה שניות נגמר הדלק? ולמה:", tex: "t = ?" }]),
    },
    {
      caption: "בלי דלק הרקטה ממשיכה לעלות ומאטה, עד שהיא נעצרת לרגע בגובה המרבי. מה המהירות ברגע הזה, ואיפה זה בגרף?",
      panel: panel([{ heb: "כעבור כמה שניות הרקטה בגובה המרבי? ולמה:", tex: "t = ?" }]),
    },
    {
      caption: "כל הטיפוס, עם המנועים ובלעדיהם, הוא השטח שמתחת לקו המהירות, עד הרגע שבו המהירות מתאפסת.",
      panel: panel([{ heb: "לאיזה גובה עלתה הרקטה:", tex: "H = ?" }]),
    },
    {
      caption: "מהגובה המרבי מנוע עזר קטן עובד, כך שהרקטה יורדת לאט מאוד, בתאוצה קבועה וקטנה. כמה זמן לוקחת הירידה, ומתי היא נוחתת מרגע השיגור?",
      panel: panel([{ heb: "כעבור כמה שניות מהשיגור הרקטה חוזרת לקרקע:", tex: "t = ?" }], [helper]),
    },
    {
      caption: "בתוך הרקטה גוף תלוי על מאזני קפיץ (מוגדל בצד הרקטה). המאזניים מראים את הכוח שהקפיץ מפעיל על הגוף. מה הם מראים בזמן ההאצה, אחרי שהדלק נגמר, ובירידה?",
      panel: panel([{ heb: "מה מראה הדינמומטר בכל אחד משלושת השלבים:", tex: "T = ?" }], [helper, { heb: "מסת הגוף שתלוי בדינמומטר:", tex: "0.5\\,\\text{kg}" }]),
    },
  ],
};
