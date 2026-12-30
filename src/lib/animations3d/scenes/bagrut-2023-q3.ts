import { spec as base } from "../../animations/q/bagrut-2023-q3";
import type { Model } from "../../animations/engine";
import type { Item, Legend3, Panel3, Pick3, Row3, Scene3D, V3 } from "../types";
import { aboveGround, ask, asked, compact, exact, measure, trail } from "./_kit";

/**
 * 2023 q3 in 3D (batch 7), outdoors over a level field: a toy drone flies level 6 m above the ground at 3 m/s and drops
 * three balls 0.5 s apart; each ball keeps the drone's horizontal speed and falls freely ("a" in the verified model).
 * ה: the same speed tilted α below the horizon ("c"; α is not given, the model draws 20°, as in 2D), one ball.
 * Every place is the model's (`base.formula()`): a ball's bottom is the model's point (it stands on the ground after it
 * lands, as the model stops it at y = 0), and the drone's skids are just above the ball it is about to drop.
 * Rule 2 (documented enlargement): the drone is drawn 1.6 m across and the balls 36 cm, so they read on a phone in the
 * picture of the whole 6 m fall; a ball is drawn only from its release on (before it the model carries it with the drone).
 * ד asks which picture shows the drone and the balls after the third release: the motion would be the answer, so ד is a
 * still picture of the first release, with the question's four pictures in the panel.
 * Arrows: the drone's 3 m/s is data (in proportion); the speed of a ball is asked (ב, ה), so the ball's velocity has a
 * fixed length, only at the hit, in ב and ה. Text never moves: the arrows carry no labels (the legend names them), every
 * badge and measure stands still.
 */
const k = 1, H = 6, RB = 0.18, LEN = 1.6;
/** A ball's middle over the model's point (its bottom). */
export const ballAt = (x: number, y: number): V3 => [x, y + RB, 0];
/** The drone over the model's point: its skids a ball's size above it. */
export const droneAt = (x: number, y: number): V3 => [x, y + 2 * RB, 0];
const REL = [0, 0.5, 1];

