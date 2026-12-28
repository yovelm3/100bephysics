import { spec as base } from "../../animations/q/bagrut-1981-q1";
import type { Model } from "../../animations/engine";
import type { Graph3, Item, Panel3, Row3, Scene3D } from "../types";
import { ask, asked, compact, measure, moving } from "./_kit";

/**
 * 1981 q1 in 3D: a rocket is launched straight up from the surface of a planet. Its engines work for 10 s (18 m/s²);
 * then only the planet's gravity acts (2 m/s²): it rises to its highest point at 100 s, 9000 m up, and falls back to the
 * surface. Every height is the verified model's (`base.formula()`, the areas under the question's graph).
 * The world: a bare rocky plain under a dark sky (another planet, not the Earth).
 * Rule 2 (owner): a real rocket would be a dot next to 9 km, so it is drawn 800 m tall in the parts that show the whole
 * flight and 110 m tall in ג and ד (they show only the first 10 s, up to 900 m). The point of the rocket that moves is
 * the bottom of its nozzle: it is the model's height, so the asked heights are measured from the ground to it.
 * Arrows: the acceleration (ג) and the velocity (ז, at the impact) are asked: exact direction, fixed length.
 */
const k = 1 / 600;
const SETTING: Item[] = [{ kind: "ground", id: "ground", y: 0, center: [0, 0], size: [14000 * k, 8000 * k], rough: true }];
/** The rocket's drawn height in each part (meters): small in ג and ד, which show only the climb with the engines on. */
export const ROCKET = (part: number) => (part === 2 || part === 3 ? 110 : 800);

/** The question's graph (data): the rocket's velocity, with the numbers printed on it. */
export const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 205, ticks: [10, 100] },
  y: { label: "v\\,(\\text{m/s})", min: -200, max: 200, ticks: [180] },
  lines: [{ pts: [[0, 0], [10, 180], [190, -180]], tone: "body" }],
  title: "הגרף בשאלה:",
};
const given: Row3[] = [
  { heb: "הטיל שוגר אנכית מפני כוכב לכת." },
  { heb: "המנועים פועלים עד שהדלק נגמר, ואחר כך פועל רק כוח הכובד." },
  { heb: "המהירות לפי הזמן: בגרף." },
];
const panel = (a: Row3[]): Panel3 => ({ given, asked: a, graph: GRAPH });
const after = (m: Model, t: number, e: string) => t >= m.events[e] - 1e-9;

export const scene: Scene3D = {
  id: base.id,
  world: "planet",
  base,
  k,
  scale: {},
  axis: { dir: [0, 1, 0] },
  views: {
    flat: { target: [0, 4500 * k, 0], dir: [0, 0, 1], span: [4000 * k, 10000 * k] },
    persp: { target: [0, 4500 * k, 0], dir: [0.12, 0.06, 1], span: [4000 * k, 10000 * k] },
  },
  allowNumbers: ["10", "100", "180"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const b = m.state(t).b, L = ROCKET(part), y = b.x;
    const burning = t < m.events.burnout - 1e-9;
    const side = L * 0.5;
    const items = compact([
      { kind: "vehicle", id: "rocket", at: [0, y * k, 0], len: L * k, look: "rocket", tone: "b2", flame: burning && t > 0 },
      // the velocity: asked at the impact (ז); exact direction, fixed length; none at the top
      Math.abs(b.vx) > 1e-6 && moving(scene, m, part, ["b"], "v", [side * k, (y + L * 0.5) * k, 0], [0, b.vx, 0], L * 0.8 * k, { label: "\\vec v", tone: part === 6 ? "ask" : "vel" }),
      part === 2 && burning && asked("a", [-side * k, (y + L * 0.3) * k, 0], [0, 1, 0], L * 0.8 * k, "\\vec a", "ask"),
    ]);
    if (part === 0 && after(m, t, "burnout")) items.push(ask("askT", [0, m.values["x@burnout"] * k, 0], "t = ?", [-60, 0]));
    if (part === 1 && after(m, t, "turn0")) items.push(ask("askT", [0, m.values["x@turn0"] * k, 0], "t = ?", [-60, 0]));
    if (part === 2) items.push(ask("askA", [0, (y + L) * k, 0], "a = ?", [-56, -10]));
    if (part === 3 && after(m, t, "burnout")) items.push(...measure("h", [-side * 1.6 * k, 0, 0], [-side * 1.6 * k, y * k, 0], "h = ?", [-34, 0]));
    if (part === 4 && after(m, t, "turn0")) items.push(...measure("H", [-side * 1.6 * k, 0, 0], [-side * 1.6 * k, y * k, 0], "H = ?", [-36, 0]));
    if (part === 5 && after(m, t, "hit")) items.push(ask("askT", [0, 0, 0], "t = ?", [-60, -20]));
    if (part === 6 && after(m, t, "hit")) items.push(ask("askV", [0, 0, 0], "v = ?", [-60, -20]));
    return items;
  },
  parts: [
    {
      caption: "הטיל ממריא, והלהבה אומרת שהמנועים עובדים. ברגע מסוים הלהבה נעלמת: הדלק נגמר. בגרף זה הרגע שבו הקו מפסיק לעלות. מתי זה קורה?",
      panel: panel([{ heb: "כעבור כמה שניות נגמר הדלק:", tex: "t = ?" }]),
    },
    {
      caption: "בלי מנועים הטיל ממשיך לעלות, אבל לאט יותר ויותר, עד שהוא נעצר לרגע. הרגע הזה הוא הגובה המרבי. איפה הוא מופיע בגרף?",
      panel: panel([{ heb: "כעבור כמה שניות הטיל בגובה המרבי:", tex: "t = ?" }]),
    },
    {
      caption: "כל עוד המנועים דוחפים, המהירות גדלה באותו קצב כל הזמן. כמה מטר לשנייה היא מוסיפה בכל שנייה?",
      panel: panel([{ heb: "התאוצה בזמן שהמנועים פעלו:", tex: "a = ?" }]),
    },
    {
      caption: "עד שהדלק נגמר הטיל כבר טיפס לגובה מסוים. את הגובה הזה מוצאים מהשטח שמתחת לקו בגרף, עד הרגע שבו הדלק נגמר.",
      panel: panel([{ heb: "באיזה גובה נגמר הדלק:", tex: "h = ?" }]),
    },
    {
      caption: "הטיל עולה עם המנועים ואחר כך בלעדיהם, עד שהמהירות מתאפסת. כל הטיפוס הזה הוא השטח שמתחת לקו, מההתחלה ועד שהקו חוצה את ציר הזמן.",
      panel: panel([{ heb: "הגובה המרבי:", tex: "H = ?" }]),
    },
    {
      caption: "מהשיגור, דרך הגובה המרבי, ועד שהטיל נוחת בחזרה על פני הכוכב. בדרך למטה רק הכובד פועל. כמה זמן נמשך כל המסע?",
      panel: panel([{ heb: "כמה זמן נמשכה כל התנועה:", tex: "t = ?" }]),
    },
    {
      caption: "מהגובה המרבי הטיל נופל, והמהירות שלו כלפי מטה רק גדלה עד שהוא פוגע בקרקע. באיזו מהירות הוא פוגע?",
      panel: panel([{ heb: "המהירות שבה הטיל פוגע בפני הכוכב:", tex: "v = ?" }]),
    },
  ],
};
