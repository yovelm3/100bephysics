import { spec as base } from "../../animations/q/bagrut-2021-q3";
import type { Model } from "../../animations/engine";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { SKETCH_NOTE, ask, compact, tex, trail, moving } from "./_kit";

/**
 * 2021 q3 in 3D (batch 8), outdoors: a student throws a small ball horizontally from a building, from several heights.
 * Two verified stories (`base.formula()`, as in 2D): "a" one throw from h = 25 m at v₀ = 15 m/s (from the trend line,
 * א1, א2, ה); "b" the table's five throws at once, from 10, 20, 30, 40 and 50 m, from ledges on the building (ב to ד).
 * Every place is the model's: the model's point of a ball is its bottom (the center is one radius above it), so each
 * ball lands on the ground exactly where the model says; the building's face stands one radius behind x = 0.
 * Rule 2 (documented enlargement): the balls are drawn 1.4 m across (a real one is a few centimeters), so they read on a
 * phone next to a 50 m building.
 * Arrows: v₀ is asked (ד) and the speed at the landing (ה), so the velocity has a fixed length; it is drawn only in ה
 * (the parts on which graph shows the horizontal or the vertical speed, א1 and א2, would be answered by the arrows).
 * Text never moves: the arrows carry no label (the legend names them), the heights' names and the badges stand still.
 */
const k = 0.1, R = 0.7, H = 25, HS = [10, 20, 30, 40, 50], W = 8;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
/** A ball's center: the model's point is its bottom. */
export const ballAt = (x: number, y: number): V3 => P(x, y + R);
const BX = -R - W / 2;
/** ה stops a moment before the ball meets the ground, 1.6 m above it (owner, 2026-12-30), so the tip of its arrow is seen. */
const GAP = 1.6;
const STOP = (m: Model) => { const v = m.state(m.events["a.land"] - 1e-6)["a.b"].vy; return m.events["a.land"] + GAP / v; };

