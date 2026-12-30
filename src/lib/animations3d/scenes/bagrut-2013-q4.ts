import { spec as base } from "../../animations/q/bagrut-2013-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, heb } from "./_kit";

/**
 * 2013 q4 in 3D (batch 6): a tennis ball moving up at 5 m/s is hit horizontally by a racket, on a court. Every place is
 * the verified model's (`base.formula()`): the ball rises, the hit (drawn as an instant, at t = 0.3 s of the model)
 * gives it the impulse of the question's force graph (about 2 N·s on 0.06 kg), and it flies on under gravity.
 * Rule 2 (documented enlargement): the ball is drawn 60 cm across (about nine times life size), the player 2.3 m tall and the racket larger too, so they show on a phone;
 * its middle is the model's point. The racket stands at the place of the hit, its strings facing the ball.
 * Arrows: the speed after the hit is asked (ג), so the velocity has a fixed length in every part. ד1 to ד3 (a ball that
 * hits the floor at 12 m/s and comes back up at 12 m/s) are outside the model: a still picture of the question's data
 * only, the ball before and after the bounce, with the two given velocities in proportion (equal lengths). Text never
 * moves: the arrows carry no labels (the legend names them), and every badge stands still.
 */
const k = 1, BALL = 0.3, MAN = 2.3;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
const M0 = base.formula(), HIT = M0.state(M0.events.hit).b;
/** The ball's middle: the model's point. */
export const ballAt = (x: number, y: number): V3 => P(x, y);

