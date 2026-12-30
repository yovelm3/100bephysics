import { spec as base } from "../../animations/q/bagrut-2025-q1";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add } from "../math";
import { ask, asked, compact, exact, measure, tex, moving } from "./_kit";

/**
 * 2025 q1 in 3D (batch 3): a javelin at the Maccabiah, followed by the computer from the top of its path (t = 0) until it
 * sticks in the ground at x = L, at 42°. Two verified stories (`base.formula()`): "a" the first throw (74 km/h at the
 * top, H from the landing angle), "b" the second (the top 1 m lower, landing at the same L). x = 0 is the point on the
 * ground under the top, as in the question.
 * The model's point is the javelin's tip, so the tip lands exactly at x = L; the javelin lies along its velocity.
 * Rule 2 (documented enlargement): a javelin is about 2.7 m long and 3 cm thick, a thin line on a phone in a 45 m
 * picture, so it is drawn 4 m long and 30 cm thick, in a strong paint (racing yellow, the second throw racing green),
 * never an arrow's color: light steel vanished against the bright sky.
 * Arrows: the speed at the ground is asked (ב) and the second throw's speed at the top (ד), so the velocity has the exact
 * direction and a fixed length; the first throw's horizontal speed at the top (74 km/h) is data, in proportion.
 * ה asks to compare the landing angles without a calculation, so ד shows only the second throw (never both landings
 * side by side) and ה is a still picture of both tops, with L marked. Text never moves: the arrows carry no labels (the
 * legend names them), the pins, measures and badges stand still.
 */
const k = 1;
export const LEN = 4, THICK = 0.3;
const g = 10, vx1 = 74 / 3.6, vy1 = vx1 * Math.tan((42 * Math.PI) / 180), H = (vy1 * vy1) / (2 * g), L = (vx1 * vy1) / g;
/** The javelin's center: half its length behind the tip, along the velocity. */
export const javelinCenter = (x: number, y: number, vx: number, vy: number): V3 => {
  const l = Math.hypot(vx, vy);
  return [x - (LEN / 2) * (vx / l), y - (LEN / 2) * (vy / l), 0];
};

const given: Row3[] = [
  { heb: "המדידה מתחילה ב-", tex: "t = 0", then: "כשהכידון בשיא הגובה, H מעל הנקודה x = 0." },
  { heb: "המהירות האופקית בשיא הגובה:", tex: "74\\,\\text{km/h}" },
  { heb: "הכידון ננעץ בקרקע ב-", tex: "x = L", then: "בזווית של 42°." },
  { heb: "בלי חיכוך עם האוויר. הכידון כגוף נקודתי." },
];
const given2: Row3[] = [
  ...given,
  { heb: "בהטלה השנייה שיא הגובה נמוך ב-1 m, והכידון נוחת באותו מרחק L." },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכידון (האורך לא מראה את הגודל)" } as Legend3,
  vx: { tone: "vel", tex: "\\vec v_x", heb: "המהירות בשיא הגובה בהטלה הראשונה" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG.v]): Panel3 => ({ given: gv, asked: q, legend });
