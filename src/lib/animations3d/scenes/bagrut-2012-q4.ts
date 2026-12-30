import { spec as base } from "../../animations/q/bagrut-2012-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, impact, tex } from "./_kit";

/**
 * 2012 q4 in 3D (batch 10), in a lab: two lab carts on a smooth rail ABCD. Cart 1 hits cart 2 (at rest) head on and
 * elastically; both places are the verified model's (`base.formula()`: a.x and b.x are the carts' middles).
 * The model's contact is a stiff spring (the carts overlap by up to 5 cm), so cart 2 carries a 6 cm spring bumper inside
 * its own 40 cm: the bumper takes the overlap and the carts never pass into each other. The graph's 1 ms is played in slow
 * motion: the marker runs over the graph from the model's hit to its parting.
 * The climb BC is drawn 25 cm high: the question gives no height, and at 1.25 m/s the real climb is a few centimetres
 * (said in the note of ה). ה asks how the speed changes there, so every part ends before cart 2 reaches B.
 * Arrows: V₁ is asked (ג): the carts' velocities have a fixed length. א: the force of the graph on cart 2, while they
 * touch, fixed length. ד asks for the force on cart 1: no force is drawn. Text never moves; 1 and 2 are painted on.
 */
const k = 1, L = 0.4, BUMP = 0.06, HC = 0.25, XA = -0.35, XB = 3.75, XC = 4.35, XD = 5.0;
const M0 = base.formula();
export const cartAt = (x: number): V3 => [x, 0, 0];
/** The question's graph time (ms) at the story's time: from the hit to the parting is 1 ms. */
export const graphMs = (t: number) => Math.min(1, Math.max(0, (t - M0.events.hit) / (M0.events.sep - M0.events.hit)));

