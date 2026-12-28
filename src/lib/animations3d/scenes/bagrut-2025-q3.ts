import { spec as base } from "../../animations/q/bagrut-2025-q3";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, exact, tex } from "./_kit";

/**
 * 2025 q3 in 3D (batch 3): a 0.2 kg ball tied to a turning vertical rod by two strings: A from the rod's top, at 37° to
 * the rod, and B, horizontal, tied 30 cm lower (T_B = 3 N). The ball goes around a horizontal circle of radius
 * 0.3·tan 37°; every place is the verified model's (`base.formula()`, the rate the solution finds). The circle's plane
 * (x, z) is the floor's; the rod is the y axis, its top 0.5 m above a motor base on a lab bench. The camera is level and
 * from the front, raised just a little (within rule 1) so the circle reads as a flat ellipse.
 * Real size: the ball is 5 cm across (the question gives none).
 * Arrows: א asks to draw the forces, so none there. The weight (2 N) and T_B (3 N) are data, in exact proportion; T_A
 * is asked (ב), so it has a fixed length, orange where it is asked; the string that a part asks about flashes (A in ב
 * and ו, B in ה). The frequency is asked (ג), so the velocity has the exact direction and a fixed length. Text never
 * moves: the arrows carry no labels (the legend names them), the strings' names, the 37° and the 30 cm stand at the
 * rod, every badge has a fixed place.
 */
const k = 1, m = 0.2, g = 10, th = (37 * Math.PI) / 180, d = 0.3, TB = 3;
export const TOP = 0.5, R_BALL = 0.025;
const r = d * Math.tan(th), Y = TOP - d;
/** The ball's center: the model's place on the circle (x, z), at the height of string B. */
export const ballAt = (x: number, y: number): V3 => [x, Y, -y];
const TA_TIE: V3 = [0, TOP, 0], TB_TIE: V3 = [0, Y, 0];
const unit = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };

