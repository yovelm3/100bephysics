import { spec as base } from "../../animations/q/bagrut-2025-q6";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { over, ask, asked, compact, exact, tex } from "./_kit";

/**
 * 2025 q6 in 3D (batch 4): Explorer 1 around the Earth, seen from above (the plane of the orbit). Two verified stories
 * (`base.formula()`, joined on one clock as in 2D): "e" the ellipse, 2,515 km above the surface at the far point A and
 * 354 km at the near point B (א, ב); "c" another satellite on a circle with a period of 100 minutes, and the circle
 * 1,000 km higher, dashed (ג–ה). Earth (NASA Blue Marble) and the orbits are to the same scale; the 2D plane (x, y)
 * maps to (x, −z), A on the left and B on the right as in 2D. Documented enlargement (rule 2): the satellites are drawn
 * far larger than to scale.
 * Arrows: א compares the speeds at A and B, so the ellipse's velocity has the exact direction and a fixed length; ב is
 * about the work of gravity: the pull (fixed length, toward the Earth's center) beside the velocity. On the circle the
 * speed is not asked: it is in exact proportion. Text never moves: no labels on moving arrows (the legend names them),
 * the names of A and B, of the circles and the badges stand still.
 */
const k = 1e-6, R = 6.37e6, rA = R + 2.515e6, rP = R + 0.354e6;
const gm = 6.67e-11 * 5.97e24;
const r1 = Math.cbrt((gm * 6000 ** 2) / (4 * Math.PI ** 2)), r2 = r1 + 1e6;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** Enlarged (owner, 2026-12-30: a craft in orbit must be seen at once, on a phone too); its middle is the model's point. */
const SAT = 1.1;
const a = (rA + rP) / 2, e = (rA - rP) / (rA + rP), b = a * Math.sqrt(1 - e * e);
const ELLIPSE: V3[] = Array.from({ length: 121 }, (_, i) => { const E = (2 * Math.PI * i) / 120; return P(a * (Math.cos(E) - e), b * Math.sin(E)); });
export const A_PT: V3 = P(-rA, 0), B_PT: V3 = P(rP, 0);

