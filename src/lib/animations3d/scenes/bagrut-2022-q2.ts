import { spec as base } from "../../animations/q/bagrut-2022-q2";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, exact, tex } from "./_kit";

/**
 * 2022 q2 in 3D (batch 7), in a lab: a box M on a smooth track on legs, 0.65 m above the lab floor (the weight never reaches the floor), in three experiments (three verified stories,
 * `base.formula()`, as in 2D). "a" (א, ב, ג): the track level, the box tied over a pulley at its end to a hanging weight
 * m₁, released from rest, a = g/4. "d" (ד, ה): the track tilted at α (sin α = 1/4, the model's: the question asks α, and
 * the incline can only be drawn at its true angle), the box pushed up from the bottom (at 1.5 m/s, the model's example:
 * the speed is not given and any speed gives the same acceleration), it stops for a moment and slides back. "f" (ו): a
 * body inside the box, tied to its upper wall by a string along the track, both released from rest and sliding down.
 * Every place is the model's: the box's middle is over the model's point, half its height off the track; the weight's
 * middle is the model's m; the body inside keeps its place in the box (the model's gap between them stays 0).
 * Rule 2: the box is drawn 20 cm long and the weight 10 cm (no sizes in the question); in ו the box is see-through, so
 * the body and the string inside it are seen.
 * Arrows: א asks the force diagrams, so א shows no force. M, m₁ (ב) and the tension (ג) are not given or asked, so the
 * weights, the normal force and the tension have the exact direction and a fixed length. The acceleration is asked in ה
 * (at the stop), so no acceleration is drawn. Velocities are not asked: in proportion, growing and shrinking with the
 * motion. ג and ו ask a tension: that string flashes. Text never moves: no labels on the arrows (the legend names them),
 * the names are painted on the bodies, every badge has a fixed place.
 */
const k = 1, al = Math.asin(0.25), c = Math.cos(al), sn = Math.sin(al);
export const BENCH = 0.65;
const LM = 0.2, HM = 0.12, DM = 0.14, SW = 0.1, RP = 0.025;
const u: V3 = [c, sn, 0], n: V3 = [-sn, c, 0];
const FOOT: V3 = [0, BENCH, 0];
/** Experiment 1: the box's middle over the model's x on the level track; the weight's middle at the model's m (under the pulley). */
export const boxLevel = (x: number): V3 => [x, BENCH + HM / 2, 0];
export const weightAt = (y: number): V3 => [1.045, BENCH + y, 0];
/** Experiments 2 and 3: the box's middle over the model's point (x, y) on the tilted track. */
export const boxTilted = (x: number, y: number): V3 => add(add(FOOT, [x, y, 0]), mul(n, HM / 2));
const PUL: V3 = [1.045 - RP, BENCH + HM / 2 - RP, 0];
const LEVEL: V3[] = [[-0.2, BENCH, 0], [1.0, BENCH, 0]];
const TILT: V3[] = [FOOT, add(FOOT, mul(u, 1.3))];
const RUN = ["a", "a", "a", "d", "d", "f"];

