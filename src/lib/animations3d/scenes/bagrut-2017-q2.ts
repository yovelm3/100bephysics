import { spec as base } from "../../animations/q/bagrut-2017-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, exact } from "./_kit";

/**
 * 2017 q2 in 3D (batch 4): the students' friction experiment in a lab: a box M on a bench, a rope over a pulley at the
 * bench's edge to a basket; sand goes into the basket slowly, until the box starts to slide. Two verified stories
 * (`base.formula()`, as in 2D): "fill" the basket's weight W grows from 1 N (1 N/s) until static friction gives way at
 * 4 N, then the box slides (א, ב, ד); "six" W = 6 N from the start (ג). The box's middle is the model's place (b.x
 * along the bench, + toward the pulley), the basket goes down by the same b.x. The sand in the basket rises with W.
 * Documented enlargements (rule 2): the box is a 16 cm cube, and the bench is 1.6 m high so the basket never reaches
 * the floor in the model's second of sliding (it goes down 1.25 m in ג).
 * Arrows: the friction and W are the question's graph (in exact proportion); the acceleration is asked (ג), never drawn;
 * ד asks how the tension changes: no tension arrow, the rope flashes. The velocity is not asked: exact. Text never moves:
 * no labels on moving arrows (the legend names them); the badges stand still. The side graph is the question's (f
 * against W), its cursor at the model's W.
 */
const k = 1, TOP = 1.6, S = 0.16, X0 = 0, PX = 1.6, RP = 0.06, BW = 0.14, BH = 0.12;
const M0 = base.formula();
/** The box's middle (the model's place along the bench). */
export const boxAt = (x: number): V3 => [X0 + x, TOP + S / 2, 0];
/** The basket's middle: under the pulley's far rim, going down as the box comes on. */
export const basketAt = (x: number): V3 => [PX + RP, TOP - 0.25 - x, 0];

