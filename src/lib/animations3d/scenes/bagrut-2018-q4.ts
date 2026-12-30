import { spec as base } from "../../animations/q/bagrut-2018-q4";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { impact, ask, asked, compact, tex, moving } from "./_kit";

/**
 * 2018 q4 in 3D (batch 2): Robins' ballistic pendulum, in a workshop. A 15 g bullet stops inside a 4.985 kg block that
 * hangs on a 0.6 m string; the block with the bullet swings up to B, where the string is 12° from the vertical.
 * Two verified stories (`base.formula()`, joined on one clock as in 2D): א is the very short hit ("hit:a" the bullet,
 * "hit:b" the block, 3 ms, played very slowly), ב–ה the swing along the arc ("swing:b", the block's center, from A to B).
 * Real sizes: the block is 16 cm across (the model's), the string 0.6 m, the rise to B is about 1.3 cm (the model's).
 * Rule 2 (documented enlargement): a real bullet is 2 cm long and too small to see, so it is drawn 5 cm long; its
 * model point (its center) is exactly the model's, and it is drawn only until it stops inside the block.
 * Arrows: the bullet's speed is asked (ד) and the block's speed gives the asked kinetic energy (ג), so both velocities
 * have the exact direction and a fixed length, in every part. Text never moves: no labels on moving arrows (the legend
 * names them), the block's name is painted on it, the bullet's name, ℓ, θ, A and B stand still, badges have fixed places.
 */
const k = 1, L = 0.6;
/** The pivot, on a steel beam 1.6 m above the floor; the block's center hangs L below it (the model's point). */
export const YP = 1.6, S = 0.16, BULLET = 0.05;
const PIV: V3 = [0, YP, 0];
const blockAt = (x: number, y: number): V3 => [x, YP - L + y, 0];