/** The question's force graph (from its figure: the force of the racket on the ball against the time). */
const FORCE: [number, number][] = [[0, 0], [0.3, 7], [0.6, 29], [0.9, 64], [1.05, 88], [1.2, 195], [1.35, 368], [1.5, 564], [1.65, 742], [1.8, 872], [1.95, 949], [2.1, 986], [2.25, 998], [2.4, 1000], [2.55, 1000], [2.7, 999], [2.85, 991], [3, 965], [3.15, 903], [3.3, 791], [3.45, 628], [3.6, 433], [3.75, 247], [3.9, 111], [4.05, 72], [4.2, 51], [4.35, 34], [4.5, 20], [4.65, 10], [4.8, 3], [4.95, 0], [5, 0]];
const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{ms})", max: 5.5, ticks: [1, 2, 3, 4, 5] },
  y: { label: "F\\,(\\text{N})", min: 0, max: 1250, ticks: [200, 400, 600, 800, 1000, 1200] },
  lines: [{ pts: FORCE, tone: "force", name: "הכוח של המחבט" }],
  title: "הגרף בשאלה:",
};
const given: Row3[] = [
  { heb: "הגרף: הכוח שהמחבט מפעיל על הכדור כפונקציה של הזמן, בחבטה אחת." },
  { heb: "מסת הכדור:", tex: "m = 0.06\\,\\text{kg}" },
];
const givenC: Row3[] = [...given, { heb: "החבטה אופקית, כשהכדור נע כלפי מעלה במהירות", tex: "V = 5\\,\\text{m/s}" }];
const givenD: Row3[] = [
  { heb: "כדור טניס פוגע ברצפה במהירות אנכית", tex: "V_1 = 12\\,\\text{m/s}" },
  { heb: "וחוזר כלפי מעלה במהירות אנכית", tex: "V_2 = 12\\,\\text{m/s}" },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של הכדור (האורך לא מראה את הגודל)" }];
const LEG_D: Legend3[] = [{ tone: "vel", tex: "\\vec V_1,\\ \\vec V_2", heb: "המהירות לפני הפגיעה ברצפה ואחריה" }];
const panel = (gv: Row3[], q: Row3[], legend = LEG): Panel3 => ({ given: gv, asked: q, legend, graph: GRAPH });
const BOUNCE = 0.3;
/** The racket at the place of the hit: its strings just touch the ball. */
const RACKET = P(HIT.x - BALL - 0.03, HIT.y);

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "stadium" },
  base,
  k,
  // ד: 12 m/s → 1.2 units
  scale: { vel: 0.1 },
  axis: { dir: [1, 0, 0] },
  unframed: ["post0", "post1"],
  // the numbers printed on the axes of the question's force graph
  allowNumbers: ["1", "2", "3", "4", "5", "200", "400", "600", "800", "1000", "1200"],
  views: {
    flat: { target: P(5, 3.4), dir: [0, 0, 1], span: [12, 7] },
    persp: { target: P(5, 3.4), dir: [0.12, 0.08, 1], span: [12, 7] },
  },
  setting: () => [
    { kind: "ground", id: "court", y: 0, center: [5, -1], size: [70, 40], rough: true, look: "pitch" },
    // the net, in the middle of the court
    ...[-3.2, 3.2].map((z, i): Item => ({ kind: "box", id: `post${i}`, at: P(8, 0.6, z), size: [0.08, 1.2, 0.08], tone: "soft", look: "steel" })),
    { kind: "net", id: "net", corners: [P(8, 0.1, -3.2), P(8, 0.1, 3.2), P(8, 1.1, 3.2), P(8, 1.1, -3.2)], cell: 0.16 },
  ],
  frame: (m, t, part) => {
    if (part >= 3) {
      // ד: the question's bounce only (outside the model): the ball just before and just after it meets the floor
      const before = P(4.4, BALL + 0.05), after = P(5.6, BALL + 0.05);
      const BADGE = P(5, 1.55);
      return [
        { kind: "sphere", id: "before", at: before, r: BALL, tone: "body", look: "ball", opacity: 0.45 },
        { kind: "sphere", id: "after", at: after, r: BALL, tone: "body", look: "ball" },
        // the tip just above the ball (top at 0.35): at 1.5 the head ended inside the ball and the downward direction was hidden (QA 2026-12-26)
        exact(scene, "V1", P(4.4, 2 * BALL + 1.35), [0, -12, 0], "vel", "vel"),
        exact(scene, "V2", P(5.6, 2 * BALL + 0.12), [0, 12, 0], "vel", "vel"),
        { kind: "label", id: "nB", at: before, label: heb("לפני", "data"), offsetPx: [0, 52] },
        { kind: "label", id: "nA", at: after, label: heb("אחרי", "data"), offsetPx: [0, 52] },
        { kind: "label", id: "ask", at: BADGE, label: heb(`היגד ${part - 2}: נכון או לא נכון?`, "ask"), offsetPx: [0, 0] },
      ];
    }
    const b = m.state(t).b, c = ballAt(b.x, b.y), after = t >= m.events.hit - 1e-9;
    const items: Item[] = compact([
      { kind: "sphere", id: "ball", at: c, r: BALL, tone: "paint", look: "ball" },
      // the racket at the place of the hit: its frame faces the ball, its handle goes down and back
      { kind: "ring", id: "racket", center: RACKET, r: 0.36, normal: "x", tone: "text" },
      { kind: "box", id: "strings", at: RACKET, size: [0.02, 0.62, 0.62], tone: "soft", opacity: 0.35 },
      { kind: "box", id: "handle", at: P(RACKET[0] - 0.07, HIT.y - 0.62), size: [0.06, 0.56, 0.06], rotZ: -0.22, tone: "text", look: "steel" },
      { kind: "actor", id: "player", at: P(RACKET[0] - 0.62, 0, 0), facing: 1, height: MAN * k, pose: "reach", hands: [P(RACKET[0] - 0.13, HIT.y - 0.84, -0.03), P(RACKET[0] - 0.11, HIT.y - 0.74, 0.03)], character: "thrower" },
      Math.hypot(b.vx, b.vy) > 1e-6 && asked("v", c, [b.vx, b.vy, 0], 1.5, undefined, "vel"),
    ]);
    const BADGE = P(6, 6.2);
    const Q: [string, boolean][] = [
      ["\\frac{\\Delta \\vec p}{\\Delta t} = m\\vec a\\ ?", true],
      ["\\Delta p = ?", true],
      ["V = ?,\\quad \\theta = ?", after],
    ];
    const [q, show] = Q[part];
    if (show) items.push(ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "תנע הוא מסה כפול מהירות. אם המסה לא משתנה, מה משתנה כשהתנע משתנה? חשבו מה מחלקים במה.",
      panel: panel([{ heb: "ניוטון ניסח את החוק השני בעזרת התנע:", tex: "\\vec p = m\\vec V" }], [{ heb: "הראו שכשהמסה קבועה:", tex: "\\frac{\\Delta\\vec p}{\\Delta t} = m\\vec a" }]),
    },
    {
      caption: "השינוי בתנע שווה למתקף, והמתקף הוא השטח שמתחת לגרף הכוח. איך מעריכים שטח של צורה כזאת?",
      panel: panel(given, [{ heb: "גודל השינוי בתנע של הכדור בחבטה, בקירוב:", tex: "\\Delta p = ?" }]),
    },
    {
      caption: "החבטה אופקית, ולכן היא משנה רק את הרכיב האופקי של המהירות. הרכיב האנכי נשאר כמו שהיה. איך מרכיבים את שניהם?",
      panel: panel(givenC, [{ heb: "מהירות הכדור מיד אחרי החבטה, גודל וכיוון:", tex: "V = ?,\\quad \\theta = ?" }]),
    },
    {
      still: BOUNCE,
      caption: "הכדור הפך כיוון. אם התנע של הכדור השתנה, מי הפעיל עליו את הכוח? ומה החוק השלישי אומר על מי שהפעיל אותו?",
      panel: { given: givenD, asked: [{ heb: "היגד 1: התנע של הכדור והתנע של כדור הארץ השתנו. נכון או לא נכון?" }], legend: LEG_D },
    },
    {
      still: BOUNCE,
      caption: "במערכת של הכדור וכדור הארץ התנע הכולל נשמר. אם לכדור נוסף תנע כלפי מעלה, מה קרה לכדור הארץ?",
      panel: { given: givenD, asked: [{ heb: "היגד 2: התנע של הכדור השתנה, ואילו התנע של כדור הארץ לא השתנה כלל. נכון או לא נכון?" }], legend: LEG_D },
    },
    {
      still: BOUNCE,
      caption: "תנע הוא וקטור, ולכן הכיוון חשוב. אנרגיה קינטית תלויה רק בגודל המהירות. מה קרה לכל אחד מהם בהקפצה?",
      panel: { given: givenD, asked: [{ heb: "היגד 3: התנע והאנרגיה הקינטית של הכדור השתנו. נכון או לא נכון?" }], legend: LEG_D },
    },
  ],
};