const AX = { x: { label: "t", max: 1 }, y: { label: "v", min: 0, max: 1 } };
const G = (title: string, pts: [number, number][]): Graph3 => ({ ...AX, lines: [{ pts, tone: "body" }], title });
const GRAPHS: Graph3[] = [
  G("גרף א", [[0, 0.8], [1, 0]]),
  G("גרף ב", [[0, 0], [1, 0.8]]),
  G("גרף ג", [[0, 0.55], [1, 0.55]]),
  G("גרף ד", [[0, 0], [0.15, 0.3], [0.3, 0.5], [0.5, 0.66], [0.7, 0.74], [1, 0.78]]),
];
const EMPTY: Graph3 = { x: { label: "h\\,(\\text{m})", max: 1 }, y: { label: "d^2\\,(\\text{m}^2)", min: 0, max: 1 }, lines: [], title: "מערכת צירים לשרטוט" };
const TABLE: Row3 = { table: { rows: [
  { head: "h\\,(\\text{m})", cells: ["10", "20", "30", "40", "50"] },
  { head: "d\\,(\\text{m})", cells: ["21.2", "31.6", "38.1", "43.6", "47.4"] },
  { head: "d^2\\,(\\text{m}^2)", cells: ["449.4", "998.6", "1451.6", "1901.0", "2246.8"] },
] } };
const given: Row3[] = [
  { heb: "תלמיד זורק כדור קטן אופקית במהירות", tex: "v_0", then: ", בכל פעם מגובה אחר." },
  { heb: "הוא מודד את הגובה", tex: "h", then: "ואת המרחק האופקי" },
  { tex: "d", then: "עד הפגיעה בקרקע. התנגדות האוויר זניחה." },
];
const givenT: Row3[] = [...given, TABLE];
const givenE: Row3[] = [...given, { heb: "הכדור נזרק מגובה", tex: "h = 25\\,\\text{m}", then: "." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" }];
const panel = (gv: Row3[], q: Row3[], extra: Partial<Panel3> = {}, legend: Legend3[] = []): Panel3 => ({ given: gv, asked: q, legend, ...extra });
const MANY = [false, false, true, true, true, true, false];

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "city" },
  base,
  k,
  scale: {},
  views: {
    flat: { target: P(21, 26), dir: [0, 0, 1], span: [64 * k, 56 * k] },
    persp: { target: P(21, 26), dir: [0.12, 0.08, 1], span: [64 * k, 56 * k] },
  },
  allowNumbers: ["10", "20", "30", "40", "50", "21.2", "31.6", "38.1", "43.6", "47.4", "449.4", "998.6", "1451.6", "1901.0", "2246.8", "25"],
  setting: () => [{ kind: "ground", id: "ground", y: 0, center: [20 * k, 0], size: [160 * k, 90 * k], rough: true }],
  frame: (m, t, part) => {
    const st = m.state(t), many = MANY[part], top = many ? 50 : H;
    const items: Item[] = [
      { kind: "box", id: "building", at: P(BX, top / 2, -2), size: [W * k, top * k, 10 * k], tone: "soft", look: "building" },
    ];
    for (const h of many ? HS : [H]) {
      items.push({ kind: "box", id: `ledge${h}`, at: P(-R - 0.6, h - 0.3), size: [1.2 * k, 0.6 * k, 4 * k], tone: "line", look: "steel" });
      items.push({ kind: "label", id: `nh${h}`, at: P(BX - W / 2, h), label: tex(`${h}\\,\\text{m}`, "data"), offsetPx: [-30, 0] });
    }
    if (many) HS.forEach((_h, i) => { const b = st[`b.b${i}`]; items.push({ kind: "sphere", id: `b${i}`, at: ballAt(b.x, b.y), r: R * k, tone: "body", look: "ball" }); });
    else {
      const b = st["a.b"];
      items.push(...compact([
        { kind: "sphere", id: "ball", at: ballAt(b.x, b.y), r: R * k, tone: "body", look: "ball" },
        trail("path", m, "a.b", 0, t, (x, y) => ballAt(x, y)),
        part === 6 && moving(scene, m, part, ["a.b"], "v", ballAt(b.x, b.y), [b.vx, b.vy, 0], 1.4, { floor: 0 }),
      ]));
    }
    const BADGE = P(30, 46);
    const land = t >= STOP(m) - 1e-9;
    if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "איזה גרף: המהירות האופקית?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 1) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "איזה גרף: המהירות האנכית?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 2) items.push(ask("ask", BADGE, "d^2(h) = ?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "d^2\\ \\text{vs}\\ h", [0, 0]));
    if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "קו המגמה?", tone: "ask" }, offsetPx: [0, 0] });
    if (part === 5) items.push(ask("ask", BADGE, "v_0 = ?", [0, 0]));
    if (part === 6 && land) items.push(ask("ask", P(m.values["a.d"], 0), "\\vec v = ?", [40, -70]));
    return items;
  },
  parts: [
    {
      caption: "בזמן הנפילה רק הכובד פועל על הכדור, והוא אנכי. האם משהו דוחף את הכדור הצידה? מה זה אומר על המהירות האופקית?",
      panel: panel(given, [{ heb: "איזה מהגרפים א עד ד מתאר את גודל המהירות האופקית? נמקו." }], { graphs: GRAPHS }),
    },
    {
      caption: "בכיוון האנכי הכדור מתחיל ממהירות אפס, והכובד מאיץ אותו בקצב קבוע. איך נראה גרף של מהירות שגדלה בקצב קבוע?",
      panel: panel(given, [{ heb: "איזה מהגרפים א עד ד מתאר את גודל המהירות האנכית? נמקו." }], { graphs: GRAPHS }),
    },
    {
      caption: "זמן הנפילה תלוי רק בגובה. בזמן הזה הכדור נע אופקית במהירות קבועה. כתבו את שני הקשרים, והוציאו מהם את הזמן.",
      panel: panel(givenT, [{ heb: "ביטוי ל-", tex: "d^2", then: "לפי הגובה" }, { tex: "h", then: "והפרמטרים" }, { tex: "v_0,\\ g" }]),
    },
    {
      continuous: true,
      caption: "כל שורה בטבלה היא נקודה אחת: הגובה על ציר אחד, ריבוע המרחק על הציר השני. בחרו קנה מידה שמנצל את כל הדף.",
      note: SKETCH_NOTE,
      panel: panel(givenT, [{ heb: "דיאגרמת פיזור של", tex: "d^2", then: "כפונקציה של" }, { tex: "h", then: "." }], { drawOn: EMPTY }),
    },
    {
      continuous: true,
      caption: "קו מגמה לא חייב לעבור דרך כל הנקודות. הוא עובר הכי קרוב לכולן, וחלק מהן מעליו וחלק מתחתיו.",
      panel: panel(givenT, [{ heb: "הוסיפו לדיאגרמה את הישר המתאים לה ביותר (קו מגמה)." }]),
    },
    {
      continuous: true,
      caption: "השוו את הביטוי שמצאתם ל-d² למשוואת ישר. איזה חלק בביטוי הוא השיפוע? משם אפשר לחלץ את v₀.",
      panel: panel(givenT, [{ heb: "בעזרת השיפוע של הישר, המהירות שבה נזרק הכדור:", tex: "v_0 = ?" }]),
    },
    {
      to: STOP,
      note: "הציור נעצר רגע לפני הפגיעה בקרקע, כדי שיראו את כל החץ.",
      caption: "ברגע הפגיעה יש למהירות שני רכיבים: האופקי לא השתנה מאז הזריקה, והאנכי גדל כל הזמן. איך מחברים אותם לגודל ולכיוון?",
      panel: panel(givenE, [{ heb: "המהירות של הכדור ברגע הפגיעה בקרקע, גודל וכיוון:", tex: "\\vec v = ?" }], {}, LEG),
    },
  ],
};
