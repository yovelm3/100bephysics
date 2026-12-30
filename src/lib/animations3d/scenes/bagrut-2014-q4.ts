import { spec as base } from "../../animations/q/bagrut-2014-q4";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, heb, tex, moving } from "./_kit";

/**
 * 2014 q4 in 3D (batch 6): a snowy sledging track of straight stretches and arcs of radius 5 m, with no friction. The
 * sled with Gil in it starts from rest at A (12 m), passes the bottom B of an arc (7 m), the top C of an arc (at 9.5 m
 * in the verified model, the height where Gil is weightless), the bottom D of an arc (1 m), and climbs the straight
 * stretch DF at 53° through E (8 m) toward F (14 m). The track itself is the model's path: sampled from
 * `base.formula()` along the whole run, then on to F at 53°. The sled's bottom touches the model's point, its floor
 * along the tangent.
 * Rule 2 (documented enlargement): the sled is drawn 2 m long and 45 cm high, a little bigger than life, so it shows
 * on a phone; the bottom middle of the sled is the model's point. The track is an icy chute on posts above the snow.
 * Arrows: the speed is asked (א, and it is the heart of ג and ד), so the velocity has a fixed length in every part. No
 * force arrows: ג (weightless) and ד (the scale's reading) ask about the normal force, and ה asks the friction. ה is
 * outside the model (friction on DF): a still picture at E, where the sled stops for a moment, with the stretch DE
 * marked. Text never moves: the arrow carries no label (the legend names it), the point names stand still, and every
 * badge stands still at its point.
 */
const k = 1, SLED: V3 = [2, 0.45, 1.2], W = 2.4, T53 = (53 * Math.PI) / 180;
const M0 = base.formula(), EV = M0.events;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
const pt = (t: number): [number, number] => { const b = M0.state(t).b; return [b.x, b.y]; };
const [xD1, yD1] = pt(EV.end);
const F_AT: [number, number] = [xD1 + (14 - yD1) / Math.tan(T53), 14];
const PATH: V3[] = [...Array.from({ length: 401 }, (_, i) => P(...pt((EV.end * i) / 400))), P(...F_AT)];
const POINT = { A: pt(0), B: pt(EV.B), C: pt(EV.C), D: pt(EV.D), E: pt(EV.E), F: F_AT };

/** The sled's middle and its turn: half the sled's height off the track, along the normal, its floor along the motion. */
export function sledAt(x: number, y: number, vx: number, vy: number): { at: V3; rot: number } {
  let dx = vx, dy = vy;
  if (Math.hypot(dx, dy) < 1e-9) { const b = M0.state(0.01).b; dx = b.vx; dy = b.vy; }
  const r = Math.hypot(dx, dy), nx = -dy / r, ny = dx / r;
  return { at: P(x + (nx * SLED[1]) / 2, y + (ny * SLED[1]) / 2), rot: Math.atan2(dy, dx) };
}

