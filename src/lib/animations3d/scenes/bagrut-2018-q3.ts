import { spec as base } from "../../animations/q/bagrut-2018-q3";
import { arc } from "../../animations/kits";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, at2, compact, exact, measure, tex } from "./_kit";

/**
 * 2018 q3 in 3D (batch 2): a ski run on ice. AC is an arc over a hill and CG an arc through a dip, both of R = 60 m;
 * E, the lowest point, is 32 m above the ground; the skier starts from rest at A, R = 60 m high. The track is the 2D
 * model's own curve (the same arcs, A at 15° from the hill's top, C where the heights match), and every place and moment
 * is the verified model's (`base.formula()`, energy against a step-by-step run): B, C, D, E, then G.
 * GL is not circular and the question gives only L's height (36 m), so GL is drawn as a dashed line to the pin L at
 * that height (its shape is not part of the question); the skier's motion ends at G, where the model ends.
 * Rule 2 (documented enlargement): on a 160 m run a real skier is a speck on a phone, so the skier is drawn 9 m tall;
 * the model's point is the skier's feet, always on the track.
 * Arrows: the speed at E is asked (ג), so the velocity has the exact direction (along the track) and a fixed length in
 * every part. א asks which diagram shows the forces at B, so א shows no force; ב asks about the acceleration at D, so ב
 * shows none either (only the tangent and the radius at D, as a drawing aid). ד: the weight is data (m = 80 kg, exact);
 * the normal force and the force on the track are asked (fixed length). Text never moves: the arrows carry no labels
 * (the legend names them), the points are fixed pins, every badge has a fixed place.
 */
const k = 1 / 10;
const P = (x: number, y: number, z = 0): V3 => at2(k, x, y, z);
const R = 60, hE = 32, hA = 60, a = (15 * Math.PI) / 180, g = 10, M = 80, hL = 36;
const yO1 = hA - R * Math.cos(a);
const c = Math.acos((hE - yO1 + R) / (2 * R));
const O2: [number, number] = [2 * R * Math.sin(c), yO1 + 2 * R * Math.cos(c)];
const PATH = [...arc(0, yO1, R, Math.PI - a, Math.PI - c, 300), ...arc(O2[0], O2[1], R, -c, c, 400).slice(1)];
const IDX: Record<string, number> = { A: 0, B: 150, C: 300, D: 400, E: 500, G: PATH.length - 1 };
/** L: the end of GL, at 36 m (GL's shape is not given: a dashed line, see above). */
const LX = PATH[PATH.length - 1][0] + 22;
export const PERSON = 9, WIDTH = 6;
const Z_PIN = WIDTH / 2 + 0.6;

