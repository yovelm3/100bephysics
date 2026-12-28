import { spec as base } from "../../animations/q/bagrut-2022-q6";
import type { Item, Legend3, Panel3, Pick3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, measure } from "./_kit";

/**
 * 2022 q6 in 3D (batch 8): two landers around the Moon, seen from above their orbits. The verified model
 * (`base.formula()`) is lander 2 on its circle 260 km above the Moon (r₂ = 2.0·10⁶ m); lander 1 goes round its own circle,
 * r₁ = r₂·(10/9)^{2/3}, with T₁ = (10/9)·T₂, from the angle 0.8 (as in 2D): nine laps of lander 1 take as long as ten of
 * lander 2. The Moon and both orbits are to one scale (k = 10⁻⁶); the landers are drawn far larger (rule 2, space).
 * א is about the rocket on its way from the Earth to the Moon: outside the model, a still picture with the true radii
 * of the Earth and the Moon and the distance between them drawn shorter (the question's sketch gives no number for it;
 * said in a note). ה (lander 1 stopping for a moment above O) is outside the model too: a still picture, with the
 * question's four options in the side panel.
 * Arrows: lander 2's acceleration is asked (ג), and its speed would give it away: both have a fixed length, only in ג.
 * ב asks the ratio of the radii: no arrows; ד asks which law makes the two pulls equal: no arrows either.
 * Text never moves: no labels on moving bodies (the given rows name the landers by their colors), badges stand still.
 */
const k = 1e-6, G = 6.67e-11, MM = 7.35e22, RM = 1.74e6, RE = 6.37e6, r2 = RM + 2.6e5, gm = G * MM;
const T2 = 2 * Math.PI * Math.sqrt(r2 ** 3 / gm), r1 = r2 * (10 / 9) ** (2 / 3), T1 = (10 / 9) * T2;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** Lander 1 at time t: on its circle, counterclockwise from the angle 0.8 (as in 2D). */
export const lander1At = (t: number): V3 => { const a = 0.8 + (2 * Math.PI * t) / T1; return P(r1 * Math.cos(a), r1 * Math.sin(a)); };
export { r1, r2 };
const LANDER = 0.09;
/** א: the Earth's center, drawn 20 000 km from the Moon's (schematic), and the rocket on the line between them. */
const EARTH_X = -20e6, ROCKET_X = -5.6e6;

