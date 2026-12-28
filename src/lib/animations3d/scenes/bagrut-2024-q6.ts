import { spec as base } from "../../animations/q/bagrut-2024-q6";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb } from "./_kit";

/**
 * 2024 q6 in 3D (batch 7): Uranus and two of its moons, Miranda (r_M = 13·10⁷ m) and Ariel (r_A = 19·10⁷ m), seen from
 * above their orbits. Miranda moves on its circle exactly as the verified model says (`base.formula()`); Ariel on its
 * own circle at its own pace, with the period that Kepler's third law gives (as in the 2D spec: T_A = T_M·(r_A/r_M)^{3/2},
 * starting at the same angle 0.8π). Uranus and both orbits are to one scale (k = 10⁻⁷, Uranus's radius 26.1·10⁶ m, as in
 * the data sheet); the moons are drawn far larger than they are (rule 2, space).
 * The plane of the orbits is (x, −z) for the model's (x, y), so seen from above the moons go counterclockwise.
 * Arrows: Miranda's speed would give its period away (ג), so its velocity has a fixed length; its radial acceleration is
 * asked (ב), fixed too, toward the center, only in ב. ה is about two satellites around the Earth on the same radii: the
 * same picture, still, with the question's data in the side panel (no invented Earth orbit).
 * Text never moves: the arrows carry no labels (the legend names them), the names of the moons stand on their orbits
 * (not on the moons), and every badge stands still.
 */
const k = 1e-7, R = 26.1e6, rM = 13e7, rA = 19e7, gm = 6.67e-11 * 86.98e24;
const TM = 2 * Math.PI * Math.sqrt(rM ** 3 / gm), TA = TM * (rA / rM) ** 1.5;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** Ariel at time t: on its circle, counterclockwise from the angle 0.8π, one lap in T_A (as in 2D). */
export const arielAt = (t: number): V3 => { const a = 0.8 * Math.PI + (2 * Math.PI * t) / TA; return P(rA * Math.cos(a), rA * Math.sin(a)); };
export { rA, rM };
const MOON = 1.1;

