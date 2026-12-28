import { spec as base } from "../../animations/q/bagrut-2020-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, measure } from "./_kit";

/**
 * 2020 q1 in 3D (batch 8): an imaginary lander comes down vertically on the Moon. The verified story (`base.formula()`):
 * from H = 105.01 m at 20 m/s down, its engines slow it at 2 m/s² for 10 s until it stops for a moment 5.01 m above the
 * surface; then the engines are off and it falls freely (g_M = 1.67 m/s²) and lands at t = 12.45 s, as the question's
 * velocity graph says. The flame burns only while the engines work.
 * Rule 2 (documented enlargement): the lander is drawn 9 m tall (a real one is about 2 m), so it reads on a phone next to
 * a 105 m fall. The model's point is the bottom of its engine nozzle, so it stands on the surface exactly at the landing.
 * Arrows: the velocity is the question's graph (data): in proportion, growing and shrinking with the motion. ג asks the
 * engines' force: a fixed length; the Moon's pull on the lander is data (m and g_M are given): in proportion. ב asks the
 * force diagram, so ב shows no force. Text never moves: the arrows carry no label (the legend names them), the badges
 * and the measures stand still.
 */
const k = 0.1, LANDER = 9, m = 164, gM = 1.67;
/** The bottom of the nozzle: the model's height. */
export const landerAt = (y: number): V3 => [0, y * k, 0];

const GRAPH: Graph3 = {
  title: "הגרף שבשאלה: המהירות של הגשושית",
  x: { label: "t\\,(\\text{s})", max: 13.2, ticks: [10, 12.45] },
  y: { label: "v\\,(\\text{m/s})", min: -21, max: 3, ticks: [-20, 0] },
  lines: [{ pts: [[0, -20], [10, 0]], tone: "body" }, { pts: [[10, 0], [12.45, -4.09]], tone: "body" }],
};
const AX = { x: { label: "t", max: 12.45 }, y: { label: "y", min: 0, max: 110 } };
const G = (title: string, pts: [number, number][]): Graph3 => ({ ...AX, lines: [{ pts: [[10, 0], [10, 110]], tone: "soft" }, { pts, tone: "body" }], title });
const GRAPHS: Graph3[] = [
  G("גרף 1", [[0, 105], [3, 101], [6, 90], [8, 74], [9.5, 52], [10.5, 26], [11.5, 8], [12.45, 0]]),
  G("גרף 2", [[0, 105], [2, 69], [4, 41], [6, 21], [8, 9], [10, 5], [11, 4.2], [12, 1.7], [12.45, 0]]),
  G("גרף 3", [[0, 105], [3, 103], [6, 96], [8, 86], [10, 66], [11.5, 32], [12.45, 0]]),
  G("גרף 4", [[0, 105], [4, 72], [8, 37], [10, 19], [12.45, 0]]),
];
const given: Row3[] = [
  { heb: "גשושית דמיונית נוחתת אנכית על הירח. המהירות שלה לפי הזמן: בגרף." },
  { heb: "ברגע", tex: "t = 0", then: "היא בגובה" },
  { tex: "H", then: "מעל פני הירח, וב-" },
  { tex: "t = 12.45\\,\\text{s}", then: "היא נוחתת. בשלב האחרון: נפילה חופשית." },
  { tex: "m = 164\\,\\text{kg},\\ g_M = 1.67\\,\\text{m/s}^2" },
];
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגשושית (לפי הגרף)" } as Legend3,
  F: { tone: "force", tex: "\\vec F", heb: "הכוח שהמנועים מפעילים (האורך לא מראה את הגודל)" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g_M", heb: "כוח המשיכה של הירח על הגשושית" } as Legend3,
};
const panel = (q: Row3[], legend: Legend3[], extra: Partial<Panel3> = {}): Panel3 => ({ given, asked: q, legend, graph: GRAPH, ...extra });

/** The whole descent, from the front, with room above the lander at H (the fit leaves no margin over a tall drop). */
const VIEW: Scene3D["views"] = {
  flat: { target: [0, 6.2, 0], dir: [0, 0, 1], span: [10, 14.4] },
  persp: { target: [0, 6.2, 0], dir: [0.12, 0.03, 1], span: [10, 14.4] },
};

