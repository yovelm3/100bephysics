import { spec as base } from "../../animations/q/bagrut-2015-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, over, asked, compact, exact, tex } from "./_kit";

/**
 * 2015 q5 in 3D: the space station in a circular orbit 400 km above the equator (M = 5.98·10²⁴ kg, R = 6.37·10⁶ m).
 * Earth (NASA Blue Marble) and the orbit are to the same scale (6.37 : 6.77). The orbit lies in the equator's plane (xz);
 * the 2D model's plane (x, y) maps to (x, −z), so seen from above the north pole the station moves counterclockwise.
 * Earth is not turning in the picture: part ד says to neglect it. The station is drawn far larger than to scale.
 * The question's data is in the side panel; the picture keeps Earth, the orbit, the station and its two arrows.
 * Text never moves (owner, 2026-12-16): the arrows are named in the legend, and the badge stands still.
 * The station's acceleration is asked (א): exact direction (to the center), fixed length, in every part.
 */
const k = 1e-6, R = 6.37e6, r = 6.77e6;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];

const given: Row3[] = [
  { heb: "מסת כדור הארץ:", tex: "M = 5.98\\cdot10^{24}\\,\\text{kg}" },
  { heb: "רדיוס כדור הארץ:", tex: "R = 6.37\\cdot10^{6}\\,\\text{m}" },
  { heb: "גובה המסלול מעל פני כדור הארץ:", tex: "400\\,\\text{km}" },
  { heb: "מסלול מעגלי מעל קו המשווה, והכוח היחיד הוא הכבידה." },
];
const V: Legend3 = { tone: "vel", tex: "\\vec V", heb: "המהירות של התחנה" }, A: Legend3 = { tone: "acc", tex: "\\vec a", heb: "התאוצה, אל מרכז כדור הארץ (האורך לא מראה את הגודל)" };
const panel = (asked: Row3[], extra: Row3[] = [], legend: Legend3[] = [V, A]): Panel3 => ({ given: [...given, ...extra], asked, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  // the speed is the same all the way round: 1 m/s → 0.00022 units (7.7 km/s ≈ 1.7 units)
  scale: { vel: 0.00022 },
  // the whole orbit is the case: the fixed picture holds the Earth and the whole orbit, seen from above (the orbit lies in
  // a plane), in every part (owner, 2026-12-13); the 3D view is tilted a little, so the Earth still looks round
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.5 * r * k, 2.5 * r * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.4 * r * k, 2.4 * r * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [
    { kind: "planet", id: "earth", r: R * k, spin: 0 },
    { kind: "ring", id: "orbit", center: [0, 0, 0], r: r * k, normal: "y", tone: "line", dashed: true },
    // the equator, where the orbit lies
    { kind: "ring", id: "equator", center: [0, 0, 0], r: R * k * 1.004, normal: "y", tone: "soft" },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b;
    const c = P(b.x, b.y);
    const from = base.parts[part].from?.(m) ?? 0;
    const pts: V3[] = [];
    if (t > from + 1e-9) for (let i = 0; i <= 120; i++) { const s = m.state(from + ((t - from) * i) / 120).b; pts.push(P(s.x, s.y)); }
    const toCenter: V3 = [-c[0], 0, -c[2]];
    const items: Item[] = compact([
      { kind: "sphere", id: "station", at: c, r: 1.1, over: 6.37, tone: "body", look: "station", dir: [b.vx, 0, -b.vy] },
      pts.length > 1 && { kind: "line", id: "trail", pts, tone: "line", dashed: true },
      exact(scene, "V", c, [b.vx, 0, -b.vy], "vel", "vel"),
    ]);
    items.push(over(asked("a", c, toCenter, 2, undefined, part === 0 ? "ask" : "acc")));
    if (part === 0) items.push(ask("ask", P(0, r * 1.22), "a = ?", [0, 0]));
    // no orange rings (owner, 2026-12-14): the station is the only body, so what is asked is never in doubt; the
    // side panel says what is asked, and ד marks its point on the equator with "N = ?"
    if (part === 3) {
      // the point on the equator that the station passed over at t = 0 (Earth's turning neglected)
      items.push({ kind: "sphere", id: "spot", at: [R * k, 0, 0], r: 0.09, tone: "ask" });
      items.push({ kind: "label", id: "askN", at: [R * k, 0, 0], label: tex("N = ?", "ask"), offsetPx: [30, 24] });
    }
    return items;
  },
  parts: [
    {
      caption: "התחנה מקיפה את כדור הארץ במעגל, תמיד באותו גובה מעל קו המשווה. הכיוון שלה משתנה כל הזמן, כלומר היא לא נעה בקו ישר. מה התאוצה שלה?",
      panel: panel([{ heb: "התאוצה של התחנה במסלול:", tex: "a = ?" }], [], [V, { ...A, tone: "ask" }]),
    },
    {
      caption: "עקבו אחרי חץ המהירות לאורך הסיבוב: מה קורה לאורך שלו, ומה קורה לכיוון שלו? בדקו כל אחד מארבעת ההיגדים מול מה שאתם רואים.",
      panel: panel([{ heb: "איזה מההיגדים נכון?", tex: "(i),\\ (ii),\\ (iii),\\ (iv)" }]),
    },
    {
      caption: "בגובה של התחנה הכובד כמעט כמו על הקרקע, ובכל זאת האסטרונאוטים מרחפים בתוכה. מה באמת קורה להם ולתחנה כל הזמן?",
      panel: panel([{ heb: "איך מסבירים שהאסטרונאוטים נראים חסרי משקל?" }], [{ heb: "בגובה התחנה תאוצת הכובד היא בערך", tex: "90\\%", then: "מזו שעל הקרקע." }]),
    },
    {
      caption: "התחנה עוברת מעל נקודה מסומנת על קו המשווה. כאן כדור הארץ לא מסתובב, כך אומרת השאלה. כמה פעמים נוספות היא תעבור מעל הנקודה ביממה אחת?",
      panel: panel([{ heb: "כמה פעמים נוספות ביממה היא עוברת מעל הנקודה:", tex: "N = ?" }]),
    },
    {
      caption: "התחנה טסה במעגל, תמיד באותו גובה ובאותו קצב. האם האנרגיה המכנית שלה נשמרת? חשבו על הכוח שפועל עליה ועל הכיוון שבו היא נעה.",
      panel: panel([{ heb: "האם האנרגיה המכנית נשמרת? הסבירו." }]),
    },
  ],
};