/** Which throws each part shows. */
const SHOWS: ("a" | "b")[][] = [["a"], ["a"], ["a"], ["b"], ["a", "b"]];

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "stadium" },
  base,
  k,
  scale: { vel: 0.25 },
  views: {
    flat: { target: [19, 9, 0], dir: [0, 0, 1], span: [48, 22] },
    persp: { target: [19, 9, 0], dir: [0.1, 0.05, 1], span: [48, 22] },
  },
  allowNumbers: ["0"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [20, -10], size: [120, 70], rough: true },
    { kind: "pin", id: "pin0", at: [0, 0, 2.5], h: 2.2, tone: "data", label: tex("x = 0", "data") },
    { kind: "pin", id: "pinL", at: [L, 0, 2.5], h: 2.2, tone: "data", label: tex("x = L", "data") },
  ],
  frame: (m, t, part) => {
    const items: Item[] = [];
    for (const key of SHOWS[part]) {
      const s = m.state(t)[`${key}.b`], c = javelinCenter(s.x, s.y, s.vx, s.vy);
      const tone = key === "a" ? "paint" : "paint2";
      items.push(...compact([
        { kind: "box", id: `jav${key}`, at: c, size: [LEN, THICK, THICK], rotZ: Math.atan2(s.vy, s.vx), tone },
        // the first throw's top speed is data (in proportion, only at the top, ה); otherwise a fixed length
        part === 4 && key === "a"
          ? exact(scene, "vx", add([s.x, s.y, 0], [0, 1.2, 0]), [s.vx, 0, 0], "vel", "vel")
          : (part === 0 ? asked(`v${key}`, add([s.x, s.y, 0], [0, 1.2, 0]), [s.vx, s.vy, 0], 7, undefined, "vel") : moving(scene, m, part, [`${key}.b`], `v${key}`, add([s.x, s.y, 0], [0, 1.2, 0]), [s.vx, s.vy, 0], 7, { floor: 0 })),
      ]));
    }
    const landed = t >= m.events["a.land"] - 1e-9;
    if (part === 0) items.push(ask("askXY", [30, 16, 0], "x(t),\\ y(t)\\;?", [0, 0]));
    if (part === 1) {
      if (landed) items.push({ kind: "label", id: "ang", at: [L, 0, 0], label: tex("42^\\circ", "data"), offsetPx: [-40, -12] });
      items.push(ask("askV", [L, 7, 0], "v = ?", [0, 0]));
    }
    if (part === 2) items.push(...measure("H", [-2, 0.05, 0], [-2, H, 0], "H = ?", [-30, 0]));
    if (part === 3) {
      items.push({ kind: "dim", id: "drop", from: [-2.5, H - 1, 0], to: [-2.5, H, 0], text: "1\\,\\text{m}", tone: "data" });
      items.push(ask("askVx2", [10, H + 3, 0], "v_{x2} = ?", [0, 0]));
    }
    if (part === 4) items.push(ask("askTh", [L, 7, 0], "\\theta_2\\;?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "פרקו את התנועה לשני צירים שלא מפריעים זה לזה. איזה כוח פועל על הכידון, ובאיזה כיוון? מה זה עושה לכל ציר?",
      panel: panel(given, [{ heb: "מאפייני התנועה בכל ציר, מהשיא עד הקרקע" }]),
    },
    {
      caption: "הרכיב האופקי של המהירות לא משתנה עד הקרקע. ברגע הפגיעה המהירות היא היתר של משולש: האופקי ידוע, והזווית ידועה.",
      panel: panel(given, [{ heb: "גודל המהירות ברגע הפגיעה בקרקע:", tex: "v = ?" }]),
    },
    {
      caption: "מהשיא הכידון יוצא בלי מהירות אנכית, כמו בנפילה חופשית. כמה מהירות אנכית צבר עד הקרקע? זה כל מה שצריך בשביל הגובה.",
      panel: panel(given, [{ heb: "הגובה המרבי של המסלול:", tex: "H = ?" }]),
    },
    {
      caption: "הגובה קובע את זמן הנפילה, והזמן והמרחק L קובעים את המהירות האופקית. מה השתנה בהטלה השנייה, ומה נשאר?",
      panel: panel(given2, [{ heb: "המהירות האופקית בשיא בהטלה השנייה:", tex: "v_{x2} = ?" }]),
    },
    {
      still: 0,
      caption: "הזווית תלויה ביחס בין הרכיב האנכי לאופקי ברגע הפגיעה. נפילה מגובה נמוך יותר, ובאותו מרחק: מה קורה לכל רכיב?",
      panel: panel(given2, [{ heb: "זווית הפגיעה בהטלה השנייה: קטנה, גדולה או שווה לראשונה?" }], [LEG.vx, LEG.v]),
    },
  ],
};
