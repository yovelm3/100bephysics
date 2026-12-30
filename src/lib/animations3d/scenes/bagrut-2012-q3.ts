import { spec as base } from "../../animations/q/bagrut-2012-q3";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, impact, measure, meetNote, moving, tex, trail } from "./_kit";

/**
 * 2012 q3 in 3D (batch 10), in a lab: a smooth track AB on a table, level at the table's edge B; a small ball shot down it
 * flies off and lands x away. The verified model (`base.formula()`) starts as the ball leaves B, for launches from
 * h = 0, 0.5 and 1 m; its point is the bottom of the ball. The launch itself is shown by a see-through ball at A with its
 * V₀ arrow (the model has no motion on the track). א, ג, ד: from 1 m; ב: from 1 m and from 0.5 m together.
 * ה: from 0.5 m, with a second ball let go at the table's height 1.5 m away at the same moment. Its height is the first
 * ball's own height at every moment (both fall from H with no vertical speed), and the part ends as the balls touch.
 * Real sizes: a 10 cm ball beside a table whose height is the model's H (asked in ג: an orange measure, no number).
 * Arrows: V₀ is asked (ד): fixed length. The flight's velocity grows with the speed (`moving`). Text never moves.
 */
const k = 1, R = 0.05, XT = -1.25;
const MODEL = base.formula(), H = MODEL.state(0)["h10.b"].y, X2 = 1.5;
/** The ball's middle: the model's point is its bottom. */
export const ballAt = (x: number, y: number): V3 => [x, y + R, 0];
/** The track's shape for a launch height h: level at B, steeper toward A. */
const TOP_H = 1.15, LEN = 1.15;
const trackX = (h: number) => -LEN * Math.sqrt(h / TOP_H);
const onTrack = (x: number): V3 => [x, H + TOP_H * (x / LEN) ** 2, 0];
/** ה: the balls touch when their middles are two radii apart. */
export const T_MEET = (X2 - 2 * R) / MODEL.state(0)["h5.b"].vx;

