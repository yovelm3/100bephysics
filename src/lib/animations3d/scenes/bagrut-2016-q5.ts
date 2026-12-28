import { spec as base } from "../../animations/q/bagrut-2016-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb } from "./_kit";

/**
 * 2016 q5 in 3D (batch 5): an imaginary planet that does not turn, seen from above (the plane of the orbit). Tim sits
 * in a shuttle on a circular orbit with its engine off; Jim sits in a rover on the surface. Every place is the verified
 * model's (`base.formula()`): the shuttle at the model's (x, y) (world x and −z), the planet's radius the one the data
 * give (ג), the orbit as in the 2D spec. The rover goes round the equator at the question's V = 1.25·10⁴ m/s (ב, ג;
 * the 2D spec's own angle π/2 + V·t/R), and stands still where the part is not about its drive.
 * The planet is grey rock (`look: "moon"`), never the Earth. Documented enlargement (rule 2): the shuttle and the rover
 * are drawn far larger than to scale (space); the rover stands on the planet's rim.
 * Arrows: no speed is given for the shuttle and ה asks about its acceleration, so no acceleration is drawn and both
 * velocities have the exact direction and a fixed length. Text never moves: the bodies carry no labels (the side panel
 * says who is where), and every badge stands still.
 */
const k = 1e-6, R = 1.5318627450980391e7, V = 1.25e4, ROVER = 1.9, ROVER_LEN = 3.3, SHIP = 1.8;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** The rover on the equator: its angle (the 2D spec's), on the rim, a little out so it stands on the surface. */
export const roverAngle = (t: number, drives: boolean) => Math.PI / 2 + (drives ? (t * V) / R : 0);
export const roverAt = (a: number): V3 => { const r = R * k + ROVER / 2; return [r * Math.cos(a), 0, -r * Math.sin(a)]; };

const given: Row3[] = [
  { heb: "כוכב לכת שלא מסתובב סביב הציר שלו." },
  { heb: "טים במעבורת על מסלול מעגלי, עם מנוע כבוי. ג'ים ברכב חלל על פני הכוכב." },
  { heb: "לשני האסטרונאוטים אותה מסה:", tex: "m = 100\\,\\text{kg}" },
];
const givenB: Row3[] = [...given, { heb: "ברכב עומד מד המשקל מראה", tex: "2000\\,\\text{N}", then: "וככל שג'ים נוסע מהר יותר לאורך קו המשווה, המד מראה פחות." }];
const givenC: Row3[] = [...givenB, { heb: "במהירות", tex: "V = 1.25\\times10^4\\,\\text{m/s}", then: "המד מראה" }, { tex: "980\\,\\text{N}" }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של המעבורת ושל הרכב (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[]): Panel3 => ({ given: gv, asked: q, legend: LEG });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.9 * 1.25 * R * k, 2.9 * 1.25 * R * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.12], span: [2.8 * 1.25 * R * k, 2.8 * 1.25 * R * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: (m) => {
    const r = Math.hypot(m.state(0).b.x, m.state(0).b.y);
    return [
      { kind: "planet", id: "planet", r: R * k, spin: 0, look: "moon" },
      { kind: "ring", id: "orbit", center: [0, 0, 0], r: r * k, normal: "y", tone: "line", dashed: true },
    ];
  },
  frame: (m, t, part) => {
    const b = m.state(t).b, ship = P(b.x, b.y), sl = Math.hypot(b.vx, b.vy);
    const drives = part === 1 || part === 2, a = roverAngle(t, drives), rv = roverAt(a);
    const items: Item[] = compact([
      { kind: "sphere", id: "shuttle", at: ship, r: SHIP, tone: "body", look: "shuttle", dir: [b.vx / sl, 0, -b.vy / sl] },
      { kind: "box", id: "rover", at: rv, size: [ROVER, ROVER * 0.9, ROVER_LEN], rotY: a, tone: "b2", look: "rover" },
      asked("vS", ship, [b.vx, 0, -b.vy], 6, undefined, "vel"),
      drives && asked("vR", rv, [-Math.sin(a), 0, -Math.cos(a)], 6, undefined, "vel"),
    ]);
    const BADGE = P(-1.35 * R, 1.5 * R);
    const Q: [string, boolean][] = [["על מי הכיסא דוחף יותר?", true], ["למה המד מראה פחות?", true], ["R = ?", false], ["M = ?", false], ["a \\;?\\; g^*", false]];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "שניהם נמשכים אל הכוכב. אבל רק אחד מהם צריך שהכיסא יחזיק אותו נגד הכובד. מה עושה המעבורת כל הזמן, עם המנוע כבוי?",
      panel: panel(given, [{ heb: "על מי הכיסא מפעיל כוח גדול יותר, על טים או על ג'ים? בלי חישוב." }]),
    },
    {
      continuous: true,
      caption: "כשהרכב נוסע במעגל לאורך קו המשווה, צריך כוח שקול אל מרכז הכוכב. הכובד לא משתנה. מה צריך לקרות לכוח שהמד דוחף בו?",
      panel: panel(givenB, [{ heb: "הסבירו למה המד מראה פחות כשג'ים נוסע מהר יותר." }]),
    },
    {
      continuous: true,
      caption: "שתי מדידות: ברכב עומד המד מראה את הכובד, ובנסיעה פחות. ההפרש הוא הכוח הצנטרי. מה עוד צריך כדי למצוא את הרדיוס?",
      panel: panel(givenC, [{ heb: "הרדיוס של כוכב הלכת:", tex: "R = ?" }]),
    },
    {
      continuous: true,
      caption: "ברכב העומד המד מראה את כוח הכובד על ג'ים על פני הכוכב. כתבו אותו לפי חוק הכבידה, ואת הרדיוס כבר מצאתם.",
      panel: panel(givenC, [{ heb: "המסה של כוכב הלכת:", tex: "M = ?" }]),
    },
    {
      continuous: true,
      caption: "על המעבורת פועל רק כוח הכבידה. מה זה אומר על התאוצה שלה, בהשוואה לתאוצת הכובד בגובה שבו היא נמצאת?",
      panel: panel(given, [{ heb: "איזה היגד נכון:", tex: "a > g^*,\\ a = g^*,\\ a < g^*" }]),
    },
  ],
};