const givenE: Row3[] = [
  { heb: "מסת הלוויין:", tex: "14\\,\\text{kg}" },
  { heb: "מסלול אליפטי. הגובה המרבי מעל פני כדור הארץ:", tex: "2{,}515\\,\\text{km}" },
  { heb: "הגובה המזערי מעל פני כדור הארץ:", tex: "354\\,\\text{km}" },
  { heb: "רק כוח הכבידה של כדור הארץ פועל על הלוויין." },
];
const givenC: Row3[] = [
  { heb: "לוויין אחר, באותה מסה, במסלול מעגלי. הקפה שלמה ב-", tex: "100", then: "דקות." },
  { heb: "המסלול האחר גבוה ב-", tex: "1{,}000\\,\\text{km}", then: "מהמסלול הקודם." },
];
const LEG = {
  vE: { tone: "vel", tex: "\\vec v", heb: "המהירות של הלוויין (האורך לא מראה את הגודל)" } as Legend3,
  F: { tone: "force", tex: "\\vec F_G", heb: "כוח הכבידה על הלוויין (האורך לא מראה את הגודל)" } as Legend3,
  vC: { tone: "vel", tex: "\\vec v", heb: "המהירות של הלוויין" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  // the circle's speed (about 7.5 km/s) → 1.1 units
  scale: { vel: 1.5e-4 },
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.4 * rA * k, 2.4 * rA * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.3 * rA * k, 2.3 * rA * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [{ kind: "planet", id: "earth", r: R * k, spin: 0 }],
  frame: (m, t, part) => {
    const items: Item[] = [];
    if (part <= 1) {
      const s = m.state(t)["e:b"], c = P(s.x, s.y), l = Math.hypot(s.vx, s.vy), dir: V3 = [s.vx / l, 0, -s.vy / l];
      const d = Math.hypot(c[0], c[2]), inward: V3 = [-c[0] / d, 0, -c[2] / d];
      items.push(...compact([
        { kind: "line", id: "ellipse", pts: ELLIPSE, tone: "line", dashed: true },
        { kind: "sphere", id: "ptA", at: A_PT, r: 0.12, tone: "data" },
        { kind: "label", id: "nA", at: A_PT, label: tex("A", "data"), offsetPx: [-20, -34] },
        { kind: "sphere", id: "ptB", at: B_PT, r: 0.12, tone: "data" },
        { kind: "label", id: "nB", at: B_PT, label: tex("B", "data"), offsetPx: [20, 34] },
        { kind: "sphere", id: "sat", at: c, r: SAT, over: 6.37, tone: "body", look: "station", dir },
        over(asked("v", c, dir, 2.9, undefined, "vel")),
        part === 1 && over(asked("F", c, inward, 2.9, undefined, "force")),
      ]));
      items.push(ask("ask", P(0, 1.3 * b), part === 0 ? "v_A\\;?\\;v_B" : "W_{A\\to B}\\;?", [0, 0]));
      return items;
    }
    const s = m.state(t)["c:b"], c = P(s.x, s.y);
    items.push(...compact([
      { kind: "ring", id: "orbit1", center: [0, 0, 0], r: r1 * k, normal: "y", tone: "line", dashed: true },
      part >= 3 && { kind: "ring", id: "orbit2", center: [0, 0, 0], r: r2 * k, normal: "y", tone: "soft", dashed: true },
      part >= 3 && { kind: "label", id: "n2", at: P(r2, 0), label: tex("+1{,}000\\,\\text{km}", "text"), offsetPx: [58, 0] },
      { kind: "sphere", id: "sat", at: c, r: SAT, over: 6.37, tone: "b2", look: "station", dir: [s.vx, 0, -s.vy] },
      exact(scene, "v", c, [s.vx, 0, -s.vy], "vel", "vel"),
    ]));
    items.push(ask("ask", P(0, 1.25 * r2), ["r = ?", "W = ?", "T\\;?"][part - 2], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "בדרך מ-A ל-B הלוויין מתקרב לכדור הארץ ו'נופל' אליו. מה קורה לאנרגיה הפוטנציאלית שלו, ולכן גם לקינטית?",
      panel: panel(givenE, [{ heb: "גודל המהירות ב-A לעומת B: גדול, קטן או שווה?" }], [LEG.vE]),
    },
    {
      continuous: true,
      caption: "כוח עושה עבודה כשיש לו רכיב לאורך התנועה. הסתכלו על הזווית בין כוח הכבידה לבין המהירות בדרך מ-A ל-B.",
      panel: panel(givenE, [{ heb: "האם כוח הכבידה מבצע עבודה על הלוויין בדרך מ-A ל-B?" }], [LEG.vE, LEG.F]),
    },
    {
      continuous: true,
      caption: "במסלול מעגלי כוח הכבידה הוא הכוח הרדיאלי. כתבו את המשוואה עם זמן המחזור, ובודדו את הרדיוס. אל תשכחו להמיר דקות לשניות.",
      panel: panel([...givenE.slice(0, 1), ...givenC.slice(0, 1)], [{ heb: "רדיוס המסלול המעגלי:", tex: "r = ?" }], [LEG.vC]),
    },
    {
      continuous: true,
      caption: "העבודה שעושים על הלוויין שווה לשינוי באנרגיה הכוללת שלו. מה האנרגיה הכוללת במסלול מעגלי, לפי הרדיוס?",
      panel: panel([...givenE.slice(0, 1), ...givenC], [{ heb: "העבודה הדרושה כדי להעביר את הלוויין למסלול הגבוה:", tex: "W = ?" }], [LEG.vC]),
    },
    {
      continuous: true,
      caption: "החוק השלישי של קפלר קושר בין זמן המחזור לבין רדיוס המסלול. אין צורך לחשב: רק לבדוק לאיזה כיוון הוא משתנה.",
      panel: panel([...givenE.slice(0, 1), ...givenC], [{ heb: "זמן המחזור במסלול האחר: שווה ל-", tex: "100", then: "דקות, קצר יותר או ארוך יותר?" }], [LEG.vC]),
    },
  ],
};
