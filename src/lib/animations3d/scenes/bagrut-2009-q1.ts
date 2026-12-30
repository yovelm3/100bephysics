import { spec as base } from "../../animations/q/bagrut-2009-q1";
import type { Panel3, Row3, Scene3D } from "../types";
import { ask, at2, compact, exact, halo, heb, partFrom, tex, trail } from "./_kit";

/**
 * 2009 q1 in 3D: A thrown up at 40 m/s from a 45 m roof, B up at 55 m/s from the foot, at the same moment (g = 10).
 * Both move only up and down (V has no horizontal part). Every position is the verified model's.
 * The question's data (45 m, 40 m/s, 55 m/s) is in the side panel; the picture keeps the balls, their names, the
 * velocity arrows and the positive direction. Part ה shows the throw speeds next to the balls only at the moment of the
 * throw, marked "ביחס לקרקע", so they never look like the answer; the asked speed is "ביחס לציר y*", and B itself rises.
 * Parts: א height of passing · ב equal velocity vectors? (no single moment: plays without stopping) · ג equal speeds,
 * when? · ד a of A relative to y* (attached to B) · ה V of A relative to y* at the throw · ו y* of A as time goes on.
 */
const k = 1 / 16, g = 10;
const P = (x: number, y: number) => at2(k, x, y);