const GRAPH = (key: "fill" | "six"): Graph3 => ({
  title: "תרשים 2: כוח החיכוך לפי משקל הסלסלה עם החול",
  x: { label: "W (N)", max: 8.5, ticks: [1, 2, 3, 4, 5, 6, 7, 8], at: (t) => M0.state(t)[`${key}.w`].x },
  y: { label: "f (N)", min: 0, max: 4.5, ticks: [1, 2, 3, 4] },
  lines: [{ pts: [[1, 1], [4, 4]], tone: "data" }, { pts: [[4, 2.5], [8, 2.5]], tone: "data" }],
});
const given: Row3[] = [
  { heb: "תיבה M על משטח אופקי, קשורה בחבל שעובר על גלגלת לסלסלה עם חול." },
  { heb: "בהתחלה במנוחה. מוסיפים חול לאט, ובשלב מסוים המערכת מתחילה לנוע." },
  { heb: "מסת החבל והגלגלת והחיכוך עם האוויר זניחים." },
];
const givenM: Row3[] = [...given, { heb: "נתון:", tex: "M = 0.8\\,\\text{kg}" }];
const LEG = {
  f: { tone: "force", tex: "\\vec f", heb: "כוח החיכוך שהמשטח מפעיל על התיבה" } as Legend3,
  W: { tone: "weight", tex: "\\vec W", heb: "המשקל של הסלסלה עם החול" } as Legend3,
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של התיבה" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[], key: "fill" | "six" = "fill"): Panel3 => ({ given: gv, asked: q, legend, graph: GRAPH(key) });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 4 N → 0.4 m; 2.5 m/s → 0.3 m
  scale: { force: 0.1, vel: 0.12 },
  // א asks why the graph passes through the origin (W = 0): 0 is the origin, not a value
  allowNumbers: ["0"],
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [0.75, 1.15, 0], dir: [0, 0, 1], span: [2.4, 1.6] },
    persp: { target: [0.75, 1.15, 0], dir: [0.15, 0.08, 1], span: [2.4, 1.6] },
  },
  setting: () => [
    { kind: "track", id: "bench", pts: [[-0.35, TOP, 0], [PX - 0.02, TOP, 0]], width: 0.4, smooth: false, floorY: 0 },
    { kind: "ground", id: "floor", y: 0, center: [0.7, 0], size: [5, 3], rough: false },
    { kind: "box", id: "clamp", at: [PX - 0.02, TOP - 0.02, 0], size: [0.05, 0.08, 0.06], tone: "soft", look: "steel" },
  ],
  frame: (m, t, part) => {
    const key = part === 2 ? "six" : "fill";
    const s = m.state(t), W = s[`${key}.w`].x, b = s[`${key}.b`];
    const c = boxAt(b.x), bk = basketAt(b.x);
    const pulleyAt: V3 = [PX, TOP + 0.06, 0], ropeY = TOP + 0.06 + RP;
    const sliding = Math.abs(b.vx) > 1e-9;
    const f = sliding ? 0.3125 * 0.8 * 10 : W;
    const rope = part === 3;
    const items: Item[] = compact([
      { kind: "pulley", id: "pulley", at: pulleyAt, r: RP, angle: -b.x / RP },
      { kind: "line", id: "rope", pts: [[c[0] + S / 2, ropeY, 0], [PX, ropeY, 0], ...Array.from({ length: 9 }, (_, i): V3 => { const a = Math.PI / 2 - (Math.PI / 2) * (i / 8); return [PX + RP * Math.cos(a), TOP + 0.06 + RP * Math.sin(a), 0]; }), [PX + RP, bk[1] + BH / 2, 0]], tone: rope ? "force" : "soft", width: 3, pulse: rope },
      { kind: "box", id: "box", at: c, size: [S, S, S], tone: "body", look: "crate", label: { tex: "M", tone: "text", onBody: true } },
      // the basket: a steel bucket, and the sand in it rising with W (up to 7 N fills it)
      { kind: "box", id: "basket", at: bk, size: [BW, BH, BW], tone: "soft", look: "steel", opacity: 0.55 },
      { kind: "box", id: "sand", at: [bk[0], bk[1] - BH / 2 + (BH * Math.min(W, 7)) / 14, 0], size: [BW * 0.9, (BH * Math.min(W, 7)) / 7, BW * 0.9], tone: "paint", look: "wood" },
      part !== 2 && part !== 3 && f > 1e-9 && exact(scene, "f", [c[0] - S / 2, TOP + 0.03, 0.05], [-f, 0, 0], "force", "force"),
      part !== 2 && part !== 3 && exact(scene, "W", [bk[0], bk[1] - BH / 2, 0], [0, -W, 0], "force", "weight"),
      part >= 1 && sliding && exact(scene, "v", [c[0], TOP + S + 0.08, 0], [b.vx, 0, 0], "vel", "vel"),
    ]);
    const BADGE: V3 = [0.75, 2.05, 0];
    items.push(ask("ask", BADGE, ["f(W = 0)\\;?", "\\mu_s,\\ \\mu_k = ?", "a = ?", "T\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "כשאין חול ואין משקל שמושך, מה מנסה להזיז את התיבה? חיכוך סטטי לא 'מחליט' לבד: הוא רק מתנגד למה שמושך.",
      panel: panel(given, [{ heb: "למה הגרף של f לפי W חייב לעבור בראשית, בלי להסתמך על תרשים 2?" }], [LEG.f, LEG.W]),
    },
    {
      stress: "חיכוך",
      continuous: true,
      caption: "רגע לפני שהתיבה מתחילה לזוז, החיכוך הסטטי הכי גדול. אחר כך החיכוך קינטי וקבוע. בשניהם, החיכוך שווה למקדם כפול הכוח הנורמלי.",
      panel: panel(givenM, [{ heb: "מקדם החיכוך הסטטי ומקדם החיכוך הקינטי:", tex: "\\mu_s,\\ \\mu_k = ?" }], [LEG.f, LEG.W, LEG.v]),
    },
    {
      continuous: true,
      caption: "כשהמערכת נעה החיכוך קינטי. כתבו משוואת כוחות לתיבה ומשוואה לסלסלה, עם אותה תאוצה ואותה מתיחות. המסה של הסלסלה: מהמשקל שלה.",
      panel: panel([...givenM, { heb: "משקל הסלסלה עם החול:", tex: "W = 6\\,\\text{N}" }], [{ heb: "גודל התאוצה של המערכת:", tex: "a = ?" }], [LEG.v], "six"),
    },
    {
      continuous: true,
      caption: "לפני התנועה הסלסלה במנוחה: המתיחות שווה למשקל שלה. כשהיא מתחילה לרדת בתאוצה, מה קורה לכוח השקול עליה?",
      panel: panel(given, [{ heb: "כשהמערכת עוברת ממנוחה לתנועה: האם המתיחות גדלה, קטנה או לא משתנה?" }], [LEG.v]),
    },
  ],
};
