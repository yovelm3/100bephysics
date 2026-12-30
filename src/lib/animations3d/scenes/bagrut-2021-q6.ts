import { spec as base } from "../../animations/q/bagrut-2021-q6";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact } from "./_kit";

/**
 * 2021 q6 in 3D (batch 8): an imaginary tower on the Earth's equator, seen from above the equator's plane (the north
 * pole toward the viewer, so the Earth turns counterclockwise). Jacob stands on the tower 3200 km above the surface.
 * The verified model (`base.formula()`) is the tennis ball that he throws into a circular orbit at that height (ד). The
 * tower turns with the Earth, once a day, as in 2D; Jacob turns with it. In א and ב the Earth does not turn (the question
 * says so): still pictures. The Earth and every radius are to one scale (k = 10⁻⁶); the tower is drawn to 55 000 km, far
 * beyond any point a part asks about, so its length gives nothing away.
 * Rule 2 (space): Jacob and the ball are drawn far larger than they are.
 * Arrows: the force of the floor is asked (ב), and the Earth's pull at 3200 km is the same number: both have a fixed
 * length. א asks the force diagram and ג compares the floor's force: no forces there. The ball's speed would give
 * its period away (ד): a fixed length; Jacob's velocity in ג too. Text never moves: no labels on moving bodies (the given
 * rows say which is which), the badges and the names stand still.
 */
const k = 1e-6, RE = 6.37e6, r = RE + 3.2e6, DAY = 86400, TOP = RE + 5.5e7;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** The tower's angle at time t: one turn a day, counterclockwise, from π (as in 2D); fixed in א and ב. */
export const towerAngle = (t: number, part: number) => Math.PI + (part <= 1 ? 0 : (2 * Math.PI * t) / DAY);
/** Jacob on the tower, 3200 km above the surface. */
export const jacobAt = (t: number, part: number): V3 => { const a = towerAngle(t, part); return P(r * Math.cos(a), r * Math.sin(a)); };
export { r };
const MARK = 0.45, BALL = 0.4;

const given: Row3[] = [
  { heb: "מגדל גבוה מאוד על קו המשווה. הכוח שהכובד הפעיל על יעקב לפני שטיפס:", tex: "700\\,\\text{N}" },
  { heb: "יעקב (הסימן הצהוב על המגדל) בגובה", tex: "3200\\,\\text{km}", then: "מעל פני כדור הארץ." },
];
const givenA: Row3[] = [...given, { heb: "בסעיפים א–ב כדור הארץ אינו מסתובב סביב צירו." }];
const givenC: Row3[] = [...given, { heb: "מעכשיו כדור הארץ מסתובב סביב צירו, והמגדל איתו." }];
const givenD: Row3[] = [...givenC, { heb: "יעקב זורק כדור טניס (הכדור הירוק), שמקיף את כדור הארץ במסלול מעגלי בגובה", tex: "3200\\,\\text{km}", then: "." }];
const givenE: Row3[] = [...givenC, { heb: "יעקב ממשיך לטפס עד הגובה שבו הרצפה מפסיקה לדחוף אותו." }];
const LEG = {
  w: { tone: "weight", tex: "\\vec F_G", heb: "כוח המשיכה של כדור הארץ על יעקב (האורך לא מראה את הגודל)" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח של רצפת המגדל על יעקב (האורך לא מראה את הגודל)" } as Legend3,
  vj: { tone: "vel", tex: "\\vec v", heb: "המהירות של יעקב (האורך לא מראה את הגודל)" } as Legend3,
  vb: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });

/** Around Jacob's height, from above: the Earth, Jacob and the ball's orbit fill the picture. */
const NEAR: Scene3D["views"] = {
  flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.9 * r * k, 2.9 * r * k] },
  persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.9 * r * k, 2.9 * r * k] },
  flatLabel: "מבט מלמעלה (2D)",
};
/** The whole tower (ה). */
const FAR: Scene3D["views"] = {
  flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.2 * TOP * k, 2.2 * TOP * k] },
  persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.2 * TOP * k, 2.2 * TOP * k] },
  flatLabel: "מבט מלמעלה (2D)",
};

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: NEAR,
  allowNumbers: ["700", "3200"],
  setting: () => [],
  frame: (m, t, part) => {
    const a = towerAngle(t, part), u: V3 = [Math.cos(a), 0, -Math.sin(a)], len = TOP - RE;
    const J = jacobAt(t, part), inward: V3 = [-u[0], 0, -u[2]], along: V3 = [-Math.sin(a), 0, -Math.cos(a)];
    const items: Item[] = compact([
      // the Earth turns with the tower that stands on it (owner, 2026-12-30: like the carousel's floor)
      { kind: "planet", id: "earth", r: RE * k, spin: a - Math.PI },
      { kind: "box", id: "tower", at: P(((RE + TOP) / 2) * Math.cos(a), ((RE + TOP) / 2) * Math.sin(a)), size: [len * k, 0.25, 0.25], rotY: a, tone: "line", look: "steel" },
      { kind: "box", id: "jacob", at: J, size: [MARK, MARK, MARK], rotY: a, tone: "paint" },
      part === 1 && asked("w", J, inward, 3.4, undefined, "weight"),
      part === 1 && asked("N", J, u, 3.4, undefined, "contact"),
      part === 2 && asked("vj", J, along, 3.4, undefined, "vel"),
    ]);
    if (part === 3) {
      const b = m.state(t).b, c = P(b.x, b.y), l = Math.hypot(b.vx, b.vy);
      items.push(
        { kind: "ring", id: "orbit", center: [0, 0, 0], r: r * k, normal: "y", tone: "ask", dashed: true },
        { kind: "sphere", id: "ball", at: c, r: BALL, tone: "paint2", look: "ball" },
        asked("vb", c, [b.vx / l, 0, -b.vy / l], 2.2, undefined, "vel"),
      );
    }
    const BADGE = part === 4 ? P(0, 0.9 * TOP) : P(0, 1.3 * r);
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות על יעקב, ומי מפעיל אותם?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1) items.push(ask("ask", BADGE, "N = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "N\\;?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "T = ?", [0, 0]));
    if (part === 4) items.push(ask("ask", BADGE, "h = ?", [0, 0]));
    if (part <= 1) items.push({ kind: "label", id: "nJ", at: J, label: { heb: "יעקב", tone: "data" }, offsetPx: [0, 18] });
    items.push({ kind: "label", id: "nE", at: P(0, -RE), label: { heb: "כדור הארץ", tone: "data" }, offsetPx: [0, 16] });
    return items;
  },
  parts: [
    {
      still: 0, follow: false,
      caption: "גם רחוק מאוד מכדור הארץ, יעקב עדיין נמשך אליו. ומי נוגע ביעקב? לכל כוח חשבו מי מפעיל אותו.",
      panel: panel(givenA, [{ heb: "תרשים הכוחות על יעקב בנקודה הזאת, עם השם של כל כוח ומי מפעיל אותו." }], []),
    },
    {
      still: 0, follow: false,
      caption: "בלי סיבוב, יעקב במנוחה. כוח המשיכה קטן ככל שמתרחקים: פי כמה גדל המרחק ממרכז כדור הארץ, לעומת פני השטח?",
      panel: panel(givenA, [{ heb: "גודל הכוח שרצפת המגדל מפעילה על יעקב בנקודה הזאת:", tex: "N = ?" }], [LEG.w, LEG.N]),
    },
    {
      follow: false,
      caption: "עכשיו יעקב נע במעגל עם המגדל, ולכן צריך כוח שקול אל המרכז. מי מהכוחות צריך \"לנצח\", ומה זה אומר על הרצפה?",
      panel: panel(givenC, [{ heb: "הכוח של הרצפה על יעקב כשכדור הארץ מסתובב: קטן מהכוח בסעיף ב, שווה לו או גדול ממנו?" }], [LEG.vj]),
    },
    {
      follow: false,
      caption: "הכדור מקיף לבד, בלי מגדל: רק כוח המשיכה מחזיק אותו במעגל. זהירות: הרדיוס נמדד ממרכז כדור הארץ.",
      panel: panel(givenD, [{ heb: "זמן המחזור של כדור הטניס:", tex: "T = ?" }], [LEG.vb]),
    },
    {
      follow: false, views: FAR,
      caption: "הרצפה מפסיקה לדחוף כשכוח המשיכה לבדו מספיק לסיבוב של יעקב, פעם ביום. איפה עוד ראיתם זמן מחזור של יממה?",
      panel: panel(givenE, [{ heb: "הגובה מעל פני כדור הארץ שבו הרצפה כבר לא דוחפת את יעקב:", tex: "h = ?" }], []),
    },
  ],
};