const dots = (pts: [number, number][]): Pick3["dots"] => [{ at: [50, 86], tex: "" }, ...pts.map(([dx, dy]) => ({ at: [50 + dx * 1.2, 80 - dy * 1.2] as [number, number] }))];
const PICKS: Pick3[] = [
  { title: "איור 1", dots: dots([[0, 18], [0, 36], [0, 54]]), arrow: { from: [58, 92], deg: 0 } },
  { title: "איור 2", dots: dots([[-8, 18], [-16, 34], [-26, 54]]), arrow: { from: [58, 92], deg: 0 } },
  { title: "איור 3", dots: dots([[-6, 14], [-14, 26], [-24, 56]]), arrow: { from: [58, 92], deg: 0 } },
  { title: "איור 4", dots: dots([[0, 12], [0, 24], [0, 60]]), arrow: { from: [58, 92], deg: 0 } },
];
const given: Row3[] = [
  { heb: "הרחפן נע אופקית בגובה", tex: "6\\,\\text{m}", then: "מעל קרקע מישורית," },
  { heb: "במהירות", tex: "3\\,\\text{m/s}", then: ", ומשחרר שלושה כדורים בזה אחר זה." },
  { heb: "הזמן בין שחרור לשחרור:", tex: "0.5\\,\\text{s}", then: ". התנגדות האוויר זניחה." },
];
const givenE: Row3[] = [
  { heb: "המקרה השני: אותו גודל מהירות,", tex: "3\\,\\text{m/s}", then: "," },
  { heb: "אבל בזווית", tex: "\\alpha", then: "מתחת לאופק. הכדור משתחרר מגובה" },
  { tex: "6\\,\\text{m}", then: "מעל הקרקע." },
  { heb: "יוסף: מהירות הפגיעה גדולה יותר מאשר במקרה הראשון. דנה: היא זהה." },
];
const L = {
  d: { tone: "vel", tex: "\\vec v", heb: "המהירות של הרחפן (מעליו)" } as Legend3,
  b: { tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור ברגע הפגיעה (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[], extra: Partial<Panel3> = {}): Panel3 => ({ given: gv, asked: q, legend, ...extra });

/** The whole flight and the three falls, level and from the front (also the still ד, where only the drone is drawn). */
const GAP = 0.35;
/** ב and ה stop a moment before the hit, the ball 35 cm above the ground, so its arrow's tip is seen (owner, 2026-12-30). */
const near = (m: Model, key: string, ev: string) => m.events[ev] + GAP / m.state(m.events[ev] - 1e-6)[key].vy;
const HIT_NOTE = "הציור נעצר רגע לפני הפגיעה בקרקע, כדי שיראו את כל החץ.";
const VIEWS: Scene3D["views"] = {
  flat: { target: [3.4, 3.3, 0], dir: [0, 0, 1], span: [8.5, 7.4] },
  persp: { target: [3.4, 3.3, 0], dir: [0.12, 0.08, 1], span: [8.5, 7.4] },
};

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  // 3 m/s → 1.2 m: the drone's speed in proportion
  scale: { vel: 0.4 },
  axis: { dir: [1, 0, 0] },
  views: VIEWS,
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [3.5, -4], size: [40, 30], rough: true },
  ],
  frame: (m, t, part) => {
    const c = part === 4, st = m.state(part === 3 ? 0 : t), d = st[c ? "c.d" : "a.d"];
    const balls = c ? ["b"] : part <= 1 ? ["b1"] : ["b1", "b2", "b3"];
    const items: Item[] = compact([
      { kind: "vehicle", id: "drone", at: droneAt(d.x, d.y), len: LEN, look: "drone", tone: "paint", tilt: c ? Math.atan2(d.vy, d.vx) : 0 },
      exact(scene, "vd", [d.x, d.y + 2 * RB + 0.45, 0], [d.vx, d.vy, 0], "vel", "vel"),
    ]);
    balls.forEach((key, i) => {
      if (!c && (part === 3 ? 0 : t) < REL[i] - 1e-9) return;
      const b = st[`${c ? "c" : "a"}.${key}`];
      items.push({ kind: "sphere", id: key, at: ballAt(b.x, b.y), r: RB, tone: i === 1 ? "b2" : "body", look: "ball" });
    });
    // the first ball's path, dashed (ב and ה: up to the hit)
    if (part === 0 || part === 1) { const tr = trail("path", m, "a.b1", 0, t, (x, y) => ballAt(x, y)); if (tr) items.push(tr); }
    if (part === 4) { const tr = trail("path", m, "c.b", 0, t, (x, y) => ballAt(x, y)); if (tr) items.push(tr); }
    const BADGE: V3 = [6.2, 6.9, 0];
    if (part === 0) items.push(ask("ask", BADGE, "t = ?", [0, 0]));
    if (part === 1 && t >= near(m, "a.b1", "a.h1") - 1e-9) {
      const b = st["a.b1"], hit = m.state(m.events["a.h1"] - 1e-6)["a.b1"];
      items.push(aboveGround(asked("vb", ballAt(b.x, b.y), [hit.vx, hit.vy, 0], 1.1, undefined, "vel")));
      items.push(ask("ask", BADGE, "\\vec v = ?", [0, 0]));
    }
    if (part === 2 && t >= m.events["a.h2"] - 1e-9) {
      const x1 = st["a.b1"].x, x2 = st["a.b2"].x;
      items.push(...measure("gap", [x1, 0.05, 0.5], [x2, 0.05, 0.5], "\\Delta x = ?", [0, 18]));
    }
    if (part === 2) items.push(ask("ask", BADGE, "\\Delta x = ?", [0, 0]));
    if (part === 3) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "איזה איור?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 4 && t >= near(m, "c.b", "c.hit") - 1e-9) {
      const b = st["c.b"], hit = m.state(m.events["c.hit"] - 1e-6)["c.b"];
      items.push(aboveGround(asked("vb", ballAt(b.x, b.y), [hit.vx, hit.vy, 0], 1.1, undefined, "vel")));
    }
    if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "מי צודק: יוסף או דנה?", tone: "ask" }, offsetPx: [0, 0] });
    return items;
  },
  parts: [
    {
      caption: "ברגע השחרור לכדור אין מהירות אנכית, רק המהירות האופקית של הרחפן. כמה זמן לוקח לו לרדת שישה מטרים, אם רק הכובד מושך אותו?",
      panel: panel(given, [{ heb: "הזמן מהשחרור של כדור עד הפגיעה שלו בקרקע:", tex: "t = ?" }], [L.d]),
    },
    {
      to: (m) => near(m, "a.b1", "a.h1"), note: HIT_NOTE,
      caption: "ברגע הפגיעה למהירות יש שני רכיבים: האופקי לא השתנה מאז השחרור, והאנכי גדל כל הזמן. איך מחברים שני רכיבים ניצבים לגודל ולכיוון?",
      panel: panel(given, [{ heb: "המהירות של הכדור ברגע הפגיעה, גודל וכיוון:", tex: "\\vec v = ?" }], [L.d, L.b]),
    },
    {
      caption: "כל הכדורים נופלים מאותו גובה, ולכן כל אחד באוויר אותו זמן. ובזמן שבין שחרור לשחרור, כמה התקדם הרחפן?",
      panel: panel(given, [{ heb: "המרחק בין נקודות הפגיעה של שני כדורים ששוחררו זה אחר זה:", tex: "\\Delta x = ?" }], [L.d]),
    },
    {
      // the drone alone at the start, in the whole picture of the flight (the balls' places would be the answer)
      still: 0, follow: false, views: VIEWS,
      caption: "בציר האופקי הכדורים והרחפן נעים באותה מהירות. ובציר האנכי, הכדור ששוחרר ראשון נופל כבר הכי הרבה זמן. מה זה אומר על המרווחים ביניהם?",
      panel: panel(given, [{ heb: "איזה מהאיורים 1 עד 4 מתאר הכי טוב את הרחפן והכדורים אחרי שחרור הכדור השלישי?" }], [L.d], { picks: PICKS }),
    },
    {
      to: (m) => near(m, "c.b", "c.hit"), note: HIT_NOTE,
      caption: "בשני המקרים הכדור מתחיל באותו גובה ובאותו גודל מהירות, רק בכיוון אחר. מה האנרגיה הקינטית שלו ברגע השחרור, ומה קורה לאנרגיה בדרך למטה?",
      panel: panel(givenE, [{ heb: "מי צודק לגבי גודל מהירות הפגיעה, יוסף או דנה?" }], [L.d, L.b]),
    },
  ],
};