const given: Row3[] = [
  { heb: "קליע פוגע בגוף שתלוי על חוט, חודר לתוכו ונעצר בו. המסות:", tex: "m_1,\\ m_2" },
  { heb: "אורך החוט:", tex: "\\ell" },
  { heb: "הגוף עם הקליע עולה עד B ונעצר שם לרגע. הזווית בין החוט לאנך שם:", tex: "\\theta" },
];
const givenC: Row3[] = [
  ...given,
  { heb: "מסת הקליע:", tex: "m_1 = 0.015\\,\\text{kg}" },
  { heb: "מסת הגוף:", tex: "m_2 = 4.985\\,\\text{kg}" },
  { heb: "אורך החוט:", tex: "\\ell = 0.6\\,\\text{m}" },
  { heb: "זווית הסטייה המרבית:", tex: "\\theta = 12^\\circ" },
];
const L_ = {
  vb: { tone: "vel", tex: "\\vec V_0", heb: "המהירות של הקליע (האורך לא מראה את הגודל)" } as Legend3,
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף עם הקליע (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [L_.v]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [-0.1, 1.25, 0], dir: [0, 0, 1], span: [1.2, 1.0] },
    persp: { target: [-0.1, 1.25, 0], dir: [0.1, 0.05, 1], span: [1.2, 1.0] },
  },
  allowNumbers: ["1742"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [6, 4], rough: true },
    { kind: "box", id: "beam", at: [0, YP + 0.03, -0.05], size: [0.7, 0.06, 0.2], tone: "soft", look: "steel" },
    { kind: "box", id: "postL", at: [-0.32, (YP + 0.03) / 2, -0.12], size: [0.05, YP + 0.03, 0.05], tone: "soft", look: "steel" },
    { kind: "box", id: "postR", at: [0.32, (YP + 0.03) / 2, -0.12], size: [0.05, YP + 0.03, 0.05], tone: "soft", look: "steel" },
    // the launcher: a steel barrel on a stand, level with the block's center, well to the left
    { kind: "box", id: "barrel", at: [-0.62, YP - L, 0], size: [0.22, 0.04, 0.04], tone: "soft", look: "steel" },
    { kind: "box", id: "stand", at: [-0.62, (YP - L - 0.02) / 2, 0], size: [0.05, YP - L - 0.02, 0.05], tone: "soft", look: "steel" },
    { kind: "label", id: "nameM1", at: [-0.62, YP - L + 0.07, 0], label: tex("m_1", "text"), offsetPx: [0, -10] },
  ],
  frame: (m, t, part) => {
    const s = m.state(t);
    const items: Item[] = [];
    if (part === 0) {
      const a = s["hit:a"], b = s["hit:b"], stuck = t >= m.events["hit:stick"] - 1e-12;
      const c = blockAt(b.x, 0);
      items.push(...compact([
        { kind: "box", id: "block", at: c, size: [S, S, S], tone: "b2", look: "crate", label: { tex: "m_2", tone: "text", onBody: true } },
        { kind: "line", id: "string", pts: [PIV, add(c, [0, S / 2, 0])], tone: "soft", width: 2 },
        !stuck && { kind: "box", id: "bullet", at: blockAt(a.x, 0), size: [BULLET, 0.02, 0.02], tone: "paint" },
        !stuck && asked("vb", blockAt(a.x - BULLET / 2 - 0.19, 0.05), [1, 0, 0], 0.18, undefined, "vel"),
      ]));
      const boom = impact(scene, m, part, "boom", add(c, [-S / 2, 0, S / 2]), t, m.events["hit:hit"], 0.13);
      if (boom) items.push(boom);
      items.push(ask("askPE", [0.25, YP - 0.15, 0], "\\vec p,\\ E\\;?", [0, 0]));
      return items;
    }
    const b = s["swing:b"], c = blockAt(b.x, b.y);
    const toPiv = [PIV[0] - c[0], PIV[1] - c[1], 0], l = Math.hypot(toPiv[0], toPiv[1]);
    const up: V3 = [toPiv[0] / l, toPiv[1] / l, 0];
    const sp = Math.hypot(b.vx, b.vy), atB = t >= m.events["swing:end"] - 1e-9;
    items.push(...compact([
      { kind: "box", id: "block", at: c, size: [S, S, S], rotZ: Math.atan2(b.x, L - b.y), tone: "b2", look: "crate", label: { tex: "m_2", tone: "text", onBody: true } },
      { kind: "line", id: "string", pts: [PIV, add(c, mul(up, S / 2))], tone: "soft", width: 2 },
      // the vertical through the pivot, and the names that stand still: A at the bottom, ℓ beside the vertical
      { kind: "line", id: "vertical", pts: [PIV, blockAt(0, -S / 2 - 0.04)], tone: "line", dashed: true },
      { kind: "label", id: "nameA", at: blockAt(0, -S / 2 - 0.04), label: tex("A", "data"), offsetPx: [0, 14] },
      { kind: "label", id: "nameL", at: [-0.02, YP - L / 2, 0], label: tex("\\ell", "data"), offsetPx: [-14, 0] },
      sp > 1e-6 && !atB && moving(scene, m, part, ["swing:b"], "v", add(c, [0, S / 2 + 0.06, 0]), [b.vx, b.vy, 0], 0.12),
      atB && { kind: "label", id: "nameB", at: c, label: tex("B", "data"), offsetPx: [44, 0] },
      atB && { kind: "label", id: "nameTh", at: [0.035, YP - 0.2, 0], label: tex("\\theta", "data"), offsetPx: [6, 0] },
    ]));
    const BADGE: V3 = [-0.45, YP - 0.15, 0];
    items.push(ask("askS", BADGE, ["\\vec p,\\ E\\;?", "K = ?", "V_0 = ?", "\\Delta E = ?"][part - 1], [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "בזמן קצר מאוד של התנגשות, הכוחות הפנימיים גדולים מאוד לעומת הכוחות מבחוץ. מה זה אומר על התנע של המערכת? ומה קורה לאנרגיה כשקליע נתקע בתוך עץ?",
      panel: panel(given, [{ heb: "האם התנע והאנרגיה המכנית נשמרים בזמן החדירה?" }], [L_.vb]),
    },
    {
      caption: "תנע נשמר רק כשהכוח השקול מבחוץ הוא אפס. בדרך מ-A ל-B, האם מישהו מבחוץ משנה את המהירות? ולגבי אנרגיה: האם המתיחות עושה עבודה, כשהיא תמיד ניצבת לתנועה?",
      panel: panel(given, [{ heb: "האם התנע והאנרגיה המכנית נשמרים מ-A ועד B?" }]),
    },
    {
      caption: "מצאו קודם את הגובה שהגוף עלה, מאורך החוט ומהזווית (ציור עם משולש עוזר). אחר כך שימור אנרגיה מ-A עד B, כש-B היא נקודת עצירה רגעית.",
      panel: panel(givenC, [{ heb: "האנרגיה הקינטית מיד אחרי שהגוף מתחיל לזוז:", tex: "K = ?" }]),
    },
    {
      caption: "שני שלבים, שני חוקים: מהאנרגיה הקינטית מוצאים את המהירות המשותפת אחרי הפגיעה, ואז שימור תנע בהתנגשות. אחרי הפגיעה זזה המסה של שניהם יחד.",
      panel: panel(givenC, [{ heb: "המהירות של הקליע ברגע הפגיעה:", tex: "V_0 = ?" }]),
    },
    {
      stress: "חיכוך",
      caption: "האנרגיה שאבדה = האנרגיה הקינטית לפני הפגיעה פחות האנרגיה הקינטית מיד אחריה. היא הלכה על החיכוך של הקליע בתוך העץ. אל תשתמשו בגובה B כאן: השאלה על רגע החדירה בלבד.",
      panel: panel(givenC, [{ heb: "האנרגיה המכנית שאבדה בזמן החדירה:", tex: "\\Delta E = ?" }]),
    },
  ],
};