const given: Row3[] = [{ heb: "חללית עם שתי נחתות משוגרת מכדור הארץ לעבר הירח." }];
const givenB: Row3[] = [
  { heb: "כוח המשיכה של כדור הארץ זניח לעומת זה של הירח." },
  { heb: "נחתת 1 (הצהובה) במסלול מעגלי ברדיוס", tex: "r_1", then: ", נחתת 2 (הירוקה) ברדיוס" },
  { tex: "r_2", then: ". בזמן שנחתת 1 משלימה תשעה סיבובים, נחתת 2 משלימה עשרה." },
];
const givenC: Row3[] = [...givenB, { heb: "נחתת 2 בגובה", tex: "h = 260\\,\\text{km}", then: "מעל פני הירח." }];
const givenD: Row3[] = [...givenB, { heb: "בנוסחת הכבידה העולמית המסות של שני הגופים מופיעות באופן סימטרי." }];
const givenE: Row3[] = [
  { heb: "בנחיתה, נחתת 1 נעה ישר לעבר פני הירח ונעצרת לרגע בנקודה", tex: "O", then: "מעליהם." },
  { heb: "המנוע פולט סילון גז. בתרשימים א–ג הסילון בכיוונים שונים, ובתרשים ד המנוע כבוי." },
];
const L = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של נחתת 2 (האורך לא מראה את הגודל)" } as Legend3,
  a: { tone: "acc", tex: "\\vec a", heb: "התאוצה של נחתת 2 (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [], picks?: Pick3[]): Panel3 => ({ given: gv, asked: q, legend, ...(picks ? { picks } : {}) });
/** ה: the question's four pictures, the lander over O and its gas jet (none in ד). */
const PICK = (title: string, jet?: [[number, number], [number, number]]): Pick3 => ({
  title, guides: [[10, 15, 90, 15]], dots: [{ at: [50, 55] }, { at: [50, 15], tex: "O" }], ...(jet ? { arrows: [{ from: jet[0], to: jet[1] }] } : {}),
});
const PICKS: Pick3[] = [
  PICK("תרשים א", [[50, 63], [50, 90]]),
  PICK("תרשים ב", [[50, 47], [50, 24]]),
  PICK("תרשים ג", [[58, 55], [86, 55]]),
  PICK("תרשים ד"),
];

const VIEW = (span: number): Scene3D["views"] => ({
  flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [span, span] },
  persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [span, span] },
  flatLabel: "מבט מלמעלה (2D)",
});
const ROUTE: Scene3D["views"] = {
  flat: { target: P(-9.5e6, 0), dir: [0, 1, 0.002], span: [32, 16] },
  persp: { target: P(-9.5e6, 0), dir: [0, 1, 0.3], span: [32, 16] },
  flatLabel: "מבט מלמעלה (2D)",
};

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: VIEW(2.9 * r1 * k),
  allowNumbers: ["260"],
  setting: () => [{ kind: "planet", id: "moon", r: RM * k, spin: 0, look: "moon" }],
  frame: (m, t, part) => {
    const items: Item[] = [];
    if (part === 0) {
      items.push(
        { kind: "planet", id: "earth", r: RE * k, spin: 0, at: P(EARTH_X, 0) },
        { kind: "sphere", id: "rocket", at: P(ROCKET_X, 0), r: 0.35, tone: "b2", look: "station", dir: [1, 0, 0] },
        { kind: "label", id: "nEarth", at: P(EARTH_X, -RE), label: { heb: "כדור הארץ", tone: "data" }, offsetPx: [0, 16] },
        { kind: "label", id: "nMoon", at: P(0, -RM), label: { heb: "הירח", tone: "data" }, offsetPx: [0, 16] },
        ...measure("x", P(EARTH_X, 2.4e6), P(ROCKET_X, 2.4e6), "x = ?", [0, -14]),
      );
      return items;
    }
    if (part === 4) {
      // ה: lander 1 above O, at rest for a moment (outside the model)
      items.push(
        { kind: "sphere", id: "lander1", at: P(0, RM * 1.35), r: LANDER, tone: "paint", look: "ball" },
        { kind: "line", id: "down", pts: [P(0, RM * 1.35), P(0, RM)], tone: "line", dashed: true },
        { kind: "label", id: "nO", at: P(0, RM), label: { tex: "O", tone: "data" }, offsetPx: [14, 8] },
        { kind: "label", id: "ask", at: P(0, RM * 1.62), label: { heb: "לאן צריך לפלוט את הגז?", tone: "ask" }, offsetPx: [0, 0] },
      );
      return items;
    }
    const b = m.state(t).b, c = P(b.x, b.y), l = Math.hypot(b.vx, b.vy), rr = Math.hypot(b.x, b.y);
    items.push(...compact([
      { kind: "ring", id: "orbit1", center: [0, 0, 0], r: r1 * k, normal: "y", tone: part === 1 ? "ask" : "line", dashed: true },
      { kind: "ring", id: "orbit2", center: [0, 0, 0], r: r2 * k, normal: "y", tone: part === 1 ? "ask" : "line", dashed: true },
      { kind: "sphere", id: "lander1", at: lander1At(t), r: LANDER, tone: "paint", look: "ball" },
      { kind: "sphere", id: "lander2", at: c, r: LANDER, tone: "paint2", look: "ball" },
      part === 2 && asked("v", c, [b.vx / l, 0, -b.vy / l], 0.9, undefined, "vel"),
      part === 2 && asked("a", c, [-b.x / rr, 0, b.y / rr], 0.9, undefined, "acc"),
      part === 3 && { kind: "line", id: "join", pts: [[0, 0, 0], c], tone: "line", dashed: true },
    ]));
    const BADGE = P(0, 1.3 * r1);
    if (part === 1) items.push(ask("ask", BADGE, "\\dfrac{r_1}{r_2} = ?", [0, 0]));
    if (part === 2) items.push(ask("ask", BADGE, "a = ?", [0, 0]));
    if (part === 3) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "איזה חוק של ניוטון?", tone: "ask" }, offsetPx: [0, 0] });
    items.push({ kind: "label", id: "nMoon", at: P(0, -RM), label: { heb: "הירח", tone: "data" }, offsetPx: [0, 16] });
    return items;
  },
  parts: [
    {
      still: 0, follow: false, views: ROUTE,
      caption: "כדור הארץ מושך את הטיל אחורה, והירח מושך קדימה. איפה שתי המשיכות שוות? זכרו שהמסות שונות מאוד, וגם המרחקים.",
      note: "המרחק בין כדור הארץ לירח מקוצר בציור. הרדיוסים שלהם אמיתיים. את הנתונים תמצאו בדפי הנוסחאות.",
      panel: panel(given, [{ heb: "באיזה מרחק ממרכז כדור הארץ שני כוחות המשיכה על הטיל שווים בגודלם?", tex: "x = ?" }]),
    },
    {
      follow: false,
      caption: "שתי נחתות מקיפות את אותו ירח. מה קושר בין זמן מחזור לרדיוס? כתבו את היחס בין זמני המחזור לפי מספר הסיבובים.",
      panel: panel(givenB, [{ heb: "היחס בין רדיוסי המסלולים:", tex: "\\dfrac{r_1}{r_2} = ?" }]),
    },
    {
      follow: false,
      caption: "המהירות של נחתת 2 קבועה בגודלה, אבל הכיוון שלה משתנה כל הזמן. האם זה אומר שיש תאוצה? זהירות: הרדיוס נמדד ממרכז הירח.",
      panel: panel(givenC, [{ heb: "האם יש לנחתת 2 תאוצה? אם כן, מה גודלה:", tex: "a = ?" }], [L.v, L.a]),
    },
    {
      follow: false,
      caption: "הירח מושך את הנחתת, והנחתת מושכת את הירח. מה אומר החוק שעוסק בזוגות של כוחות בין שני גופים?",
      panel: panel(givenD, [{ heb: "שם החוק של ניוטון שמתאים לסימטריה הזאת, והקשר בינו לבין נוסחת הכבידה." }]),
    },
    {
      still: 0, follow: false, views: VIEW(1.4 * RM * k * 2.2),
      caption: "כדי לעצור, הנחתת צריכה כוח שקול נגד כיוון התנועה שלה. גז שנפלט לכיוון אחד דוחף את הנחתת לכיוון ההפוך.",
      note: "ההנפשה לא מראה את הנחיתה. התרשימים מהשאלה בלוח שבצד.",
      panel: panel(givenE, [{ heb: "באיזה מהתרשימים א–ד מתואר מצב שמאפשר עצירה רגעית ב-", tex: "O", then: "?" }], [], PICKS),
    },
  ],
};