const F: Graph3 = {
  title: "תרשים ב: הכוח של קרונית 1 על קרונית 2",
  x: { label: "t\\,(\\text{ms})", max: 1.3, ticks: [1], at: graphMs }, y: { label: "F\\,(10^4\\,\\text{N})", min: 0, max: 1.3, ticks: [1] },
  lines: [{ pts: [[0, 0], [0.5, 1], [1, 0]], tone: "force", mark: true }],
};
const OPT = (title: string, pts: [number, number][]): Graph3 => ({ title, cursor: false, x: { label: "t", max: 3 }, y: { label: "v", min: 0, max: 1.5 }, lines: [{ pts, tone: "data" }] });
const GRAPHS = [
  OPT("גרף (1)", [[0, 1], [1.2, 1], [1.6, 0.55], [2.6, 0.55]]),
  OPT("גרף (2)", [[0, 0.55], [1.2, 0.55], [1.6, 1], [2.6, 1]]),
  OPT("גרף (3)", [[0, 1.3], [0.7, 1.3], [0.7, 0.9], [1.6, 0.9], [1.6, 0.55], [2.6, 0.55]]),
];
const given: Row3[] = [
  { heb: "מסילה חלקה ABCD. קרונית 1:", tex: "m_1 = 2\\,\\text{kg}" },
  { heb: "היא מתנגשת התנגשות אלסטית בקרונית 2, שעומדת." },
];
const givenB: Row3[] = [...given, { heb: "אחרי ההתנגשות:", tex: "U_2 = 1.25\\,\\text{m/s}", then: "ימינה." }];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של כל קרונית (האורך לא מראה את הגודל)" };
const FL: Legend3 = { tone: "force", tex: "\\vec F", heb: "הכוח על קרונית 2 בזמן המגע" };
const panel = (gv: Row3[], q: Row3[], more: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend: [V], graph: F, ...more });
const STILL_F: Graph3 = { ...F, cursor: false, lines: [{ ...F.lines[0], mark: undefined }] };

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  // the picture is close on the carts; ה holds the whole way B, C, D
  unframed: ["rail"],
  framed: ["pinB", "pinD"],
  views: {
    flat: { target: [2.3, 0.2, 0], dir: [0, 0, 1], span: [5.6, 1.4] },
    persp: { target: [2.3, 0.2, 0], dir: [0.08, 0.08, 1], span: [5.6, 1.4] },
  },
  setting: () => {
    const climb: V3[] = Array.from({ length: 21 }, (_, i) => { const s = i / 20; return [XB + (XC - XB) * s, HC * 0.5 * (1 - Math.cos(Math.PI * s)), 0]; });
    return [
      { kind: "ground", id: "floor", y: -0.3, center: [2.3, 0], size: [9, 5], rough: false },
      { kind: "track", id: "rail", pts: [[XA, 0, 0], ...climb, [XD, HC, 0]], width: 0.3, smooth: true, floorY: -0.3 },
      ...([["A", XA + 0.03, 0], ["B", XB, 0], ["C", XC, HC], ["D", XD - 0.03, HC]] as const).map(([n, x, y]): Item => ({ kind: "label", id: `n${n}`, at: [x, y, 0.16], label: tex(n, "data"), offsetPx: [0, 20] })),
    ];
  },
  frame: (m, t, part) => {
    const s = m.state(t), a = s.a, b = s.b, contact = t >= m.events.hit - 1e-9 && t < m.events.sep - 1e-9;
    const left = b.x - L / 2, front = Math.min(Math.max(a.x + L / 2, left), left + 0.9 * BUMP);
    const items: Item[] = compact([
      { kind: "vehicle", id: "cart1", at: cartAt(a.x), len: L, look: "cart", tone: "paint", label: { tex: "1", tone: "text", onBody: "only" } },
      { kind: "vehicle", id: "cart2", at: cartAt(b.x + BUMP / 2), len: L - BUMP, look: "cart", tone: "paint2", label: { tex: "2", tone: "text", onBody: "only" } },
      { kind: "box", id: "plate", at: [front + 0.004, 0.09, 0], size: [0.008, 0.08, 0.12], tone: "line", look: "steel" },
      { kind: "spring", id: "bumper", from: [front + 0.008, 0.09, 0], to: [left + BUMP, 0.09, 0], coils: 5, radius: 0.025, wire: 0.005, tone: "line" },
      !contact && Math.abs(a.vx) > 1e-6 && asked("v1", [a.x, 0.24, 0], [a.vx, 0, 0], 0.4, undefined, "vel"),
      !contact && Math.abs(b.vx) > 1e-6 && asked("v2", [b.x, 0.24, 0], [b.vx, 0, 0], 0.4, undefined, "vel"),
      part === 0 && contact && asked("F", [left + BUMP, 0.24, 0], [1, 0, 0], 0.45, undefined, "force"),
      part === 4 && { kind: "line", id: "way", pts: [[XB, 0.012, 0.17], ...Array.from({ length: 21 }, (_, i): V3 => [XB + ((XC - XB) * i) / 20, 0.012 + HC * 0.5 * (1 - Math.cos((Math.PI * i) / 20)), 0.17]), [XD, HC + 0.012, 0.17]], tone: "ask", dashed: true, width: 2 },
      impact(scene, m, part, "boom", [front, 0.09, 0.12], t, m.events.hit, 0.22),
    ]);
    if (part === 4) for (const [id, x, y] of [["pinB", XB, 0], ["pinD", XD - 0.03, HC]] as const) items.push({ kind: "pin", id, at: [x, y, 0.17], h: 0.16, tone: "data" });
    const BADGE: V3 = [part === 4 ? 2.6 : 1.3, 0.55, 0];
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    if (part === 0) lab("מה מייצג השטח?");
    if (part === 1) items.push(ask("ask", BADGE, "m_2 = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "V_1\\;?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "F_{2\\to 1}(t)\\;?", [0, 0]));
    if (part === 4) lab("מה יקרה למהירות בעלייה?");
    return items;
  },
  parts: [
    {
      caption: "הכוח גדל, מגיע לשיא וקטן, הכול באלפית שנייה. כששטח נבנה מכוח כפול זמן, איזה גודל פיזיקלי מקבלים?",
      panel: panel(given, [{ heb: "מה מייצג השטח שבין העקומה לציר הזמן?" }], { legend: [V, FL] }),
    },
    {
      to: (m) => m.events.sep + 0.35,
      caption: "קרונית 2 עמדה, ועכשיו היא נוסעת. מי נתן לה את כל התנע שלה, וכמה הוא נתן? התשובה מסתתרת בגרף.",
      panel: panel(givenB, [{ heb: "המסה של קרונית 2:", tex: "m_2 = ?" }], { graph: STILL_F }),
    },
    {
      to: (m) => m.events.sep + 0.35,
      caption: "ההתנגשות אלסטית, ולכן שני גדלים של המערכת לא משתנים. כתבו משוואה לכל אחד מהם, לפני ואחרי, ושימו לב לכיוונים.",
      panel: panel(givenB, [{ heb: "שתי משוואות למציאת", tex: "V_1", then: "(בלי לפתור)." }], { graph: STILL_F }),
    },
    {
      caption: "קרונית 1 דוחפת את קרונית 2. לפי החוק השלישי, מה קורה באותו רגע בדיוק לקרונית 1? חשבו על הגודל, על הכיוון ועל משך הזמן.",
      panel: panel(given, [{ heb: "הכוח של קרונית 2 על קרונית 1, לפי הזמן." }], {
        drawOn: { ...STILL_F, title: "מערכת הצירים שלכם", y: { ...F.y, min: -1.3 } },
      }),
      afterGraph: { title: "שני הכוחות בזמן ההתנגשות", x: { label: "t\\,(\\text{ms})", max: 1.3, ticks: [1] }, y: { label: "F\\,(10^4\\,\\text{N})", min: -1.3, max: 1.3, ticks: [1, -1] }, lines: [{ pts: [[0, 0], [0.5, 1], [1, 0]], tone: "force" }, { pts: [[0, 0], [0.5, -1], [1, 0]], tone: "contact" }] },
    },
    {
      caption: "על AB, על BC ועל CD: בכל קטע שאלו אם יש כוח שמאיץ או מאט את הקרונית. איפה האנרגיה הקינטית הופכת לאנרגיית גובה?",
      note: "הגובה של CD מוגדל בציור כדי שיראו אותו.",
      panel: panel(givenB, [{ heb: "איזה גרף מתאר את גודל המהירות של קרונית 2, מסוף ההתנגשות ועד D?" }], { graph: undefined, graphs: GRAPHS }),
    },
  ],
};