const given: Row3[] = [
  { heb: "הקטעים", tex: "AC", then: "ו-CG הם קשתות של מעגלים ברדיוס R, בלי חיכוך." },
  { heb: "מ-G והלאה יש חיכוך. הקטע GL לא מעגלי." },
  { heb: "הגולש יוצא ממנוחה מ-A, שנמצאת בגובה R מעל הקרקע, ולא מתנתק מהמסלול." },
];
const givenC: Row3[] = [
  ...given,
  { heb: "הרדיוס:", tex: "R = 60\\,\\text{m}" },
  { heb: "מסת הגולש עם הציוד:", tex: "m = 80\\,\\text{kg}" },
  { heb: "גובה הנקודה E מעל הקרקע:", tex: "h_1 = 32\\,\\text{m}" },
];
const givenE: Row3[] = [
  ...givenC,
  { heb: "העבודה של החיכוך מ-G עד העצירה, בגודלה:", tex: "20\\,\\text{kJ}" },
  { heb: "גובה הנקודה L:", tex: "h_2 = 36\\,\\text{m}" },
];
const L_ = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגולש (האורך לא מראה את הגודל)" } as Legend3,
  w: { tone: "weight", tex: "m\\vec g", heb: "הכובד על הגולש" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח שהמסלול מפעיל על הגולש (באורך קבוע)" } as Legend3,
  F: { tone: "ask", tex: "\\vec F", heb: "הכוח שהגולש מפעיל על המסלול (באורך קבוע)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [L_.v]): Panel3 => ({ given: gv, asked: q, legend });
const pt = (n: string): V3 => { const p = PATH[IDX[n]]; return P(p[0], p[1]); };

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  // 800 N → 1.2 units (12 m): the weight in proportion (ד)
  scale: { force: 0.0015 },
  fitWindow: (m) => [0, m.events.end],
  views: {
    flat: { target: P(68, 32), dir: [0, 0, 1], span: [165 * k, 75 * k] },
    persp: { target: P(68, 32), dir: [0.1, 0.05, 1], span: [165 * k, 75 * k] },
  },
  setting: () => compact([
    { kind: "ground", id: "ground", y: 0, center: [7, 0], size: [26, 14], rough: true },
    { kind: "track", id: "run", pts: PATH.filter((_, i) => i % 4 === 0 || i === PATH.length - 1).map(([x, y]) => P(x, y)), width: WIDTH * k, smooth: true, floorY: 0 },
    { kind: "line", id: "GL", pts: [pt("G"), P(LX, hL)], tone: "line", dashed: true },
    ...["A", "B", "C", "D", "E", "G"].map((n): Item => ({ kind: "pin", id: `pin${n}`, at: add(pt(n), [0, 0, Z_PIN * k]), h: 2.4 * k, tone: "data", label: tex(n, "data") })),
    { kind: "pin", id: "pinL", at: P(LX, hL, Z_PIN), h: 2.4 * k, tone: "data", label: tex("L", "data") },
  ]),
  frame: (m, t, part) => {
    const b = m.state(t).b;
    const feet = P(b.x, b.y), sp = Math.hypot(b.vx, b.vy);
    const tan: V3 = sp > 1e-6 ? [b.vx / sp, b.vy / sp, 0] : [Math.cos(a), -Math.sin(a), 0];
    const chest = add(feet, [0, 0.62 * PERSON * k, 0]);
    const reached = (n: string) => t >= m.events[n] - 1e-9;
    const items: Item[] = compact([
      { kind: "actor", id: "skier", at: feet, facing: 1, height: PERSON * k, pose: "stand" },
      sp > 1e-6 && asked("v", add(chest, [0, 0.35 * PERSON * k, 0]), tan, 16 * k, undefined, part === 3 ? "ask" : "vel"),
    ]);
    if (part === 0) items.push(ask("askB", add(pt("B"), [0, 13 * k, 0]), "\\Sigma \\vec F_B\\;?", [0, 0]));
    if (part === 1 || part === 2) {
      // drawing aids at D: the track's tangent and the radius to the dip's center (no acceleration: it is asked)
      const d = PATH[IDX.D], dn = PATH[IDX.D + 1];
      const tl = Math.hypot(dn[0] - d[0], dn[1] - d[1]), td: V3 = [(dn[0] - d[0]) / tl, (dn[1] - d[1]) / tl, 0];
      items.push({ kind: "line", id: "tanD", pts: [add(pt("D"), mul(td, -14 * k)), add(pt("D"), mul(td, 14 * k))], tone: "soft", dashed: true });
      items.push({ kind: "line", id: "radD", pts: [pt("D"), P(O2[0], O2[1])], tone: "soft", dashed: true });
      items.push({ kind: "sphere", id: "O2", at: P(O2[0], O2[1]), r: 0.6 * k, tone: "data" });
      items.push(ask("askD", add(pt("D"), [0, -9 * k, 0]), part === 1 ? "a_T\\;?" : "\\vec a_D\\;?", [0, 0]));
    }
    if (part === 3) {
      items.push(...measure("hE", P(PATH[IDX.E][0] + 7, 0.3), P(PATH[IDX.E][0] + 7, hE), "h_1", [22, 0]));
      items.push(...measure("hA", P(-6, 0.3), P(-6, hA), "R", [-20, 0]));
      items.push(ask("askV", add(pt("E"), [0, -9 * k, 0]), "v_E = ?", [0, 0]));
    }
    if (part === 4 && reached("E")) {
      // at E: the weight (data, exact), the track's normal force on the skier and the skier's force on the track (asked)
      items.push(exact(scene, "w", add(chest, [-1.4 * k, 0, 0]), [0, -M * g, 0], "force", "weight"));
      items.push(asked("N", add(feet, [1.4 * k, 0, 0]), [0, 1, 0], 12 * k, undefined, "contact"));
      items.push(asked("F", add(feet, [0, -0.3 * k, 0]), [0, -1, 0], 12 * k));
      items.push(ask("askF", add(pt("E"), [9 * k, -10 * k, 0]), "\\vec F = ?", [0, 0]));
    }
    if (part === 5) {
      items.push(...measure("hL", P(LX + 6, 0.3), P(LX + 6, hL), "h_2", [22, 0]));
      items.push(ask("askL", P(LX, hL + 12), "L\\;?", [0, 0]));
    }
    return items;
  },
  parts: [
    {
      caption: "הגולש יוצא ממנוחה מ-A ומתחיל להחליק על ראש הגבעה. כשהוא עובר ב-B: מי פועל עליו? בחרו מבין ארבעת האיורים בשאלה.",
      panel: panel(given, [{ heb: "איזה איור מציג נכון את הכוחות על הגולש ב-B?" }]),
    },
    {
      caption: "בתחתית הגומה הגולש נע במעגל. ב-D הוא עדיין יורד, ומהירותו עוד גדלה. האם יש לתאוצה שלו רכיב לאורך המסלול?",
      panel: panel(given, [{ heb: "האם לתאוצה ב-D יש רכיב משיקי?" }]),
    },
    {
      caption: "הקווים המקווקווים ב-D: המשיק למסלול והרדיוס למרכז המעגל. התאוצה מורכבת מחלק לאורך כל אחד מהם. לאן היא פונה בסך הכול?",
      panel: panel(given, [{ heb: "חץ שמתאר את התאוצה הכוללת ב-D" }]),
    },
    {
      caption: "מ-A, בגובה R, ועד E, הנקודה הנמוכה ביותר. אין חיכוך בדרך. כמה מהר הגולש טס בתחתית?",
      panel: panel(givenC, [{ heb: "גודל המהירות ב-E:", tex: "v_E = ?" }]),
    },
    {
      caption: "ב-E הגולש בתחתית המעגל, והמסלול צריך גם להחזיק אותו וגם לכופף לו את הדרך כלפי מעלה. באיזה כוח הוא לוחץ על המסלול?",
      panel: panel(givenC, [{ heb: "הכוח שהגולש מפעיל על המסלול ב-E (גודל וכיוון):", tex: "\\vec F = ?" }], [L_.v, L_.w, L_.N, L_.F]),
    },
    {
      caption: "מ-G מתחיל חיכוך, והוא לוקח מהגולש אנרגיה עד שהוא נעצר. האם תישאר לו מספיק אנרגיה כדי להגיע ל-L?",
      panel: panel(givenE, [{ heb: "האם הגולש מגיע לנקודה L?" }]),
    },
  ],
};
