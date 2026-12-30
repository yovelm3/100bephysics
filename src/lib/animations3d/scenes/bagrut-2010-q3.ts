import { spec as base } from "../../animations/q/bagrut-2010-q3";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, impact } from "./_kit";

/**
 * 2010 q3 in 3D (batch 10), in a lab: a yellow puck m₁ hits a green puck m₂ at rest, head on and elastically, on a smooth
 * table. Three verified collisions (`base.formula()`): "s", 25 g on 50 g at 0.3 m/s (א, ב); "h", a heavier m₁ (100 g on
 * 50 g, an example) for ג and ד2; "e", equal masses, for ד1. The places are the pucks' middles.
 * The model's contact is a stiff spring (5 to 10 mm of overlap), so the pucks are drawn a little smaller than the model's
 * 5 cm: they touch at the deepest moment and never pass into each other. A heavier puck is drawn taller, not wider.
 * One scale (k = 10 per metre).
 * א1 and א2 ask the velocities after the hit: these parts end at the hit. ד asks for the force on m₂: no force is drawn;
 * the three graphs of the question are in the panel. Arrows: fixed length everywhere (speeds are asked or compared).
 */
const k = 10, TOP = 0.75;
export const RUN = ["s", "s", "s", "h", "e", "h"];
/** The drawn radius: the pucks just touch at the deepest moment of each contact. */
const M0 = base.formula();
const RAD = Object.fromEntries(["s", "h", "e"].map((q) => { const s = M0.state((M0.events[`${q}:hit`] + M0.events[`${q}:sep`]) / 2); return [q, (s[`${q}:b`].x - s[`${q}:a`].x) / 2 - 1e-4]; }));
const TALL: Record<string, number> = { s: 0.011, h: 0.032, e: 0.018 };
export const puckAt = (x: number, h: number): V3 => [x * k, (TOP + h) * k, 0];
const bell = (h: number): [number, number][] => Array.from({ length: 41 }, (_, i) => { const x = i / 4; return [x, h * Math.exp(-(((x - 5) / 1.3) ** 2))]; });
const FI: Graph3 = { title: "תרשים I: הכוח על הדסקית הפוגעת", cursor: false, x: { label: "t", max: 10.5 }, y: { label: "F_1", min: 0, max: 6.2 }, lines: [{ pts: bell(4), tone: "data" }] };
const FII: Graph3 = {
  title: "תרשים II: הכוח על הדסקית השנייה?", cursor: false, x: { label: "t", max: 10.5 }, y: { label: "F_2", min: 0, max: 6.2 },
  lines: [{ pts: bell(5.6), tone: "data" }, { pts: bell(4), tone: "data" }, { pts: bell(2.8), tone: "data" }],
  points: [{ at: [5, 5.6], name: "A", dx: 16, dy: 4 }, { at: [5, 4], name: "B", dx: 26, dy: 6 }, { at: [5, 2.8], name: "C", dx: 34, dy: 8 }],
};
const given: Row3[] = [
  { heb: "שולחן אופקי חלק, והתנגשות אלסטית חזיתית." },
  { heb: "הדסקית הצהובה", tex: "m_1", then: "פוגעת בדסקית הירוקה" }, { tex: "m_2", then: ", שעומדת." },
];
const givenA: Row3[] = [...given, { tex: "m_1 = 25\\,\\text{g},\\ m_2 = 50\\,\\text{g}" }, { heb: "מהירות הפגיעה:", tex: "V = 0.3\\,\\text{m/s}" }];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של כל דסקית (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], graphs?: Graph3[]): Panel3 => ({ given: gv, asked: q, legend: [V], graphs });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [2.2, TOP * k, 0], dir: [0, 0, 1], span: [7, 3] },
    persp: { target: [2.2, TOP * k, 0], dir: [0.06, 0.115, 1], span: [7, 3] },
  },
  unframed: ["table", "leg0", "leg1"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [2, 0], size: [40, 24], rough: false },
    { kind: "box", id: "table", at: [2.2, TOP * k - 0.15, 0], size: [11, 0.3, 4], tone: "soft", look: "paper" },
    ...[-2.8, 7.2].map((x, i): Item => ({ kind: "box", id: `leg${i}`, at: [x, (TOP * k - 0.3) / 2, 0], size: [0.4, TOP * k - 0.3, 3.4], tone: "soft", look: "wood" })),
  ],
  frame: (m, t, part) => {
    const q = RUN[part], s = m.state(t), a = s[`${q}:a`], b = s[`${q}:b`], r = RAD[q] * k, h1 = TALL[q], h2 = 0.018, hit = m.events[`${q}:hit`], sep = m.events[`${q}:sep`], contact = t >= hit - 1e-9 && t < sep - 1e-9;
    const A = puckAt(a.x, h1), B = puckAt(b.x, h2), yv = TOP * k + 0.45;
    const items: Item[] = compact([
      { kind: "disc", id: "m1", at: A, r, h: h1 * k, look: "puck", tone: "paint" },
      { kind: "disc", id: "m2", at: B, r, h: h2 * k, look: "puck", tone: "paint2" },
      !contact && Math.abs(a.vx) > 1e-6 && asked("v1", [A[0], yv, 0], [a.vx, 0, 0], 0.7, undefined, "vel"),
      !contact && Math.abs(b.vx) > 1e-6 && asked("v2", [B[0], yv + 0.16, 0], [b.vx, 0, 0], 0.7, undefined, "vel"),
      impact(scene, m, part, "boom", [(A[0] + B[0]) / 2, TOP * k + 0.1, r * 0.6], t, hit, 0.45),
    ]);
    const BADGE: V3 = [2.2, TOP * k + 1.15, 0];
    if (part <= 3) items.push(ask("ask", BADGE, ["U_1 = ?", "U_2 = ?", "U_2(m_1,\\,m_2,\\,V) = ?", "U_2 > V\\;?"][part], [0, 0]));
    else items.push({ kind: "label", id: "ask", at: BADGE, label: heb("איזה גרף: A, B או C?", "ask"), offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      to: (m) => m.events["s:hit"],
      caption: "דסקית קלה פוגעת בכבדה ממנה. בהתנגשות אלסטית נשמרים גם התנע וגם האנרגיה הקינטית. מה אפשר לצפות לגבי הכיוון שלה?",
      panel: panel(givenA, [{ heb: "המהירות של הדסקית הפוגעת אחרי ההתנגשות (גודל וכיוון):", tex: "U_1 = ?" }]),
    },
    {
      to: (m) => m.events["s:hit"],
      caption: "את המהירות של הצהובה כבר מצאתם. התנע הכולל לא משתנה, אז מה נשאר לירוקה?",
      panel: panel(givenA, [{ heb: "המהירות של הדסקית השנייה אחרי ההתנגשות:", tex: "U_2 = ?" }]),
    },
    {
      caption: "אותן שתי משוואות, הפעם באותיות. היפטרו מהמהירות של הדסקית הפוגעת, ותישארו עם ביטוי אחד.",
      panel: panel(given, [{ heb: "ביטוי ל-", tex: "U_2", then: "בעזרת" }, { tex: "m_1,\\ m_2,\\ V" }]),
    },
    {
      caption: "עכשיו הצהובה כבדה מהירוקה (היא מצוירת גבוהה יותר). בביטוי שמצאתם, השוו את השבר ל-1: מתי הוא גדול ממנו?",
      panel: panel([...given, { heb: "הפעם:", tex: "m_1 > m_2" }], [{ heb: "הראו שהדסקית השנייה נעה מהר יותר מ-", tex: "V", then: "." }]),
    },
    {
      caption: "המסות שוות. שתי הדסקיות לוחצות זו על זו באותו מגע. מה אומר החוק השלישי של ניוטון על שני הכוחות בכל רגע?",
      panel: panel([...given, { heb: "הפעם:", tex: "m_1 = m_2" }], [{ heb: "איזה מהגרפים A, B או C מראה את הכוח על הדסקית השנייה?" }], [FI, FII]),
    },
    {
      caption: "עכשיו הצהובה כבדה יותר. לפני שאתם בוחרים גרף אחר: האם החוק השלישי של ניוטון תלוי במסות בכלל?",
      panel: panel([...given, { heb: "הפעם:", tex: "m_1 > m_2" }], [{ heb: "ואיזה גרף מראה את הכוח על הדסקית השנייה עכשיו?" }], [FI, FII]),
    },
  ],
};
