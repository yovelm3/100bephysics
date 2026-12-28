import { spec as base } from "../../animations/q/bagrut-2023-q6";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb } from "./_kit";

/**
 * 2023 q6 in 3D (batch 7): the red dwarf Trappist-1 and its three nearest planets b, c and d on circles, seen from above.
 * Planet b moves on its circle (r_b = 1.73·10⁹ m) exactly as the verified model says (`base.formula()`); c and d on their
 * own circles at their own pace, with the radius and the periods that Kepler's third law gives (as in the 2D spec:
 * T_c = T_b·(r_c/r_b)^{3/2}, r_d = r_b·(T_d/T_b)^{2/3}, from the angles 1.1 and 2.3). The star and the three orbits are to
 * one scale (k = 10⁻⁸, the star's radius 0.08·10⁹ m as in the model); the planets are drawn far larger than they are
 * (rule 2, space). The plane of the orbits is (x, −z) for the model's (x, y), so seen from above they go counterclockwise.
 * Arrows: ב asks whether the speed grows with the distance, so b's velocity has a fixed length in every part; ג1 asks the
 * acceleration of b: fixed, toward the star, only in ג1. א asks c's period and d's radius (orange rings, no number);
 * ד and ה ask about the star (the badge on it). ה is about two spacecraft (one around the Sun): a still picture with
 * the question's data in the panel. Text never moves: no labels on the arrows, the names stand on the orbits.
 */
const k = 1e-8, RS = 0.08e9, DAY = 86400, rb = 1.73e9, rc = 2.36e9, Tb = 1.51 * DAY, Td = 4.05 * DAY;
const rd = rb * (Td / Tb) ** (2 / 3), Tc = Tb * (rc / rb) ** 1.5;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** Planets c and d at time t, on their circles (as in 2D). */
export const planetAt = (which: "c" | "d", t: number): V3 => {
  const [r, T, a0] = which === "c" ? [rc, Tc, 1.1] : [rd, Td, 2.3];
  const a = a0 + (2 * Math.PI * t) / T;
  return P(r * Math.cos(a), r * Math.sin(a));
};
export { rb, rc, rd };
const PL = 0.9;

