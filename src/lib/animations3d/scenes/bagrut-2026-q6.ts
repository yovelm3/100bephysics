import { spec as base } from "../../animations/q/bagrut-2026-q6";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, measure, tex } from "./_kit";

/**
 * 2026 q6 in 3D (batch 3): satellites around an imaginary planet, seen from above (the plane of the orbits). Three
 * verified stories (`base.formula()`, joined on one clock as in 2D): "e" a satellite on an ellipse (א), "o" two
 * satellites on circles R₁ and R₂ = 2R₁ (ב1–ג), "r" a body leaving the surface at the escape speed, followed out to 5R
 * (ד, ה). The planet's M and R are the graph's (slope 9.5 / 2.4·10⁻¹⁴ over G); the ellipse's size and R₁ are not given
 * (as in 2D: the far point at 5R, the near one at 1.6R, R₁ = 2R), only the ratio R₂ = 2R₁. The 2D plane (x, y) maps to
 * (x, −z); the ellipse is mirrored as in 2D, so P is on the left, as in the question's figure.
 * א asks where the planet is, so no planet is drawn there, only the ellipse with P, O and Q, and A, B, C at equal time
 * steps of the model (0.18 of the period apart, the last at the far end C). The satellite's speed would point to the
 * answer, so no velocity in א. Documented enlargement (rule 2): the satellites are drawn far larger than to scale.
 * Arrows: the kinetic energy is asked (ב1), so the velocities have the exact direction and a fixed length; the pulls
 * are asked (ב3), fixed length too; the escape speed is asked (ד), fixed. Text never moves: no labels on moving
 * arrows (the legend names them), the names of the points and the orbits stand still, badges have fixed places.
 */
const k = 1e-6, gm = 9.5 / 2.4e-14, R = 1 / Math.sqrt(2.4e-14);
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
const a = 3.3 * R, e = 3.4 / 6.6, b = a * Math.sqrt(1 - e * e), c = a * e;
/** The ellipse as in 2D: mirrored, so the focus P (the origin) is on the left and O, Q to its right. */
const ELLIPSE: V3[] = Array.from({ length: 121 }, (_, i) => { const E = (2 * Math.PI * i) / 120; return P(-a * (Math.cos(E) - e), b * Math.sin(E)); });
export const STEP = 0.18;
const R1 = 2 * R, R2 = 4 * R;
const SAT = 1.6;