const given: Row3[] = [
  { heb: "מסת הכדור:", tex: "m = 0.2\\,\\text{kg}" },
  { heb: "חוט A קשור לראש המוט, בזווית של 37° למוט." },
  { heb: "חוט B אופקי, קשור 30 ס\"מ מתחת לחוט A. המתיחות בו:", tex: "T_B = 3\\,\\text{N}" },
];
const LEG = {
  w: { tone: "weight", tex: "m\\vec g", heb: "כוח הכובד" } as Legend3,
  TB: { tone: "contact", tex: "\\vec T_B", heb: "המתיחות בחוט B" } as Legend3,
  TA: { tone: "contact", tex: "\\vec T_A", heb: "המתיחות בחוט A (האורך לא מראה את הגודל)" } as Legend3,
  TAask: { tone: "ask", tex: "\\vec T_A", heb: "המתיחות בחוט A (מה ששואלים; האורך לא מראה את הגודל)" } as Legend3,
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (q: Row3[], legend: Legend3[]): Panel3 => ({ given, asked: q, legend });
/** Per part: which forces, whether the velocity shows, and which string flashes. */
const SHOW: { forces: boolean; v: boolean; flash?: "A" | "B"; askTA?: boolean }[] = [
  { forces: false, v: false },
  { forces: true, v: false, flash: "A", askTA: true },
  { forces: true, v: true },
  { forces: false, v: true },
  { forces: true, v: false, flash: "B" },
  { forces: true, v: true, flash: "A", askTA: true },
];

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 3 N → 0.12 m: the known forces in proportion
  scale: { force: 0.04 },
  views: {
    flat: { target: [0, 0.3, 0], dir: [0, 0, 1], span: [0.75, 0.6] },
    persp: { target: [0, 0.3, 0], dir: [0.1, 0.115, 1], span: [0.75, 0.6] },
  },
  unframed: ["leg0", "leg1", "leg2", "leg3"],
  allowNumbers: ["37", "30"],
  setting: () => [
    { kind: "ground", id: "floor", y: -0.75, center: [0, 0], size: [5, 3], rough: false },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i): Item => ({ kind: "box", id: `leg${i}`, at: [x * 0.4, -0.395, z * 0.25], size: [0.05, 0.71, 0.05], tone: "soft", look: "wood" })),
    { kind: "box", id: "bench", at: [0, -0.02, 0], size: [0.9, 0.04, 0.6], tone: "soft", look: "wood" },
    { kind: "box", id: "motor", at: [0, 0.04, 0], size: [0.14, 0.08, 0.14], tone: "soft", look: "steel" },
    { kind: "box", id: "rod", at: [0, (0.08 + TOP + 0.02) / 2, 0], size: [0.018, TOP + 0.02 - 0.08, 0.018], tone: "soft", look: "steel" },
    { kind: "label", id: "nA", at: TA_TIE, label: tex("A", "data"), offsetPx: [-16, -8] },
    { kind: "label", id: "nB", at: TB_TIE, label: tex("B", "data"), offsetPx: [-16, 10] },
    { kind: "label", id: "ang", at: [0, TOP - 0.06, 0], label: tex("37^\\circ", "data"), offsetPx: [-26, 0] },
    { kind: "dim", id: "d", from: [-0.05, Y, 0.02], to: [-0.05, TOP, 0.02], text: "30\\,\\text{cm}", tone: "data" },
  ],
  frame: (mm, t, part) => {
    const b = mm.state(t).b, c = ballAt(b.x, b.y), sh = SHOW[part];
    const vel = unit([b.vx, 0, -b.vy]);
    const items: Item[] = compact([
      // the ball's path: a faint circle around the rod (only the path's own circle)
      { kind: "ring", id: "path", center: [0, Y, 0], r, normal: "y", tone: "line", dashed: true },
      { kind: "line", id: "strA", pts: [TA_TIE, c], tone: sh.flash === "A" ? "force" : "soft", width: 2, pulse: sh.flash === "A" },
      { kind: "line", id: "strB", pts: [TB_TIE, c], tone: sh.flash === "B" ? "force" : "soft", width: 2, pulse: sh.flash === "B" },
      { kind: "sphere", id: "ball", at: c, r: R_BALL, tone: "body", look: "ball" },
      sh.forces && exact(scene, "w", c, [0, -m * g, 0], "force", "weight"),
      sh.forces && exact(scene, "TB", c, mul3(unit([-c[0], 0, -c[2]]), TB), "force", "contact"),
      (sh.forces || part === 3) && asked("TA", c, unit([-c[0], TOP - Y, -c[2]]), 0.13, undefined, sh.askTA ? "ask" : "contact"),
      sh.v && asked("v", c, vel, 0.12, undefined, "vel"),
    ]);
    const BADGE: V3 = [0.26, 0.48, 0];
    items.push(ask("ask", BADGE, ["\\Sigma \\vec F\\;?", "T_A = ?", "f = ?", "W_{T_A}\\;?", "f\\;?", "T_A\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "רק שני החוטים נוגעים בכדור, וכל חוט יכול רק למשוך לאורכו. ועוד כוח אחד פועל תמיד. שימו לב לכיוון של כל חוט.",
      panel: panel([{ heb: "תרשים הכוחות על הכדור בזמן התנועה המעגלית" }], []),
    },
    {
      continuous: true,
      caption: "הכדור לא עולה ולא יורד, אז בציר האנכי הכוחות מתאזנים. איזה חוט יכול להחזיק את הכדור למעלה? רק זה שיש לו רכיב אנכי.",
      panel: panel([{ heb: "המתיחות בחוט A:", tex: "T_A = ?" }], [LEG.w, LEG.TB, LEG.TAask]),
    },
    {
      continuous: true,
      caption: "בציר הרדיאלי, אל המוט, שני חוטים מושכים פנימה. הסכום שלהם הוא הכוח הרדיאלי. מה הרדיוס של המעגל? הוא לא 30 ס\"מ.",
      panel: panel([{ heb: "תדירות הסיבוב:", tex: "f = ?" }], [LEG.w, LEG.TB, LEG.TA, LEG.v]),
    },
    {
      continuous: true,
      caption: "עבודה נעשית רק כשיש לכוח רכיב לאורך התנועה. השוו את הכיוון של חוט A לכיוון של חץ המהירות לאורך כל רבע הסיבוב.",
      panel: panel([{ heb: "האם המתיחות", tex: "T_A", then: "מבצעת עבודה ברבע מעגל?" }], [LEG.TA, LEG.v]),
    },
    {
      continuous: true,
      caption: "בלי חוט B, רק הרכיב האופקי של חוט A נשאר לכוח הרדיאלי. הזווית לא משתנה, אז האם הרכיב הזה גדל? ואיך הכוח הרדיאלי קשור לתדירות?",
      panel: panel([{ heb: "כדי ש-", tex: "T_B = 0", then: ": להגדיל את התדירות, להקטין או לא לשנות?" }], [LEG.w, LEG.TB, LEG.TA]),
    },
    {
      continuous: true,
      caption: "הסתכלו שוב על הציר האנכי: מה מחזיק את הכדור, ומה מושך אותו למטה? האם הסיבוב המהיר משנה משהו בציר הזה?",
      panel: panel([{ heb: "אחרי הגדלת התדירות: האם גודל", tex: "T_A", then: "השתנה?" }], [LEG.w, LEG.TB, LEG.TAask, LEG.v]),
    },
  ],
};
function mul3(v: V3, s: number): V3 { return [v[0] * s, v[1] * s, v[2] * s]; }
