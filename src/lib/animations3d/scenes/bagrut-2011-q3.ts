import { spec as base } from "../../animations/q/bagrut-2011-q3";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, heb, impact } from "./_kit";

/**
 * 2011 q3 in 3D (batch 10), in a lab: three boxes on a smooth rail with a wall at its left end. The verified story
 * (`base.formula()`), from the moment the spring has let go: A runs to the wall and bounces back at once, B runs right,
 * meets C and they stick and stop. The places are the boxes' middles. Widths are the model's (A and B 12 cm, C 16 cm); the
 * height is enlarged to 15 cm so the names read on a phone. The spring stays on B at its loose length (13 cm).
 * ב1 asks A's velocity after the wall: the part ends at the hit. ד2 asks which way B and C go with a slower C: it ends at
 * the moment they touch. The other parts after them may show the bounce and the stop (given or already answered).
 * Arrows: A's 0.6 m/s before the wall is data (in proportion); after it, and B's and C's, are asked: fixed length.
 * The wall's force (ג) is only in the graph: the model's bounce is instantaneous. Text never moves.
 */
const k = 1, WA = 0.12, WB = 0.12, WC = 0.16, S = 0.15, SPR = 0.13, FIX = 0.24;
export const boxAt = (x: number): V3 => [x, S / 2, 0];
const GRAPH: Graph3 = {
  title: "תרשים ב: הכוח שהקיר מפעיל על A", cursor: false,
  x: { label: "t\\,(\\text{s})", max: 0.1, ticks: [0.04, 0.08] }, y: { label: "F\\,(\\text{N})", min: 0, max: 1.3 },
  lines: [{ pts: [[0, 0], [0.04, 1], [0.08, 0]], tone: "force" }],
};
const given: Row3[] = [{ heb: "מסילה חלקה. קפיץ קל מכווץ בין A ל-B:" }, { tex: "m_A = 0.1\\,\\text{kg},\\ m_B = 0.2\\,\\text{kg}" }, { heb: "משחררים את הקפיץ ממנוחה." }];
const givenV: Row3[] = [...given, { heb: "מיד אחרי השחרור:", tex: "V_A = 0.6\\,\\text{m/s}", then: "לכיוון הקיר." }];
const givenW: Row3[] = [...givenV, { heb: "A מתנגש בקיר התנגשות אלסטית." }];
const givenC: Row3[] = [...givenV, { heb: "B מתנגש ב-C שנע לקראתו, והם נדבקים.", tex: "m_C = 0.4\\,\\text{kg}" }];
const L = {
  A: { tone: "vel", tex: "\\vec v_A", heb: "המהירות של A" } as Legend3,
  B: { tone: "vel", tex: "\\vec v_B", heb: "המהירות של B (האורך לא מראה את הגודל)" } as Legend3,
  C: { tone: "vel", tex: "\\vec v_C", heb: "המהירות של C (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [L.A, L.B], graph?: Graph3): Panel3 => ({ given: gv, asked: q, legend, graph });
const after = (m: { events: Record<string, number> }) => m.events.wall + 0.3;

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 0.6 m/s → 0.24 m
  scale: { vel: 0.4 },
  axis: { dir: [1, 0, 0] },
  // the rail runs out of the picture where nothing happens, so the small boxes are seen well
  unframed: ["rail"],
  views: {
    flat: { target: [1.5, 0.2, 0], dir: [0, 0, 1], span: [3.4, 1] },
    persp: { target: [1.5, 0.2, 0], dir: [0.08, 0.08, 1], span: [3.4, 1] },
  },
  setting: () => [
    { kind: "ground", id: "floor", y: -0.2, center: [1.5, 0], size: [7, 4], rough: false },
    { kind: "track", id: "rail", pts: [[-0.06, 0, 0], [3.1, 0, 0]], width: 0.2, smooth: true, floorY: -0.2 },
    { kind: "box", id: "wall", at: [-0.03, 0.12, 0], size: [0.06, 0.5, 0.34], tone: "soft", look: "steel" },
    { kind: "label", id: "nWall", at: [-0.03, 0.4, 0], label: heb("קיר", "data"), offsetPx: [0, -8] },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), { A, B, C } = s, hit = t >= m.events.wall - 1e-9, bl = B.x - WB / 2, withC = part >= 6, Y = S / 2;
    const box = (id: string, x: number, w: number, tone: "body" | "b2"): Item => ({ kind: "box", id, at: boxAt(x), size: [w, S, S], tone, look: "wood", label: { tex: id, tone: "text", onBody: true } });
    const items: Item[] = compact([
      box("A", A.x, WA, "body"),
      box("B", B.x, WB, "b2"),
      withC && box("C", C.x, WC, "body"),
      { kind: "spring", id: "spring", from: [bl - SPR, Y, 0], to: [bl, Y, 0], coils: 8, radius: 0.03, wire: 0.005, tone: "line" },
      Math.abs(A.vx) > 1e-6 && (hit ? asked("vA", [A.x, S + 0.05, 0], [A.vx, 0, 0], FIX, undefined, "vel") : exact(scene, "vA", [A.x, S + 0.05, 0], [A.vx, 0, 0], "vel", "vel")),
      Math.abs(B.vx) > 1e-6 && asked("vB", [B.x, S + 0.05, 0], [B.vx, 0, 0], FIX, undefined, "vel"),
      withC && Math.abs(C.vx) > 1e-6 && asked("vC", [C.x, S + 0.05, 0], [C.vx, 0, 0], FIX, undefined, "vel"),
      // א1: the system of A and B, outlined
      part === 0 && { kind: "line", id: "system", pts: [[A.x - 0.1, -0.01, 0.09], [B.x + 0.1, -0.01, 0.09], [B.x + 0.1, S + 0.02, 0.09], [A.x - 0.1, S + 0.02, 0.09], [A.x - 0.1, -0.01, 0.09]], tone: "ask", dashed: true },
      part >= 2 && part <= 5 && impact(scene, m, part, "boom", [0, Y, S / 2], t, m.events.wall, 0.15),
      withC && impact(scene, m, part, "boom2", [B.x + WB / 2, Y, S / 2], t, m.events.stick, 0.15),
    ]);
    const BADGE: V3 = [part < 2 ? 1.12 : 0.95, 0.42, 0];
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    const Q = ["\\vec p_A + \\vec p_B = ?", "V_B = ?", "\\vec u_A = ?", "J = ?", "", "F_{\\max} = ?", "V_C = ?", ""][part];
    if (Q) items.push(ask("ask", BADGE, Q, [0, 0]));
    if (part === 4) lab("מה מייצג השטח?");
    if (part === 7) lab("C איטי יותר: לאן ינועו?");
    return items;
  },
  parts: [
    {
      caption: "לפני השחרור הכול עמד. הקפיץ דוחף את A ואת B באותו זמן, בכיוונים הפוכים. האם פועל על שניהם יחד כוח חיצוני אופקי?",
      panel: panel(given, [{ heb: "התנע של המערכת A ו-B מיד אחרי השחרור." }]),
    },
    {
      caption: "התנע הכולל נשאר מה שהיה. אם A לקח תנע לכיוון הקיר, כמה תנע חייב B לקחת, ולאן? שימו לב שהמסות שונות.",
      panel: panel(givenV, [{ heb: "המהירות של B (גודל וכיוון):", tex: "V_B = ?" }]),
    },
    {
      to: (m) => m.events.wall,
      caption: "הקיר לא זז, וההתנגשות אלסטית. אם האנרגיה הקינטית של A נשמרת, מה אפשר לומר על גודל המהירות שלו? ומה על הכיוון?",
      panel: panel(givenW, [{ heb: "המהירות של A מיד אחרי ההתנגשות בקיר." }]),
    },
    {
      to: after,
      caption: "מתקף הוא השינוי בתנע: התנע אחרי פחות התנע לפני. כשהמהירות הופכת כיוון, השינוי גדול יותר ממה שנדמה.",
      panel: panel(givenW, [{ heb: "גודל המתקף שהקיר מפעיל על A, והכיוון שלו." }]),
    },
    {
      to: after,
      caption: "הציר האנכי הוא כוח והציר האופקי הוא זמן. איזה גודל מקבלים כשמכפילים ביניהם, ואיפה כבר חישבתם אותו?",
      panel: panel(givenW, [{ heb: "מה מייצג השטח שבין הגרף לציר הזמן?" }], [L.A, L.B], GRAPH),
    },
    {
      to: after,
      caption: "הגרף הוא משולש. הבסיס שלו כתוב על ציר הזמן, ואת השטח אתם כבר יודעים מהסעיפים הקודמים. מה הגובה?",
      panel: panel(givenW, [{ heb: "הכוח המרבי שהקיר הפעיל על A:", tex: "F_{\\max} = ?" }], [L.A, L.B], GRAPH),
    },
    {
      caption: "אחרי ההתנגשות שניהם עומדים. כמה תנע יש למערכת אז? ומה זה אומר על התנע של B ושל C רגע לפני?",
      panel: panel([...givenC, { heb: "האנרגיה הקינטית של שניהם מיד אחרי ההתנגשות היא אפס." }], [{ heb: "המהירות של C לפני ההתנגשות:", tex: "V_C = ?" }], [L.B, L.C]),
    },
    {
      to: (m) => m.events.stick,
      caption: "בסעיף הקודם התנעים של B ושל C בדיוק ביטלו זה את זה. עכשיו C מגיע לאט יותר. של מי התנע גדול יותר?",
      panel: panel([...givenC, { heb: "המהירות של C קטנה מזו שמצאתם בסעיף ד1." }], [{ heb: "לאיזה כיוון ינועו B ו-C אחרי שנדבקו?" }], [L.B, L.C]),
    },
  ],
};