const given: Row3[] = [
  { heb: "המסלול מכוסה שלג, ולכן מזניחים את החיכוך. הקשתות ברדיוס", tex: "5\\,\\text{m}" },
  { heb: "הגבהים בציור: A ב-12, B ב-7, D ב-1, E ב-8 ו-F ב-14, במטרים." },
  { heb: "מסת המזחלת", tex: "35\\,\\text{kg}", then: ", מסת גיל 65 ק\"ג. המזחלת משוחררת ממנוחה ב-A." },
];
const givenS: Row3[] = [...given, { heb: "גיל יושב על מאזני קפיץ שמקבילים למסלול, ורגליו באוויר." }];
const givenE: Row3[] = [...given, { heb: "הקטע DF ישר, בשיפוע", tex: "53^\\circ", then: ". השלג נמס בו, ויש חיכוך." }, { heb: "המזחלת נעצרת לרגע בנקודה E." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של המזחלת (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "snow" },
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  // the heights printed on the question's figure (A, B, D, E, F, in meters) and the slope of DF
  allowNumbers: ["12", "7", "1", "8", "14", "53"],
  views: {
    flat: { target: P(18, 7), dir: [0, 0, 1], span: [40, 16] },
    persp: { target: P(18, 7), dir: [0.12, 0.08, 1], span: [40, 16] },
  },
  setting: () => [
    { kind: "ground", id: "snow", y: 0, center: [18, -4], size: [70, 40], rough: false },
    { kind: "track", id: "chute", pts: PATH, width: W, smooth: true, floorY: 0, look: "ice" },
    ...Object.entries(POINT).map(([n, [x, y]]): Item => ({ kind: "label", id: `L${n}`, at: P(x, y), label: tex(n, "data"), offsetPx: n === "B" || n === "D" ? [0, 26] : [-16, -22] })),
  ],
  frame: (m, t, part) => {
    const still = part === 4, b = m.state(still ? EV.E : t).b, { at, rot } = sledAt(b.x, b.y, b.vx, b.vy);
    const sp = Math.hypot(b.vx, b.vy), reached = (e: number) => t >= e - 1e-9;
    const items: Item[] = compact([
      { kind: "box", id: "sled", at, size: SLED, rotZ: rot, tone: "body", look: "wood", label: { heb: "גיל", tone: "text", onBody: true } },
      !still && sp > 1e-6 && moving(scene, m, part, ["b"], "v", [at[0], at[1] + 1.1, at[2] + 0.4], [b.vx, b.vy, 0], 1.8),
      still && { kind: "line", id: "DE", pts: PATH.filter((p) => p[0] >= POINT.D[0] - 1e-9 && p[0] <= POINT.E[0] + 1e-9).map((p) => [p[0], p[1] + 0.05, W / 2 + 0.1] as V3), tone: "ask", width: 4 },
    ]);
    const Q: [string, boolean, [number, number], boolean, [number, number]][] = [
      ["V_B = ?", false, POINT.B, reached(EV.B), [0, 50]],
      ["האם התשובה תלויה במסה של הנער?", true, [POINT.A[0] + 8, 13.5], true, [0, 0]],
      ["h_C = ?", false, POINT.C, reached(EV.C), [0, -48]],
      ["N = ?", false, POINT.E, reached(EV.E), [-60, 0]],
      ["f = ?", false, [(POINT.D[0] + POINT.E[0]) / 2, (POINT.D[1] + POINT.E[1]) / 2], true, [-56, 0]],
    ];
    const [q, hebrew, [qx, qy], show, off] = Q[part];
    if (show) items.push(hebrew ? { kind: "label", id: "ask", at: P(qx, qy), label: heb(q, "ask"), offsetPx: off } : ask("ask", P(qx, qy), q, off));
    return items;
  },
  parts: [
    {
      caption: "אין חיכוך, אז האנרגיה המכנית נשמרת. כמה גובה המזחלת מאבדת מ-A עד B? כל הגובה הזה הופך לאנרגיה קינטית.",
      panel: panel(given, [{ heb: "גודל המהירות של המזחלת בנקודה B:", tex: "V_B = ?" }]),
    },
    {
      caption: "במשוואת האנרגיה המסה מופיעה בכל איבר. מה קורה לה כשמחלקים את המשוואה במסה?",
      panel: panel(given, [{ heb: "האם המהירות ב-B הייתה משתנה, אם נער במסה אחרת היה יושב במזחלת? נמקו." }]),
    },
    {
      caption: "בראש הקשת המזחלת נעה במעגל, והכוח השקול מכוון למטה, אל המרכז. גיל חסר משקל כשהמאזניים לא דוחפים אותו בכלל.",
      panel: panel(givenS, [{ heb: "באיזה גובה מעל הקרקע צריכה להיות C, כדי שגיל יהיה חסר משקל בה?", tex: "h_C = ?" }]),
    },
    {
      caption: "המאזניים מראים את הכוח שהם דוחפים בו את גיל. ב-E המסלול ישר ומשופע, אז אין תנועה במעגל. אילו כוחות פועלים בניצב למסלול?",
      panel: panel(givenS, [{ heb: "מה מראים המאזניים, בניוטון, כשהמזחלת עוברת בנקודה E?", tex: "N = ?" }]),
    },
    {
      stress: "חיכוך",
      still: EV.E,
      caption: "בלי חיכוך המזחלת הייתה ממשיכה למעלה. כאן היא נעצרת ב-E, כי החיכוך בקטע DE לקח לה אנרגיה. כמה אנרגיה, ובאיזה מרחק?",
      panel: panel(givenE, [{ heb: "גודל כוח החיכוך שפעל על המזחלת בקטע DE:", tex: "f = ?" }], []),
    },
  ],
};