const givenE: Row3[] = [
  { heb: "לוויין נע במסלול אליפטי. P ו-Q הם המוקדים, O המרכז." },
  { heb: "הזמן מ-A ל-B שווה לזמן מ-B ל-C." },
];
const givenO: Row3[] = [
  { heb: "שני לוויינים באותה מסה, במסלולים מעגליים סביב כוכב הלכת." },
  { heb: "הרדיוסים:", tex: "R_1,\\ R_2 = 2R_1" },
];
const givenG: Row3[] = [{ heb: "כוכב הלכת: מסה", tex: "M", then: "ורדיוס R. הגרף שבשאלה:" }];
const GRAPH: Graph3 = {
  title: "הגרף שבשאלה: עוצמת שדה הכבידה לפי אחד חלקי r בריבוע, עבור r ≥ R",
  x: { label: "1/r² (10⁻¹⁴ 1/m²)", max: 2.7, ticks: [2.4] },
  y: { label: "g* (N/kg)", min: 0, max: 10.5, ticks: [9.5] },
  lines: [{ pts: [[0, 0], [2.4, 9.5]], tone: "data" }],
};
const LEG = {
  v: { tone: "vel", tex: "\\vec v_1,\\ \\vec v_2", heb: "המהירויות של הלוויינים (האורך לא מראה את הגודל)" } as Legend3,
  F: { tone: "force", tex: "\\vec F_1,\\ \\vec F_2", heb: "כוחות הכבידה על הלוויינים (האורך לא מראה את הגודל)" } as Legend3,
  ve: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (given: Row3[], q: Row3[], legend: Legend3[], graph?: Graph3): Panel3 => ({ given, asked: q, legend, ...(graph ? { graph } : {}) });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [9 * R * k, 9 * R * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [9 * R * k, 9 * R * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  // the numbers printed on the question's graph
  allowNumbers: ["2.4", "9.5"],
  setting: () => [],
  frame: (m, t, part) => {
    const items: Item[] = [];
    if (part === 0) {
      const T = m.events["e:apo"], sat = (tt: number) => { const s = m.state(tt)["e:b"]; return P(-s.x, s.y); };
      items.push({ kind: "line", id: "ellipse", pts: ELLIPSE, tone: "line" });
      for (const [L, x] of [["P", 0], ["O", c], ["Q", 2 * c]] as [string, number][]) {
        items.push({ kind: "sphere", id: `pt${L}`, at: P(x, 0), r: 0.18, tone: "data" }, { kind: "label", id: `n${L}`, at: P(x, 0), label: tex(L, "data"), offsetPx: [0, 18] });
      }
      ([["A", 2], ["B", 1], ["C", 0]] as [string, number][]).forEach(([L, n]) => {
        const p = sat(T * (1 - n * STEP));
        items.push({ kind: "sphere", id: `mk${L}`, at: p, r: 0.16, tone: "data" }, { kind: "label", id: `n${L}`, at: p, label: tex(L, "data"), offsetPx: n === 0 ? [18, 0] : [0, -16] });
      });
      items.push({ kind: "sphere", id: "sat", at: sat(t), r: SAT, tone: "body", look: "station" });
      // inside the ellipse, under O: below it the badge fell under the view buttons on a wide screen (QA 2026-12-26)
      items.push(ask("askP", P(c, -0.5 * b), "P,\\ O,\\ Q\\;?", [0, 0]));
      return items;
    }
    items.push({ kind: "planet", id: "planet", r: R * k, spin: 0, look: "moon" });
    if (part <= 4) {
      const s = m.state(t), s1 = s["o:s1"], s2 = s["o:s2"];
      const c1 = P(s1.x, s1.y), c2 = P(s2.x, s2.y);
      const dir = (q: { vx: number; vy: number }): V3 => { const l = Math.hypot(q.vx, q.vy); return [q.vx / l, 0, -q.vy / l]; };
      const inward = (p: V3): V3 => { const l = Math.hypot(p[0], p[2]); return [-p[0] / l, 0, -p[2] / l]; };
      items.push(...compact([
        { kind: "ring", id: "orbit1", center: [0, 0, 0], r: R1 * k, normal: "y", tone: "line", dashed: true },
        { kind: "ring", id: "orbit2", center: [0, 0, 0], r: R2 * k, normal: "y", tone: "line", dashed: true },
        { kind: "label", id: "nR1", at: P(0, -R1), label: tex("R_1", "text"), offsetPx: [0, 16] },
        { kind: "label", id: "nR2", at: P(0, -R2), label: tex("R_2", "text"), offsetPx: [0, 16] },
        { kind: "sphere", id: "sat1", at: c1, r: SAT, tone: "body", look: "station", dir: dir(s1) },
        { kind: "sphere", id: "sat2", at: c2, r: SAT, tone: "b2", look: "station", dir: dir(s2) },
        (part === 1 || part === 2) && asked("v1", c1, dir(s1), 5.5, undefined, "vel"),
        (part === 1 || part === 2) && asked("v2", c2, dir(s2), 5.5, undefined, "vel"),
        part === 3 && asked("F1", c1, inward(c1), 4.4, undefined, "force"),
        part === 3 && asked("F2", c2, inward(c2), 4.4, undefined, "force"),
      ]));
      const BADGE = P(0, R2 + 1.6 * R);
      items.push(ask("askO", BADGE, ["E_k\\;?", "E\\;?", "F_2 = 2F_1\\;?", "M = ?"][part - 1], [0, 0]));
      return items;
    }
    // ד–ה: the body leaves the surface straight out, to the right (r is the model's distance from the center)
    const s = m.state(t)["r:b"], pos = P(s.y, 0);
    items.push(...compact([
      { kind: "line", id: "path", pts: [P(R, 0), P(5 * R, 0)], tone: "line", dashed: true },
      { kind: "sphere", id: "body", at: pos, r: SAT, tone: "body", look: "station", dir: [1, 0, 0] },
      Math.abs(s.vy) > 1e-9 && asked("v", pos, [1, 0, 0], 5.5, undefined, "vel"),
    ]));
    if (part === 5) items.push(ask("askV", P(2.5 * R, 2.2 * R), "v = ?", [0, 0]));
    else items.push(...measure("R", [0, R * k * 1.02, 0], [0, R * k * 1.02, -R * k], "R = ?", [18, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "לפי החוק השני של קפלר, הקו מהכוכב אל הלוויין מטאטא שטחים שווים בזמנים שווים. איפה הלוויין עובר דרך ארוכה יותר באותו זמן?",
      panel: panel(givenE, [{ heb: "באיזו מהנקודות P, O או Q נמצא כוכב הלכת?" }], []),
    },
    {
      continuous: true,
      caption: "מסלול מעגלי: כוח הכבידה הוא הכוח הרדיאלי. כתבו את המשוואה, ובדקו איך האנרגיה הקינטית תלויה ברדיוס.",
      panel: panel(givenO, [{ heb: "האם האנרגיה הקינטית של שני הלוויינים זהה?" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "האנרגיה הכוללת במסלול שלילית. זהירות עם הסימן: איזה מספר שלילי גדול יותר, זה שקרוב לאפס או זה שרחוק ממנו?",
      panel: panel(givenO, [{ heb: "האם האנרגיה המכנית של הלוויין ב-", tex: "R_2", then: "גדולה מזו של הלוויין ב-R₁?" }], [LEG.v]),
    },
    {
      continuous: true,
      caption: "הכבידה תלויה בריבוע המרחק, לא במרחק עצמו. מה קורה לביטוי כשהמרחק גדל פי שניים?",
      panel: panel(givenO, [{ heb: "האם הכבידה על הלוויין ב-", tex: "R_2", then: "גדולה פי 2 מזו שעל הלוויין ב-R₁?" }], [LEG.F]),
    },
    {
      continuous: true,
      caption: "בגרף, השדה הוא קו ישר כפונקציה של אחד חלקי r בריבוע. כתבו את הנוסחה של השדה, ושאלו: מה מסתתר בשיפוע של הקו?",
      panel: panel(givenG, [{ heb: "המסה של כוכב הלכת:", tex: "M = ?" }], [], GRAPH),
    },
    {
      continuous: true,
      caption: "מהירות מילוט היא המהירות הקטנה ביותר שבה הגוף מגיע 'לאינסוף' ושם נעצר. מה האנרגיה הכוללת שלו שם?",
      panel: panel(givenG, [{ heb: "מהירות המילוט, לפי", tex: "M,\\ R", then: "וקבועים פיזיקליים" }], [LEG.ve]),
    },
    {
      continuous: true,
      caption: "הגרף מתחיל רק מפני השטח, כי מתחת לפני השטח הנוסחה כבר לא נכונה. לאיזה ערך של r מתאימה הנקודה האחרונה של הקו?",
      panel: panel(givenG, [{ heb: "הרדיוס של כוכב הלכת:", tex: "R = ?" }], [LEG.ve], GRAPH),
    },
  ],
};