const given: Row3[] = [
  { heb: "אורנוס: הנתונים בדפי הנוסחאות והנתונים." },
  { heb: "מירנדה:", tex: "r_M = 13 \\times 10^{7}\\,\\text{m}", then: ", זמן מחזור" },
  { tex: "T_M" },
  { heb: "אריאל:", tex: "r_A = 19 \\times 10^{7}\\,\\text{m}", then: ", זמן מחזור" },
  { tex: "T_A" },
  { heb: "המסלולים מעגליים." },
];
const givenE: Row3[] = [...given,
  { heb: "לוויין א סביב כדור הארץ: מסלול מעגלי ברדיוס של מירנדה." },
  { heb: "לוויין ב סביב כדור הארץ: מסלול מעגלי ברדיוס של אריאל." },
];
const LEG_V: Legend3 = { tone: "vel", tex: "\\vec V", heb: "המהירות של מירנדה (האורך לא מראה את הגודל)" };
const LEG_A: Legend3 = { tone: "ask", tex: "\\vec a_R", heb: "התאוצה הרדיאלית של מירנדה (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [LEG_V]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.3 * rA * k, 2.3 * rA * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.3 * rA * k, 2.3 * rA * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  allowNumbers: ["13", "19", "7"],
  setting: () => [
    { kind: "planet", id: "uranus", r: R * k, spin: 0, look: "uranus" },
    { kind: "ring", id: "orbitM", center: [0, 0, 0], r: rM * k, normal: "y", tone: "line", dashed: true },
    { kind: "ring", id: "orbitA", center: [0, 0, 0], r: rA * k, normal: "y", tone: "line", dashed: true },
    { kind: "label", id: "nU", at: P(0, -R * 1.05), label: heb("אורנוס", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nM", at: P(0, -rM), label: heb("המסלול של מירנדה", "data"), offsetPx: [0, 16] },
    { kind: "label", id: "nA", at: P(0, -rA), label: heb("המסלול של אריאל", "data"), offsetPx: [0, 16] },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, mi = P(b.x, b.y), ar = arielAt(t), r = Math.hypot(b.x, b.y);
    const items: Item[] = compact([
      { kind: "sphere", id: "miranda", at: mi, r: MOON, tone: "body", look: "ball" },
      { kind: "sphere", id: "ariel", at: ar, r: MOON, tone: "body", look: "ball" },
      part !== 0 && asked("v", mi, [b.vx, 0, -b.vy], 4.5, undefined, "vel"),
      part === 1 && asked("aR", mi, [-b.x / r, 0, b.y / r], 4.5, undefined, "ask"),
      // ג asks Miranda's period, ד the ratio of the periods: the orbit (or both orbits) in orange, with no number
      (part === 2 || part === 3) && { kind: "ring", id: "orbitMask", center: [0, 0, 0], r: rM * k * 1.004, normal: "y", tone: "ask", dashed: true },
      part === 3 && { kind: "ring", id: "orbitAask", center: [0, 0, 0], r: rA * k * 1.004, normal: "y", tone: "ask", dashed: true },
    ]);
    const BADGE = P(-rA * 0.78, rA * 0.86);
    const Q: [string, boolean][] = [
      ["g = ?", false],
      ["a_R = ?", false],
      ["T_M = ?", false],
      ["\\dfrac{T_A}{T_M} = ?", false],
      ["סביב כדור הארץ: היחס שווה או שונה?", true],
    ];
    const [q, hebrew] = Q[part];
    // א asks the free-fall acceleration on Uranus's surface: the badge sits on the planet itself
    if (part === 0) items.push(ask("ask", P(0, R), q, [0, -18]));
    else items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "על פני השטח של אורנוס, כוח הכבידה שלו הוא כל מה שמושך גוף למטה. את המסה והרדיוס שלו תמצאו בדפי הנתונים.",
      panel: panel(given, [{ heb: "גודל תאוצת הנפילה החופשית על פני אורנוס:", tex: "g = ?" }], []),
    },
    {
      caption: "מירנדה נעה במעגל, ולכן יש לה תאוצה אל המרכז. מי מפעיל את הכוח שגורם לה? חשבו על המרחק שלה ממרכז אורנוס, לא על פני השטח.",
      panel: panel(given, [{ heb: "גודל התאוצה הרדיאלית של מירנדה:", tex: "a_R = ?" }], [LEG_V, LEG_A]),
    },
    {
      caption: "הקפה אחת שלמה של המסלול המסומן. אפשר לקשור אותה לתאוצה שמצאתם בסעיף הקודם.",
      panel: panel(given, [{ heb: "זמן המחזור של מירנדה:", tex: "T_M = ?" }]),
    },
    {
      caption: "שני הירחים מקיפים את אותו כוכב לכת. מה קושר בין זמני המחזור שלהם לבין רדיוסי המסלולים? שימו לב מי מסיים הקפה ראשון.",
      panel: panel(given, [{ heb: "היחס בין זמני המחזור:", tex: "\\dfrac{T_A}{T_M} = ?" }]),
    },
    {
      still: 0,
      caption: "באותם שני רדיוסים, אבל סביב כוכב אחר. האם היחס בין זמני המחזור תלוי במסה של הגוף שבמרכז, או רק ביחס בין הרדיוסים?",
      note: "כדור הארץ והלוויינים לא מצוירים כאן. הנתונים שלהם בלוח שבצד.",
      panel: panel(givenE, [{ heb: "היחס בין זמן המחזור של לוויין ב לזה של לוויין א:", tex: "\\dfrac{T_B}{T_A}", then: "— שווה ליחס שבסעיף ד או שונה ממנו?" }]),
    },
  ],
};