export const scene: Scene3D = {
  id: base.id,
  world: "planet",
  fx: {},
  base,
  k,
  // 20 m/s → 1.6 units (16 m); 274 N → 1.1 units: in proportion
  scale: { vel: 0.08, force: 0.004 },
  axis: { dir: [0, 1, 0] },
  growing: ["v"],
  views: VIEW,
  allowNumbers: ["10", "12.45", "20", "-20", "0", "164", "1.67"],
  setting: () => [{ kind: "ground", id: "ground", y: 0, center: [0, 0], size: [60, 40], rough: true }],
  frame: (mm, t, part) => {
    const s = mm.state(t).L, stop = mm.events.stop, burning = t < stop - 1e-9, at = landerAt(s.y);
    const mid: V3 = [0, at[1] + LANDER * k * 0.5, 0];
    const items: Item[] = compact([
      { kind: "vehicle", id: "lander", at, len: LANDER * k, look: "rocket", tone: "b2", flame: burning },
      part !== 2 && Math.abs(s.vy) > 1e-6 && exact(scene, "v", [1.3, mid[1], 0], [0, s.vy, 0], "vel", "vel"),
      part === 2 && burning && asked("F", [-0.25, at[1] + LANDER * k, 0], [0, 1, 0], 1.8, undefined, "force"),
      part === 2 && burning && exact(scene, "w", [0.25, mid[1], 0], [0, -m * gM, 0], "force", "weight"),
    ]);
    // (above the start of the drop, so a wide question never covers the lander on a phone)
    const BADGE: V3 = [-2.6, 12.7, 0], hStop = mm.state(stop).L.y;
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "מהי נפילה חופשית?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות עד 10 שניות?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 2) items.push(ask("ask", BADGE, "F = ?", [0, 0]));
    if (part === 3 && t >= stop - 1e-9) items.push(...measure("h", [-1.3, 0.01, 0], [-1.3, hStop * k, 0], "h = ?", [-26, 0]));
    if (part === 3 && t < stop - 1e-9) items.push(ask("ask", BADGE, "h = ?", [0, 0]));
    if (part === 4) items.push(...measure("H", [-1.3, 0.01, 0], [-1.3, mm.state(0).L.y * k, 0], "H = ?", [-26, 0]));
    if (part === 5) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "איזה גרף גובה-זמן נכון?", tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      follow: false, views: VIEW,
      caption: "בשתי השניות האחרונות המנועים כבויים. מה עוד פועל על הגשושית? חשבו אם יש לה כוח אחר חוץ מהמשיכה של הירח.",
      panel: panel([{ heb: "הגדירו את המושג \"נפילה חופשית\"." }], [LEG.v]),
    },
    {
      follow: false, views: VIEW,
      caption: "בעשר השניות הראשונות הגשושית יורדת אבל מאטה. לאן התאוצה? מי מושך אותה, ומי דוחף אותה?",
      panel: panel([{ heb: "תרשים הכוחות על הגשושית מ-", tex: "t = 0", then: "עד" }, { tex: "t = 10\\,\\text{s}", then: ", עם השם של כל כוח." }], [LEG.v]),
    },
    {
      follow: false, views: VIEW,
      caption: "השיפוע של גרף מהירות-זמן הוא התאוצה. כתבו את החוק השני של ניוטון עם שני הכוחות, ושימו לב לכיוון החיובי.",
      panel: panel([{ heb: "גודל הכוח שהמנועים מפעילים:", tex: "F = ?" }], [LEG.F, LEG.w]),
    },
    {
      follow: false, views: VIEW,
      caption: "מהרגע שהמהירות מתאפסת ועד הנחיתה, הגשושית נופלת חופשית. כמה זמן נמשכת הנפילה לפי הגרף?",
      panel: panel([{ heb: "הגובה מעל פני הירח שבו התאפסה המהירות:", tex: "h = ?" }], [LEG.v]),
    },
    {
      follow: false, views: VIEW,
      caption: "הדרך בעשר השניות הראשונות היא השטח מתחת לגרף. אחר כך הוסיפו את הגובה שמצאתם בסעיף הקודם.",
      panel: panel([{ heb: "הגובה מעל פני הירח ברגע", tex: "t = 0", then: ":" }, { tex: "H = ?" }], [LEG.v]),
    },
    {
      follow: false, views: VIEW,
      continuous: true,
      caption: "השיפוע של גרף גובה-זמן הוא המהירות. היכן הגשושית מהירה, והיכן המהירות שלה אפס? חפשו את זה בצורת הגרף.",
      panel: panel([{ heb: "איזה מהגרפים 1 עד 4 מתאר נכון את הגובה של הגשושית כפונקציה של הזמן?" }], [LEG.v], { graphs: GRAPHS }),
    },
  ],
};