const given: Row3[] = [
  { heb: "גובה הבניין:", tex: "45\\,\\text{m}" },
  { heb: "A נזרק למעלה מהגג:", tex: "V_A = 40\\,\\text{m/s}" },
  { heb: "B נזרק למעלה מרגלי הבניין:", tex: "V_B = 55\\,\\text{m/s}" },
  { heb: "שתי המהירויות ביחס לקרקע, ובאותו רגע." },
  { heb: "בלי התנגדות אוויר,", tex: "g = 10\\,\\text{m/s}^2" },
];
const panel = (asked: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked });
const yStarRow: Row3 = { heb: "ציר", tex: "y^*", then: "צמוד לכדור B: הראשית ב-B, והכיוון החיובי למעלה." };

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "city" },
  base,
  k,
  // 1 m/s → 0.016 units (55 m/s ≈ 14 m); 1 m/s² → 0.03 units (g ≈ 5 m): arrows in proportion
  scale: { vel: 0.016, acc: 0.03 },
  // a fixed picture that holds the building and both balls' whole paths in the story (A's highest point included, up to
  // the end of ג, the last moment any part shows), in every part but ב, where the owner approved the camera that comes
  // close to the balls
  fitWindow: (m) => [0, m.events.sameSpeed + 0.3],
  // the positive direction (up), once, in the side margin
  axis: { dir: [0, 1, 0] },
  views: {
    flat: { target: P(10, 82), dir: [0, 0, 1], span: [190 * k, 180 * k] },
    persp: { target: P(10, 70), dir: [0.3, 0.06, 1], span: [180 * k, 170 * k] }, // almost level and almost from the front: balls at the same height look the same height
  },
  allowNumbers: ["0", "10"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [10 * k, 0], size: [210 * k, 90 * k], rough: true },
    // the building (45 m), as in the question's drawing: A is thrown from its roof edge, B from its foot
    { kind: "box", id: "building", at: P(45, 22.5), size: [50 * k, 45 * k, 30 * k], tone: "soft", look: "building" },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), a = s.a, b = s.b;
    const from = partFrom(scene, m, part);
    const throwMoment = t < 1e-9;
    const items = compact([
      { kind: "sphere", id: "A", at: P(a.x, a.y), r: 1.5 * k, tone: "body", look: "ball", label: tex("A", "text") },
      { kind: "sphere", id: "B", at: P(b.x, b.y), r: 1.5 * k, tone: "b2", look: "ball", label: tex("B", "text") },
      trail("trailA", m, "a", from, t, (x, y) => P(x, y)),
      trail("trailB", m, "b", from, t, (x, y) => P(x, y)),
      // what the part asks about: both balls (א to ג), ball A as seen from B's axis (ד to ו)
      halo("haloA", P(a.x, a.y), 1.5 * k),
      part <= 2 && halo("haloB", P(b.x, b.y), 1.5 * k),
      // velocity arrows in proportion (no part asks a velocity relative to the ground): beside each ball, vertical only
      part !== 3 && part !== 5 && Math.abs(a.vy) > 1e-6 && exact(scene, "VA", P(a.x + 5, a.y), [0, a.vy, 0], "vel", "vel", "\\vec V_A"),
      part !== 3 && part !== 5 && Math.abs(b.vy) > 1e-6 && exact(scene, "VB", P(b.x - 5, b.y), [0, b.vy, 0], "vel", "vel", "\\vec V_B"),
    ]);
    // ב and ג ask about the two velocity arrows: one steady badge between the balls
    if (part === 1 || part === 2) items.push(ask("askV", P((a.x + b.x) / 2, (a.y + b.y) / 2), part === 1 ? "\\vec V_A = \\vec V_B\\;?" : "|\\vec V_A| = |\\vec V_B|\\;?", [0, 0]));
    if (part === 0 && t >= m.events.pass - 1e-9) {
      // the asked height: from the ground to where they pass
      items.push({ kind: "line", id: "hSpan", pts: [P(-12, 0), P(-12, a.y)], tone: "ask", dashed: true });
      items.push(ask("askH", P(-12, a.y / 2), "h = ?", [-40, 0]));
    }
    if (part >= 3) {
      // the axis attached to ball B: its origin is always at B (y* = 0), positive up; it rises with B
      const ax = b.x - 22;
      items.push(
        { kind: "arrow", id: "yStar", from: P(ax, b.y - 4), vec: [0, 46 * k, 0], tone: "b2", label: tex("y^*", "b2") },
        { kind: "line", id: "yStar0", pts: [P(ax - 4, b.y), P(b.x, b.y)], tone: "b2" },
        { kind: "label", id: "yStar0L", at: P(ax - 4, b.y), label: tex("y^* = 0", "b2"), offsetPx: [-34, 0] },
      );
      if (part === 3) {
        items.push(exact(scene, "gA", P(a.x + 5, a.y), [0, -g, 0], "acc", "acc", "\\vec g"), exact(scene, "gB", P(b.x - 5, b.y), [0, -g, 0], "acc", "acc", "\\vec g"));
        items.push(ask("askA", P(a.x, a.y), "a_A^* = ?", [52, -22]));
      }
      if (part === 4) {
        if (throwMoment) {
          // the data, only at the moment of the throw, and marked as measured from the ground
          items.push({ kind: "label", id: "d40", at: P(a.x, a.y), label: tex("40\\,\\text{m/s}", "data"), offsetPx: [78, 14] });
          items.push({ kind: "label", id: "d40g", at: P(a.x, a.y), label: heb("ביחס לקרקע", "data"), offsetPx: [78, 38] });
          items.push({ kind: "label", id: "d55", at: P(b.x, b.y), label: tex("55\\,\\text{m/s}", "data"), offsetPx: [-80, 14] });
          items.push({ kind: "label", id: "d55g", at: P(b.x, b.y), label: heb("ביחס לקרקע", "data"), offsetPx: [-80, 38] });
        }
        // B itself rises, and the axis with it
        items.push({ kind: "label", id: "bRises", at: P(ax, b.y + 46), label: heb("גם B עולה, והציר עולה איתו", "b2"), offsetPx: [0, -18] });
        items.push(ask("askV", P(a.x, a.y), "V_A^* = ?", [70, -26]));
        items.push({ kind: "label", id: "askVrel", at: P(a.x, a.y), label: { heb: "ביחס לציר", texAfter: "y^*", tone: "ask" }, offsetPx: [70, -50] });
      }
      if (part === 5) {
        items.push({ kind: "line", id: "yStarA", pts: [P(ax, b.y), P(ax, a.y), P(a.x, a.y)], tone: "ask", dashed: true });
        if (t < m.events.pass - 1e-9) items.push(ask("askY", P(ax, (a.y + b.y) / 2), "y^*_A(t)\\;?", [-40, 0]));
      }
    }
    return items;
  },
  parts: [
    {
      caption: "שני כדורים יוצאים לדרך באותה שנייה: A מהגג, ו-B מהקרקע ומהר יותר. B סוגר את הפער, ובשלב מסוים שניהם בדיוק באותו גובה. את הגובה הזה מחפשים.",
      panel: panel([{ heb: "הגובה שבו הכדורים חולפים זה ליד זה:", tex: "h = ?" }]),
    },
    {
      continuous: true,
      // the owner approved this part's camera, which comes close to the two balls and follows them
      follow: { min: 30 * k },
      fine: "ההנפשה נועדה להמחשה ולהבנה בלבד, והיא לא מגלה את התשובה.",
      caption: "וקטור מהירות הוא גם כמה מהר וגם לאן. עקבו אחרי שני החצים לאורך כל הדרך: האם יש רגע שבו הם זהים, באותו אורך ובאותו כיוון?",
      panel: panel([{ heb: "האם יש רגע שבו", tex: "\\vec V_A = \\vec V_B\\;?" }]),
    },
    {
      caption: "הפעם הכיוון לא משנה, רק כמה מהר. A מאט, נעצר בשיא ומתחיל ליפול, ו-B עדיין עולה. האם יש רגע שבו שני החצים באותו אורך? ואם כן, מתי?",
      panel: panel([{ heb: "האם יש רגע שבו", tex: "|\\vec V_A| = |\\vec V_B|\\;?" }, { heb: "אם כן, מתי:", tex: "t = ?" }]),
    },
    {
      caption: "דמיינו שאתם יושבים על כדור B ומודדים הכול ממנו: הציר הצמוד ל-B נוסע איתכם. מנקודת המבט הזו, מה התאוצה של A?",
      panel: panel([{ heb: "התאוצה של A ביחס לציר", tex: "y^*", then: ":" }, { tex: "a_A^* = ?" }], [yStarRow]),
    },
    {
      caption: "ברגע הזריקה A עולה ב-40 ו-B ב-55, ושני המספרים נמדדו מהקרקע. אבל מי שיושב על B עולה בעצמו. כמה מהר, ולאיזה כיוון, A זז בעיניו?",
      panel: panel([{ heb: "המהירות של A ברגע הזריקה, ביחס לציר", tex: "y^*", then: ":" }, { tex: "V_A^* = ?" }], [yStarRow]),
    },
    {
      caption: "עוקבים אחרי המקום של A כמו שרואים אותו מהציר שצמוד ל-B. איך המקום הזה משתנה עם הזמן, עד הרגע שהם נפגשים? את זה צריך לשרטט בגרף.",
      panel: panel([{ heb: "גרף המקום של A ביחס לציר", tex: "y^*", then: "לפי הזמן:" }, { tex: "y^*_A(t) = ?" }], [yStarRow]),
    },
  ],
};
