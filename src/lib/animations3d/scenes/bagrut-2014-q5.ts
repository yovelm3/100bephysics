import { spec as base } from "../../animations/q/bagrut-2014-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, exact, heb } from "./_kit";

/**
 * 2014 q5 in 3D (batch 6): Mars and its two moons, seen from above their orbits. Phobos moves on its circular orbit
 * (T = 0.3189 days, r = 9.377·10⁶ m) exactly as the verified model says (`base.formula()`); Deimos (T = 1.262 days) on
 * its own circle, at the radius that Kepler's third law gives (as in the 2D spec), at its own pace. Mars and both
 * orbits are to the same scale (Mars drawn with a radius of 3.4·10⁶ m, as in the 2D spec); the moons are drawn far
 * larger than they are (rule 2, space).
 * The plane of the orbits is (x, −z) for the model's (x, y), so seen from above the moons go counterclockwise.
 * Arrows: Phobos's velocity is in proportion (its speed is not asked). Deimos's orbit radius is asked (א1): its circle is
 * dashed and orange in that part, with no number. ג and ד (a spacecraft hovering 20 m above the surface, hit by a
 * meteoroid) happen far below the size of anything in this picture, and outside the orbit model: still pictures with
 * the question's data in the side panel, never an invented motion.
 * Text never moves: the arrow carries no label (the legend names it), the moons' names stand still, and every badge
 * stands still.
 */
const k = 1e-6, R = 3.4e6, rP = 9.377e6, TP = 0.3189 * 86400, TD = 1.262 * 86400;
export const rD = rP * Math.cbrt((TD / TP) ** 2);
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** Deimos at time t: on its circle, counterclockwise from the +x axis, one lap in TD. */
export const deimosAt = (t: number): V3 => { const a = (2 * Math.PI * t) / TD; return P(rD * Math.cos(a), rD * Math.sin(a)); };
const MOON = 0.7;

const given: Row3[] = [
  { heb: "זמן המחזור של פובוס סביב מאדים:", tex: "T_P = 0.3189" , then: "יממות" },
  { heb: "רדיוס המסלול של פובוס:", tex: "r_P = 9.377 \\times 10^6\\,\\text{m}" },
  { heb: "זמן המחזור של דימוס:", tex: "T_D = 1.262", then: "יממות" },
];
const givenB: Row3[] = [...given, { heb: "מאדים כדורי, והצפיפות שלו אחידה." }];
const givenC: Row3[] = [
  { heb: "חללית שמסתה", tex: "53\\,\\text{kg}", then: "מרחפת במקום מעל נקודה על פני מאדים," },
  { heb: "בגובה", tex: "20\\,\\text{m}", then: ". מאדים לא מסתובב סביב הציר שלו." },
  { heb: "מטאורואיד שמסתו", tex: "1.3\\,\\text{kg}", then: "נע במקביל לקרקע במהירות קבועה" },
  { tex: "12.5\\,\\text{m/s}", then: ", פוגע בחללית ונכנס לתוכה. מרגע ההתנגשות המנועים כבויים." },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של פובוס" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  // Phobos's 2.1 km/s → 2.5 units
  scale: { vel: 0.0012 },
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.3 * rD * k, 2.3 * rD * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.3 * rD * k, 2.3 * rD * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [
    { kind: "planet", id: "mars", r: R * k, spin: 0, look: "mars" },
    { kind: "ring", id: "orbitP", center: [0, 0, 0], r: rP * k, normal: "y", tone: "line", dashed: true },
    { kind: "ring", id: "orbitD", center: [0, 0, 0], r: rD * k, normal: "y", tone: "line", dashed: true },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, ph = P(b.x, b.y), dm = deimosAt(t);
    const items: Item[] = compact([
      // א1 asks the radius of Deimos's orbit: the same ring, in orange, just over the plain one
      part === 0 && { kind: "ring", id: "orbitDask", center: [0, 0, 0], r: rD * k * 1.004, normal: "y", tone: "ask", dashed: true },
      { kind: "sphere", id: "phobos", at: ph, r: MOON, tone: "body", look: "ball" },
      { kind: "sphere", id: "deimos", at: dm, r: MOON * 0.8, tone: "body", look: "ball" },
      exact(scene, "v", ph, [b.vx, 0, -b.vy], "vel", "vel"),
      { kind: "label", id: "nP", at: P(0, rP), label: heb("המסלול של פובוס", "data"), offsetPx: [0, -16] },
      { kind: "label", id: "nD", at: P(0, rD), label: heb("המסלול של דימוס", "data"), offsetPx: [0, -16] },
    ]);
    const BADGE = P(-rD * 0.75, rD * 0.85);
    const Q: [string, boolean][] = [
      ["r_D = ?", false],
      ["אפשר לחשב רק מזמן המחזור?", true],
      ["M = ?", false],
      ["V = ?", false],
      ["t = ?", false],
    ];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "שני הירחים מקיפים את אותו כוכב לכת, ולכן חוק קפלר השלישי קושר בין זמני המחזור לבין רדיוסי המסלולים שלהם.",
      panel: panel(given, [{ heb: "רדיוס המסלול של דימוס (אפשר להזניח את ההשפעה של הירחים זה על זה):", tex: "r_D = ?" }]),
    },
    {
      caption: "חוק קפלר השלישי משווה בין גופים שמקיפים את אותו מרכז. הירח שלנו מקיף את כדור הארץ, לא את מאדים. מה חסר?",
      panel: panel(given, [{ heb: "זמן המחזור של הירח שלנו:", tex: "27.3", then: "יממות. אפשר לחשב ממנו את רדיוס המסלול שלו?" }]),
    },
    {
      caption: "מה שמחזיק את פובוס במעגל הוא כוח המשיכה של מאדים. את הכוח הזה משווים לכוח הצנטריפטלי, ומוצאים את המסה.",
      panel: panel(givenB, [{ heb: "מסת מאדים, לפי נתוני השאלה בלבד:", tex: "M = ?" }]),
    },
    {
      still: 0,
      caption: "ההתנגשות קורה ליד פני מאדים, והיא קטנה מכדי להיראות בציור של המסלולים. המטאורואיד נכנס לחללית, והם ממשיכים כגוף אחד. מה נשמר?",
      note: "החללית והמטאורואיד קטנים מאוד לעומת מאדים והמסלולים, ולכן הם לא מצוירים כאן. כל הנתונים שלהם בלוח שבצד.",
      panel: panel(givenC, [{ heb: "גודל המהירות של הגוף המשותף מיד אחרי ההתנגשות:", tex: "V = ?" }], []),
    },
    {
      still: 0,
      caption: "אחרי ההתנגשות הגוף המשותף נע אופקית, והכבידה של מאדים מושכת אותו למטה. זו זריקה אופקית, אבל עם תאוצת הנפילה של מאדים.",
      note: "החללית והמטאורואיד קטנים מאוד לעומת מאדים והמסלולים, ולכן הם לא מצוירים כאן. כל הנתונים שלהם בלוח שבצד.",
      panel: panel([...givenC, ...givenB.slice(3)], [{ heb: "כמה זמן אחרי ההתנגשות הגוף המשותף פוגע בקרקע?", tex: "t = ?" }], []),
    },
  ],
};