const GRAPH: Graph3 = {
  title: "הגרף שבשאלה", cursor: false,
  x: { label: "h\\,(\\text{m})", max: 2.5, ticks: [0.5, 1, 1.5, 2] }, y: { label: "x^2\\,(\\text{m}^2)", min: 0, max: 12, ticks: [2, 4, 6, 8, 10] },
  lines: [{ pts: [[0, 1], [2, 11]], tone: "data" }],
};
const given: Row3[] = [
  { heb: "מסילה חלקה AB על שולחן בגובה", tex: "H", then: ". הקצה B אופקי." },
  { heb: "הכדור נורה מגובה", tex: "h", then: "מעל השולחן, במהירות" }, { tex: "V_0", then: "שגודלה תמיד אותו דבר." },
];
const givenE: Row3[] = [...given.slice(0, 1), { heb: "הכדור הראשון נורה מגובה", tex: "h = 0.5\\,\\text{m}" }, { heb: "ברגע שהוא עוזב את B משחררים ממנוחה כדור שני, מגובה", tex: "H" }, { heb: "ובמרחק אופקי", tex: "1.5\\,\\text{m}" }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V_0", heb: "מהירות הירייה ב-A (האורך לא מראה את הגודל)" }, { tone: "vel", tex: "\\vec v", heb: "המהירות באוויר, גדלה עם הנפילה" }];
const panel = (gv: Row3[], q: Row3[], graph = true): Panel3 => ({ given: gv, asked: q, legend: LEG, ...(graph ? { graph: GRAPH } : {}) });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0.6, 1.2, 0], dir: [0, 0, 1], span: [4, 2.6] },
    persp: { target: [0.6, 1.2, 0], dir: [0.1, 0.05, 1], span: [4, 2.6] },
  },
  allowNumbers: ["2", "6", "8", "10"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0.6, 0], size: [8, 5], rough: false },
    { kind: "box", id: "top", at: [XT / 2, H - 0.045, 0], size: [-XT, 0.05, 0.6], tone: "soft", look: "wood" },
    ...[[XT + 0.06, 0.25], [XT + 0.06, -0.25], [-0.06, 0.25], [-0.06, -0.25]].map(([x, z], i): Item => ({ kind: "box", id: `leg${i}`, at: [x, (H - 0.07) / 2, z], size: [0.05, H - 0.07, 0.05], tone: "soft", look: "wood" })),
    { kind: "track", id: "track", pts: Array.from({ length: 25 }, (_, i) => onTrack(-LEN + (LEN * i) / 24)), width: 0.14, smooth: true, floorY: H - 0.02 },
    { kind: "label", id: "nB", at: [0, H, 0.1], label: tex("B", "data"), offsetPx: [14, -16] },
  ],
  frame: (m, t, part) => {
    const keys = part === 4 ? ["h5"] : part === 1 ? ["h10", "h5"] : ["h10"], items: Item[] = [];
    keys.forEach((key, i) => {
      const b = m.state(Math.min(t, m.events[`${key}.land`]))[`${key}.b`], h = key === "h5" ? 0.5 : 1, A = onTrack(trackX(h)), C = ballAt(b.x, b.y);
      const s = (2 * TOP_H * trackX(h)) / LEN ** 2, d: V3 = [1 / Math.hypot(1, s), s / Math.hypot(1, s), 0];
      items.push(...compact([
        { kind: "sphere", id: `start${i}`, at: [A[0] + R * -d[1], A[1] + R * d[0], 0], r: R, tone: i ? "paint2" : "paint", opacity: 0.45 },
        asked(`V0${i}`, [A[0] - d[1] * 3 * R, A[1] + d[0] * 3 * R, 0], d, 0.36, undefined, "vel"),
        { kind: "sphere", id: i ? "ball5" : "ball", at: C, r: R, tone: i ? "paint2" : "paint" },
        trail(`path${i}`, m, `${key}.b`, 0, t, (x, y) => ballAt(x, y), 50, "soft"),
        moving(scene, m, part, keys.map((q) => `${q}.b`), `v${i}`, C, [b.vx, b.vy, 0], 0.45, { floor: 0.01 }),
        part !== 3 && { kind: "dim", id: `h${i}`, from: [A[0] - 0.12 - 0.1 * (part === 1 && !i ? 1 : 0), H, 0], to: [A[0] - 0.12 - 0.1 * (part === 1 && !i ? 1 : 0), A[1], 0], text: part === 4 ? "0.5\\,\\text{m}" : keys.length > 1 ? `h_${i + 1}` : "h" },
        part !== 4 && t >= m.events[`${key}.land`] - 1e-9 && { kind: "dim", id: `x${i}`, from: [0, 0.03, 0.35 + 0.35 * i], to: [b.x, 0.03, 0.35 + 0.35 * i], text: keys.length > 1 ? `x_${i + 1}` : "x" },
      ]));
    });
    items.push({ kind: "label", id: "nA", at: onTrack(trackX(part === 4 ? 0.5 : 1)), label: tex("A", "data"), offsetPx: [16, 6] });
    if (part !== 2) items.push({ kind: "dim", id: "H", from: [XT - 0.12, 0.005, 0], to: [XT - 0.12, H, 0], text: "H" });
    const BADGE: V3 = [1.35, 2.15, 0];
    if (part === 0) items.push(ask("ask", BADGE, "x^2(h)\\;?", [0, 0]));
    if (part === 1) items.push({ kind: "label", id: "ask", at: BADGE, label: heb("מאיפה בא השיפוע?", "ask"), offsetPx: [0, 0] });
    if (part === 2) items.push(...measure("H", [XT - 0.12, 0.005, 0], [XT - 0.12, H, 0], "H = ?", [-6, -30]));
    if (part === 3) items.push(ask("ask", BADGE, "V_0 = ?", [0, 0]));
    if (part === 4) {
      const y = m.state(t)["h5.b"].y, touch: V3 = [X2 - R, y + R, R];
      items.push({ kind: "sphere", id: "ball2", at: ballAt(X2, y), r: R, tone: "paint2" });
      items.push({ kind: "dim", id: "d15", from: [0, H + 0.02, -0.1], to: [X2, H + 0.02, -0.1], text: "1.5\\,\\text{m}" });
      const boom = impact(scene, m, part, "boom", touch, t, T_MEET, 0.18);
      if (boom) items.push(boom, { kind: "label", id: "meet", at: [2.05, 0.75, 0], label: tex("y_1 = y_2", "ask"), offsetPx: [0, 0] });
      items.push({ kind: "label", id: "ask", at: BADGE, label: heb("ייפגשו לפני הקרקע?", "ask"), offsetPx: [0, 0] });
    }
    return items;
  },
  parts: [
    {
      caption: "שני שלבים: על המסילה החלקה הגובה הופך למהירות, ובאוויר הכדור נזרק אופקית מגובה H. מה משותף לשני השלבים?",
      panel: panel(given, [{ heb: "הוכיחו:", tex: "x^2 = \\frac{2H}{g}V_0^2 + 4Hh" }]),
    },
    {
      caption: "אותו שולחן, אותה מהירות ירייה, ושני גבהים שונים. בקשר שהוכחתם, מה משתנה מניסוי לניסוי, ומה כופל אותו?",
      panel: panel(given, [{ heb: "למה", tex: "4H", then: "הוא השיפוע של הגרף?" }]),
    },
    {
      caption: "קראו מהקו שתי נקודות נוחות, וחשבו את השיפוע שלו. את המשמעות של השיפוע כבר מצאתם בסעיף הקודם.",
      panel: panel(given, [{ heb: "גובה השולחן:", tex: "H = ?" }]),
    },
    {
      caption: "חפשו בגרף את הניסוי שבו הכדור לא ירד בכלל לפני שיצא מ-B. איזו מהירות יש לו אז בקצה השולחן?",
      panel: panel(given, [{ heb: "גודל המהירות ההתחלתית:", tex: "V_0 = ?" }]),
    },
    {
      to: () => T_MEET,
      note: meetNote("הכדור הראשון", "הכדור השני"),
      caption: "ברגע אחד מתחילים שניהם ליפול מאותו גובה, ולאחד מהם יש גם מהירות אופקית. השוו את הגבהים שלהם בכל רגע.",
      panel: panel(givenE, [{ heb: "הוכיחו שהכדורים ייפגשו לפני שיפגעו בקרקע." }], false),
    },
  ],
};
