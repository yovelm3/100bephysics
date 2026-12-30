import { spec as base } from "../../animations/q/bagrut-2010-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb } from "./_kit";

/**
 * 2010 q5 in 3D (batch 10): a spacecraft going round the Sun on the Earth's own orbit, seen from above. Its place is the
 * verified model's (`base.formula()`: a circle of 1.5·10¹¹ m, one year a turn). The Earth goes round on the same circle
 * at the same pace, a third of a turn ahead (the question's sketch), so both always keep the same distance.
 * Rule 2 (space): the Sun, the Earth and the spacecraft are drawn far larger than they are. Eris (ב, ד) is some 67 times farther
 * than the Earth: its orbit is drawn much nearer (2.2 times), as in the question's own sketch, and the note says so; it
 * stands still there (its turn takes centuries).
 * Arrows: the velocities have a fixed length, equal for both (א1: the question says they are equal). ג and ד ask an
 * energy: no arrow. Text never moves.
 */
const k = 1e-10, r = 1.5e11, YEAR = 365 * 86400, PH = (2 * Math.PI) / 3, RE = 2.2 * r;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
export const earthAt = (t: number): V3 => P(r * Math.cos((2 * Math.PI * t) / YEAR + PH), r * Math.sin((2 * Math.PI * t) / YEAR + PH));
const ERIS = P(RE * Math.cos(-0.5), RE * Math.sin(-0.5));

const given: Row3[] = [
  { heb: "חללית נעה סביב השמש במסלול של כדור הארץ." },
  { heb: "מסת השמש:", tex: "1.99 \\times 10^{30}\\,\\text{kg}" },
  { heb: "רדיוס המסלול:", tex: "1.5 \\times 10^{11}\\,\\text{m}", then: ". בשנה" }, { tex: "365", then: "יממות." },
];
const givenE: Row3[] = [...given, { heb: "המרחק של אריס מהשמש:", tex: "1.01 \\times 10^{10}\\,\\text{km}" }];
const givenM: Row3[] = [...given, { heb: "מסת החללית:", tex: "800\\,\\text{kg}" }];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של החללית ושל כדור הארץ (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [V]): Panel3 => ({ given: gv, asked: q, legend });
const NOTE = "אריס רחוק הרבה יותר: המסלול שלו מצויר קרוב כדי שייכנס לתמונה. השמש, כדור הארץ והחללית מוגדלים.";

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [40, 40] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [40, 40] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  framed: ["erisOrbit"],
  setting: () => [
    { kind: "planet", id: "sun", r: 1.75, spin: 0, look: "sun" },
    { kind: "ring", id: "orbit", center: [0, 0, 0], r: r * k, normal: "y", tone: "line", dashed: true },
    { kind: "label", id: "nSun", at: P(0, -2.4e10), label: heb("השמש", "data"), offsetPx: [0, 12] },
  ],
  frame: (m, t, part) => {
    const b = m.state(t).b, c = P(b.x, b.y), E = earthAt(t), a = (2 * Math.PI * t) / YEAR + PH, eris = part === 2 || part === 4;
    const items: Item[] = compact([
      { kind: "planet", id: "earth", r: eris ? 1.4 : 1.1, spin: 0, at: E },
      { kind: "sphere", id: "craft", at: c, r: eris ? 2.1 : 1.6, tone: "body", look: "apollo", dir: [b.vx, 0, -b.vy] },
      part <= 1 && asked("v", c, [b.vx, 0, -b.vy], 4.2, undefined, "vel"),
      part <= 1 && asked("vE", E, [-Math.sin(a), 0, -Math.cos(a)], 4.2, undefined, "vel"),
      eris && { kind: "ring", id: "erisOrbit", center: [0, 0, 0], r: RE * k, normal: "y", tone: part === 2 ? "ask" : "soft", dashed: true },
      eris && { kind: "sphere", id: "eris", at: ERIS, r: 1.3, tone: "body", look: "ball" },
      eris && { kind: "label", id: "nEris", at: ERIS, label: heb("אריס", "data"), offsetPx: [0, 26] },
    ]);
    const BADGE = P(0, (eris ? RE : r) * 1.2);
    items.push(ask("ask", BADGE, ["v = v_E\\;?", "v = ?", "T_{\\text{Eris}} = ?", "E_0 = ?", "E\\;?\\;E_0"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "החללית וכדור הארץ באותו מסלול, והמרחק ביניהם לא משתנה. מה קובע את המהירות במסלול סביב השמש? האם המסה של מי שנע חשובה?",
      note: "השמש, כדור הארץ והחללית מוגדלים בציור.",
      panel: panel(given, [{ heb: "למה המהירות של החללית שווה למהירות של כדור הארץ סביב השמש?" }]),
    },
    {
      caption: "הקפה שלמה לוקחת לחללית בדיוק שנה, כמו לכדור הארץ. כמה ארוך המסלול, וכמה שניות יש בשנה?",
      note: "השמש, כדור הארץ והחללית מוגדלים בציור.",
      panel: panel(given, [{ heb: "המהירות של החללית:", tex: "v = ?" }]),
    },
    {
      note: NOTE,
      caption: "אריס וכדור הארץ מקיפים את אותה שמש. החוק השלישי של קפלר משווה ביניהם. שימו לב שהמרחק של אריס נתון בקילומטרים.",
      panel: panel(givenE, [{ heb: "זמן המחזור של אריס, בשנים." }], []),
    },
    {
      note: "השמש, כדור הארץ והחללית מוגדלים בציור.",
      caption: "כדי לצאת ממערכת השמש החללית צריכה להגיע רחוק מאוד, ולא נדרש שתישאר לה מהירות. מה האנרגיה הכוללת אז? ומה היא עכשיו?",
      panel: panel(givenM, [{ heb: "האנרגיה המזערית שצריך להוסיף כדי לעזוב את מערכת השמש:", tex: "E_0 = ?" }], []),
    },
    {
      note: `${NOTE} גם הדרך של החללית אל אריס לא מצוירת.`,
      caption: "אריס רחוק מאוד, אבל הוא עדיין במערכת השמש. האם צריך להשתחרר לגמרי מהשמש כדי להגיע אליו?",
      panel: panel([...givenM, givenE[givenE.length - 1]], [{ heb: "האנרגיה המזערית עד אריס: גדולה מ-", tex: "E_0", then: ", קטנה ממנה או שווה לה?" }], []),
    },
  ],
};
