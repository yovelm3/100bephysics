import { spec as base } from "../../animations/q/bagrut-2015-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, exact, heb, SKETCH_NOTE, tex } from "./_kit";

/**
 * 2015 q2 in 3D (batch 5): the class experiment on a wide lab slope at angle α: five lanes side by side, one for each
 * row of the table (a different friction coefficient each time), and in each lane a block that slides from rest down
 * the slope. Every place is the verified model's (`base.formula()`, scenarios m0 to m4: the table's μ, the angle from
 * the table's best-fit line, 1.2 s from rest): the block's bottom middle is the model's point along the slope.
 * Rule 2 (documented enlargement): the blocks are drawn 22 cm across (the question gives no size), so the painted lane
 * numbers read on a phone; the slope is a 4.3 m model in the lab.
 * Arrows: א asks to draw the forces, so no force arrow is drawn anywhere. The accelerations are data (the table), so
 * each block's velocity grows in exact proportion (`growing`). Text never moves: the arrows carry no labels (the legend
 * names them), the lane numbers are painted on the blocks, and every badge stands still.
 */
const k = 1, L = 4, S = 0.22, LANE = 0.38, MU = ["0.10", "0.15", "0.20", "0.25", "0.30"], A_ = ["2.5", "2.0", "1.6", "1.1", "0.6"];
/** The slope's angle: the 2D spec's own, from the table's best-fit line (a = g·sin α − μ·g·cos α, slope −g·cos α). */
const MU_N = [0.1, 0.15, 0.2, 0.25, 0.3], A_N = [2.5, 2.0, 1.6, 1.1, 0.6];
const mMean = MU_N.reduce((p, q) => p + q) / 5, aMean = A_N.reduce((p, q) => p + q) / 5;
const SLOPE = MU_N.reduce((acc, u, i) => acc + (u - mMean) * (A_N[i] - aMean), 0) / MU_N.reduce((acc, u) => acc + (u - mMean) ** 2, 0);
export const AL = Math.acos(-SLOPE / 10);
const ca = Math.cos(AL), sa = Math.sin(AL);
const laneZ = (i: number) => (i - 2) * LANE;
/** A block's middle: x metres up the slope from its foot, half a block out from the surface, in its lane. */
export const blockAt = (x: number, i: number): V3 => [x * ca - (S / 2) * sa, x * sa + (S / 2) * ca, laneZ(i)];

const TABLE: Row3 = { table: { rows: [{ head: "\\mu", cells: MU }, { head: "a\\,(\\text{m/s}^2)", cells: A_ }] } };
const AX = { x: { label: "\\mu", max: 0.4, ticks: [0.1, 0.2, 0.3] }, y: { label: "a\\,(\\text{m/s}^2)", min: 0, max: 4, ticks: [1, 2, 3] } };
const DOTS: Graph3 = { ...AX, lines: [{ pts: MU.map((u, i) => [Number(u), Number(A_[i])] as [number, number]), tone: "data", dots: true, name: "המדידות" }], title: "המדידות מהטבלה:" };
const EMPTY: Graph3 = { ...AX, lines: [], title: "מערכת צירים לשרטוט:" };

const given: Row3[] = [
  { heb: "גוף נע במורד מדרון בזווית", tex: "\\alpha", then: "ובכל ניסוי מקדם חיכוך אחר." },
  { heb: "מקדם החיכוך הסטטי שווה לקינטי. התנגדות האוויר זניחה." },
  TABLE,
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של כל גוף, לאורך המדרון" }];
const panel = (q: Row3[], more?: Partial<Panel3>): Panel3 => ({ given, asked: q, legend: LEG, ...more });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 3 m/s → 0.6 m: the velocities in proportion
  scale: { vel: 0.2 },
  growing: ["v0", "v1", "v2", "v3", "v4"],
  views: {
    flat: { target: [2, 0.8, 0], dir: [0, 0, 1], span: [4.8, 2.0] },
    persp: { target: [2, 0.8, 0], dir: [0.12, 0.1, 1], span: [4.8, 2.0] },
  },
  // the table in the question's figure, the lane numbers (one lane a row), and the sketch axes
  allowNumbers: [...MU, ...A_, "0.1", "0.2", "0.3", "1", "2", "3", "4", "5"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [2, 0], size: [8, 5], rough: false },
    { kind: "track", id: "slope", pts: [[0, 0, 0], [(L + 0.3) * ca, (L + 0.3) * sa, 0]], width: 5 * LANE + 0.1, smooth: false, floorY: 0 },
    { kind: "label", id: "alpha", at: [0.75, 0.05, 1.05], label: tex("\\alpha", "data"), offsetPx: [0, -4] },
  ],
  frame: (m, t, part) => {
    const items: Item[] = [];
    for (let i = 0; i < 5; i++) {
      const b = m.state(t)[`m${i}.b`], C = blockAt(b.x, i);
      items.push(...compact([
        { kind: "box", id: `b${i}`, at: C, size: [S, S, S], rotZ: AL, tone: i % 2 ? "b2" : "body", look: "crate", label: { tex: String(i + 1), tone: "text", onBody: true } },
        b.vx < -1e-6 && exact(scene, `v${i}`, [C[0], C[1] + S * 0.8, C[2]], [b.vx * ca, b.vx * sa, 0], "vel", "vel"),
      ]));
    }
    const BADGE: V3 = [3.6, 1.9, 0];
    const Q: [string, boolean][] = [["הכוחות על הגוף?", true], ["a(\\mu) = ?", false], ["a(\\mu)", false], ["מה אומרות נקודות החיתוך?", true], ["\\alpha = ?", false]];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "מי נוגע בגוף? רק המדרון, בשני אופנים: דוחף ממנו החוצה, ומתנגד להחלקה. ומה פועל עליו תמיד, בלי לגעת?",
      panel: panel([{ heb: "תרשים הכוחות על הגוף כשהוא נע במורד, עם שם כל כוח" }]),
    },
    {
      stress: "חיכוך",
      caption: "פרקו את הכובד לשני רכיבים: לאורך המדרון ומאונך לו. בכיוון המאונך אין תאוצה, ומשם יוצא הכוח הנורמלי. לאורך המדרון כתבו את החוק השני, עם החיכוך.",
      panel: panel([{ heb: "ביטוי לתאוצה כפונקציה של μ, בעזרת", tex: "g,\\ \\alpha" }, { tex: "a(\\mu) = ?" }]),
    },
    {
      note: SKETCH_NOTE,
      caption: "כל שורה בטבלה היא נקודה: μ על הציר האופקי ו-a על האנכי. ככל שהחיכוך גדל, הגופים מגיעים לאט יותר. האם הנקודות על קו ישר?",
      panel: panel([{ heb: "גרף של התאוצה כפונקציה של מקדם החיכוך" }], { drawOn: EMPTY }),
    },
    {
      caption: "המשיכו את הקו עד שני הצירים. איפה μ = 0, ואיפה התאוצה אפס? מה קורה לגוף בכל אחד מהמקרים האלה?",
      panel: panel([{ heb: "המשמעות הפיזיקלית של נקודות החיתוך עם שני הצירים" }], { graph: DOTS }),
    },
    {
      caption: "השוו את הביטוי מסעיף ב לקו ישר. החיתוך עם ציר התאוצה הוא g sin α, והשיפוע הוא מינוס g cos α. אחד מהם מספיק.",
      panel: panel([{ heb: "זווית השיפוע של המדרון:", tex: "\\alpha = ?" }], { graph: DOTS }),
    },
  ],
};