const given: Row3[] = [
  { heb: "הניסוי הראשון: מסילה חלקה אופקית. התיבה", tex: "M", then: "קשורה למשקולת" },
  { tex: "m_1", then: "בחוט שעובר על גלגלת. משחררים ממנוחה." },
  { heb: "המסות של החוט ושל הגלגלת זניחות. תאוצת המערכת:", tex: "\\dfrac{g}{4}" },
];
const givenD: Row3[] = [
  { heb: "הניסוי השני: בלי המשקולת. המסילה משופעת בזווית", tex: "\\alpha", then: "." },
  { heb: "דוחפים את התיבה מהקצה התחתון במעלה המסילה. גודל התאוצה:", tex: "\\dfrac{g}{4}" },
];
const givenE: Row3[] = [...givenD, { heb: "התיבה עולה, נעצרת לרגע, וחוזרת במורד המסילה." }];
const givenF: Row3[] = [
  { heb: "הניסוי השלישי: גוף בתוך התיבה, קשור לדופן שלה בחוט המקביל למסילה." },
  { heb: "התיבה והגוף משוחררים ממנוחה במעלה המסילה המשופעת, ויורדים יחד." },
];
const L = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של התיבה (מעליה)" } as Legend3,
  w: { tone: "weight", tex: "M\\vec g,\\ m_1\\vec g", heb: "הכובד על כל גוף (באורך קבוע)" } as Legend3,
  N: { tone: "contact", tex: "\\vec N", heb: "הכוח שהמסילה מפעילה על התיבה (באורך קבוע)" } as Legend3,
  T: { tone: "contact", tex: "\\vec T", heb: "המתיחות בחוט, על כל גוף (באורך קבוע)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [L.v]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 1.5 m/s → 0.3 m: in proportion
  scale: { vel: 0.2 },
  framed: ["level", "tilt"],
  views: {
    flat: { target: [0.55, 0.65, 0], dir: [0, 0, 1], span: [1.8, 1.0] },
    persp: { target: [0.55, 0.65, 0], dir: [0.12, 0.08, 1], span: [1.8, 1.0] },
  },
  growing: ["v"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0.5, 0], size: [4, 3], rough: false },
  ],
  frame: (m, t, part) => {
    const run = RUN[part], st = m.state(t), items: Item[] = [];
    const BADGE: V3 = [0.45, BENCH + 0.36, 0];
    if (run === "a") {
      const M = st["a.M"], w = st["a.m"], cM = boxLevel(M.x), cW = weightAt(w.y);
      const front: V3 = [cM[0] + LM / 2, PUL[1] + RP, 0], topW: V3 = [cW[0], cW[1] + SW / 2, 0];
      items.push(...compact([
        { kind: "track", id: "level", pts: LEVEL, width: 0.16, smooth: true, floorY: 0 },
        { kind: "pulley", id: "pulley", at: PUL, r: RP, angle: -(M.x - 0.1) / RP },
        { kind: "box", id: "M", at: cM, size: [LM, HM, DM], tone: "body", look: "crate", label: { tex: "M", tone: "text", onBody: true } },
        { kind: "box", id: "m1", at: cW, size: [SW, SW, SW], tone: "b2", look: "steel", label: { tex: "m_1", tone: "text", onBody: true } },
        { kind: "line", id: "str1", pts: [front, [PUL[0], PUL[1] + RP, 0]], tone: part === 2 ? "force" : "soft", width: 2, pulse: part === 2 },
        { kind: "line", id: "str2", pts: [[PUL[0] + RP, PUL[1], 0], topW], tone: part === 2 ? "force" : "soft", width: 2, pulse: part === 2 },
        M.vx > 1e-6 && exact(scene, "v", [cM[0], cM[1] + HM / 2 + 0.06, 0], [M.vx, 0, 0], "vel", "vel"),
        // the forces (ב, ג): directions only, fixed lengths (no mass and no tension is given)
        part >= 1 && asked("wM", [cM[0] - 0.03, cM[1], 0], [0, -1, 0], 0.16, undefined, "weight"),
        part >= 1 && asked("N", [cM[0] + 0.03, BENCH, 0], [0, 1, 0], 0.16, undefined, "contact"),
        part >= 1 && asked("T1", front, [1, 0, 0], 0.12, undefined, "contact"),
        part >= 1 && asked("T2", topW, [0, 1, 0], 0.12, undefined, "contact"),
        part >= 1 && asked("wm", [cW[0], cW[1] - SW / 2, 0], [0, -1, 0], 0.16, undefined, "weight"),
      ]));
      if (part === 0) items.push({ kind: "label", id: "ask", at: BADGE, label: { heb: "אילו כוחות על כל גוף?", tone: "ask" }, offsetPx: [0, 0] });
      if (part === 1) items.push(ask("ask", BADGE, "m_1 = ?\\,(M)", [0, 0]));
      if (part === 2) items.push(ask("ask", BADGE, "\\dfrac{T_{\\text{rest}}}{T} = ?", [0, 0]));
    } else {
      const f = run === "f", M = st[`${run}.M`], cM = boxTilted(M.x, M.y), sp = Math.hypot(M.vx, M.vy);
      items.push(...compact([
        { kind: "track", id: "tilt", pts: TILT, width: 0.16, smooth: true, floorY: 0 },
        { kind: "box", id: "M", at: cM, size: [LM, HM, DM], rotZ: al, tone: "body", look: "crate", opacity: f ? 0.35 : undefined, label: f ? undefined : { tex: "M", tone: "text", onBody: true } },
        sp > 1e-6 && exact(scene, "v", add(cM, mul(n, HM / 2 + 0.06)), [M.vx, M.vy, 0], "vel", "vel"),
        { kind: "label", id: "nAlpha", at: add(FOOT, [0.22, 0.012, 0.1]), label: tex("\\alpha", "data"), offsetPx: [0, -4] },
      ]));
      if (f) {
        // the body inside, at the lower wall's side, and its string to the upper wall (along the track)
        const b = st["f.b"], cb = add(boxTilted(b.x, b.y), add(mul(u, -0.035), mul(n, -0.02)));
        items.push({ kind: "box", id: "body", at: cb, size: [0.05, 0.045, 0.05], rotZ: al, tone: "b2", look: "steel" });
        items.push({ kind: "line", id: "inner", pts: [add(cb, mul(u, 0.025)), add(cM, add(mul(u, LM / 2 - 0.006), mul(n, -0.02)))], tone: "force", width: 2, pulse: true });
        items.push(ask("ask", BADGE, "T = ?", [0, 0]));
      }
      if (part === 3) items.push(ask("ask", BADGE, "\\alpha = ?", [0, 0]));
      if (part === 4 && t >= m.events["d.top"] - 1e-9) items.push(ask("ask", BADGE, "a\\;?", [0, 0]));
    }
    return items;
  },
  parts: [
    {
      caption: "בכל גוף, חשבו מי נוגע בו ומי מושך אותו מרחוק. על התיבה יש כוחות גם בציר האנכי, ועל המשקולת רק בציר אחד.",
      panel: panel(given, [{ heb: "תרשים הכוחות על התיבה ותרשים הכוחות על המשקולת, עם השם של כל כוח." }]),
    },
    {
      caption: "כתבו משוואת כוחות לכל גוף לחוד, באותה תאוצה. בתיבה רק המתיחות מאיצה, ובמשקולת הכובד מנצח את המתיחות.",
      panel: panel(given, [{ heb: "המסה של המשקולת, בעזרת המסה של התיבה:", tex: "m_1 = ?" }], [L.v, L.w, L.N, L.T]),
    },
    {
      caption: "כשמחזיקים את התיבה הכול במנוחה, והמתיחות מחזיקה את המשקולת לבד. אחרי השחרור המשקולת מאיצה למטה: האם החוט מושך חזק יותר או חלש יותר?",
      panel: panel(given, [{ heb: "היחס בין המתיחות כשהמערכת מוחזקת במנוחה לבין המתיחות אחרי השחרור:" }], [L.v, L.w, L.N, L.T]),
    },
    {
      caption: "בלי המשקולת, רק רכיב של הכובד לאורך המסילה מאט את התיבה. אם התאוצה רבע מ-g, מה זה אומר על הסינוס של הזווית?",
      panel: panel(givenD, [{ heb: "זווית השיפוע:", tex: "\\alpha = ?" }]),
    },
    {
      caption: "ברגע העצירה המהירות אפס. אבל אילו כוחות עדיין פועלים על התיבה באותו רגע? אם הכוח השקול לא אפס, גם התאוצה לא.",
      panel: panel(givenE, [{ heb: "האם גודל התאוצה ברגע שהתיבה נעצרת שווה לאפס?" }]),
    },
    {
      caption: "התיבה והגוף שבתוכה מחליקים יחד, ולכל אחד לבד הייתה אותה תאוצה במורד מסילה חלקה. אז האם החוט צריך למשוך?",
      panel: panel(givenF, [{ heb: "גודל המתיחות בחוט בזמן הירידה:", tex: "T = ?" }]),
    },
  ],
};