// the question's table (the missing values stay empty: they are the answer of א)
const TABLE: Row3 = { table: { rows: [
  { head: "", cells: ["b", "c", "d"] },
  { head: "r\\,(10^{9}\\,\\text{m})", cells: ["1.73", "2.36", ""] },
  { head: "T\\,(\\text{days})", cells: ["1.51", "", "4.05"] },
] } };
const given: Row3[] = [
  { heb: "כוכבי לכת מקיפים את הכוכב הננסי Trappist-1 במסלולים מעגליים." },
  { heb: "ההשפעה של כוכבי הלכת זה על זה זניחה." },
  TABLE,
];
const givenE: Row3[] = [
  ...given,
  { heb: "שתי חלליות באותה מסה", tex: "m_s", then: ": I סביב השמש שלנו, II סביב Trappist-1." },
  { heb: "המסלולים מעגליים, ובאותו רדיוס." },
];
const LEG_V: Legend3 = { tone: "vel", tex: "\\vec V", heb: "המהירות של b (האורך לא מראה את הגודל)" };
const LEG_G: Legend3 = { tone: "ask", tex: "\\vec g_b", heb: "התאוצה של b אל הכוכב (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG_V]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.3 * rd * k, 2.3 * rd * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.3 * rd * k, 2.3 * rd * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  allowNumbers: ["1.73", "2.36", "1.51", "4.05", "9", "10", "1"],
  setting: () => [
    { kind: "planet", id: "star", r: RS * k * 2.5, spin: 0, look: "star" },
    { kind: "ring", id: "orbitB", center: [0, 0, 0], r: rb * k, normal: "y", tone: "line", dashed: true },
    { kind: "ring", id: "orbitC", center: [0, 0, 0], r: rc * k, normal: "y", tone: "line", dashed: true },
    { kind: "ring", id: "orbitD", center: [0, 0, 0], r: rd * k, normal: "y", tone: "line", dashed: true },
    { kind: "label", id: "nS", at: P(0, -RS * 3), label: { tex: "\\text{Trappist-1}", tone: "data" }, offsetPx: [0, 16] },
    // the names stand on the orbits, on the right, where the circles are far apart
    { kind: "label", id: "nB", at: P(rb, 0), label: { tex: "b", tone: "data" }, offsetPx: [10, 0] },
    { kind: "label", id: "nC", at: P(rc, 0), label: { tex: "c", tone: "data" }, offsetPx: [10, 0] },
    { kind: "label", id: "nD", at: P(rd, 0), label: { tex: "d", tone: "data" }, offsetPx: [10, 0] },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, pb = P(b.x, b.y), r = Math.hypot(b.x, b.y);
    const items: Item[] = compact([
      { kind: "sphere", id: "pb", at: pb, r: PL, tone: "body", look: "ball" },
      { kind: "sphere", id: "pc", at: planetAt("c", t), r: PL, tone: "b2", look: "ball" },
      { kind: "sphere", id: "pd", at: planetAt("d", t), r: PL, tone: "b2", look: "ball" },
      part !== 2 && part !== 4 && part !== 5 && asked("v", pb, [b.vx, 0, -b.vy], 3.6, undefined, "vel"),
      part === 2 && asked("g", pb, [-b.x / r, 0, b.y / r], 3.6, undefined, "ask"),
      part === 0 && { kind: "ring", id: "orbitCask", center: [0, 0, 0], r: rc * k * 1.004, normal: "y", tone: "ask", dashed: true },
      part === 0 && { kind: "ring", id: "orbitDask", center: [0, 0, 0], r: rd * k * 1.004, normal: "y", tone: "ask", dashed: true },
    ]);
    const BADGE = P(-rd * 0.78, rd * 0.9);
    if (part === 0) items.push(ask("ask", BADGE, "T_c = ?,\\ r_d = ?", [0, 0]));
    if (part === 1) items.push({ kind: "label", id: "ask", at: BADGE, label: heb("רחוק יותר, מהר יותר?", "ask"), offsetPx: [0, 0] });
    if (part === 2) items.push(ask("ask", BADGE, "g_b = ?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "W = mg_b\\;?", [0, 0]));
    if (part === 4) items.push(ask("ask", P(0, RS * 3), "M = ?", [0, -18]));
    if (part === 5) items.push(ask("ask", BADGE, "\\dfrac{\\Delta E_I}{\\Delta E_{II}} = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "שלושה כוכבי לכת סביב אותו כוכב. יש חוק שקושר בין רדיוס המסלול לזמן המחזור, והוא נכון לכל אחד מהם. מה ידוע לכם על b?",
      panel: panel(given, [{ heb: "הערכים החסרים בטבלה: זמן המחזור של c, ורדיוס המסלול של d." }]),
    },
    {
      caption: "הסתכלו מי מסיים הקפה ראשון. אבל מהירות היא דרך חלקי זמן: כוכב רחוק עובר מסלול ארוך יותר. מי מנצח?",
      panel: panel(given, [{ heb: "איתן טוען: ככל שכוכב הלכת רחוק יותר, מהירותו גדולה יותר. האם הוא צודק?" }]),
    },
    {
      caption: "b נע במעגל, ולכן יש לו תאוצה אל המרכז. אפשר לבטא אותה רק בעזרת מה שרואים במסלול: הרדיוס וזמן ההקפה.",
      panel: panel(given, [{ heb: "בטאו את התאוצה של b שגורם Trappist-1, בעזרת", tex: "r", then: "," }, { tex: "T", then: "וקבועים בסיסיים." }], [LEG_G]),
    },
    {
      caption: "משקל של גוף על כוכב לכת נקבע מהכבידה של כוכב הלכת עצמו. מי מושך גוף שעומד על b, ומי מושך את b כולו?",
      panel: panel(given, [{ heb: "האם המשקל של גוף שמסתו", tex: "m", then: "על פני b הוא" }, { tex: "mg_b", then: "?" }]),
    },
    {
      caption: "הכבידה של הכוכב היא הכוח הצנטריפטלי על b. מהנתונים של b בטבלה אפשר להגיע עד למסה של הכוכב.",
      panel: panel(given, [{ heb: "המסה של הכוכב Trappist-1:", tex: "M = ?" }], []),
    },
    {
      still: 0,
      caption: "כדי להימלט צריך להגיע לאנרגיה כוללת אפס. באותו רדיוס, ממה תלויה האנרגיה של חללית במסלול? השוו את המסה של השמש לזו שמצאתם.",
      note: "השמש והחלליות לא מצוירות כאן. הנתונים שלהן בלוח שבצד.",
      panel: panel(givenE, [{ heb: "היחס בין תוספות האנרגיה:", tex: "\\dfrac{\\Delta E_I}{\\Delta E_{II}} = ?" }], []),
    },
  ],
};
