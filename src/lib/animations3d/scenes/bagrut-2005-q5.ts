import { spec as base, yEq, yT } from "../../animations/q/bagrut-2005-q5";
import { slackFor } from "../math";
import type { Model } from "../../animations/engine";
import { ACTOR_WAIST, type Item, type Panel3, type Row3, type Scene3D, type V3 } from "../types";
import { ask, asked, at2, compact, exact, halo, heb, partFrom, partScale, tex, trail } from "./_kit";

/**
 * 2005 q5 in 3D: a bungee jump from a platform 77 m above the ground; 60 kg, K = 100 N/m, a spring 45 m long.
 * Free fall for 45 m, then the spring acts both ways (it is a spring, not a rubber cord): the motion from the moment it is
 * taut is one harmonic oscillation about the point where K·Δx = m·g. Part ה runs from the lowest point (2 m) to the
 * highest point, exactly half a period later: π·√(m/K).
 * Yitzhak is a realistic person in a bungee harness. The physics point (the model's position) is the harness ring at his
 * waist, where the spring is tied; he stands at the platform's edge, leaning out, with the ring 77 m high, so his body
 * never goes through the platform. The spring is polished steel with a fixed number of coils and a fixed wire: only the
 * pitch changes with the length; while it is still loose it sags (its bent center line is exactly 45 m long).
 * Part א (what K means) shows a small experiment beside the tower: equal weights hung one by one on a test spring with a
 * ruler; the spring's force on them is drawn in proportion to its stretch (K·Δx), so equal weights give equal steps.
 * Parts: א meaning of K · ב the spring's length · ג ΣF at 2 m · ד height where ΣF = 0 · ה time up from lowest to highest.
 */
const k = 1 / 8, g = 10, mass = 60, K = 100, H = 77, L0 = 45;
const P = (x: number, y: number, z = 0) => at2(k, x, y, z);
/**
 * Yitzhak is drawn 3.3 m tall, larger than a real person (1.85 m) next to a 77 m tower (owner, 2026-12-13: the whole
 * tower and the whole jump are in the first picture, and he must stay clearly visible on a phone). 3.3 m is the most
 * that keeps his feet above the ground at the lowest point (his harness ring, the model's point, is 2 m high there).
 * The platform's edge and height follow from him.
 */
export const PERSON = 3.3;
/**
 * Part ג asks about the moment he is 2 m above the ground (owner, 2026-12-14: he must be seen stopping 2 m above the
 * ground, not on it). There he is drawn at a real person's size, so his feet stop about a meter above the grass, seen
 * from close (the part's own view), with a "2 m" mark from the ground to his harness ring (the model's point).
 */
export const PERSON_REAL = 1.85;
/** The top of ג's close view (m): the spring's force at the lowest point (3000 N ≈ 9.2 m) starts at 2 m and fits. */
export const G_TOP = 12.5;
/**
 * ג starts when his harness ring passes this height (m), so he is inside the close view from the first frame, head and
 * all (owner, 2026-12-14: no empty frame before he enters). The time is found on the verified model, not chosen by eye.
 */
export const G_ENTER = G_TOP - 3;
/** The moment (s) he falls through `G_ENTER`: bisection on the model, where y only goes down (from the jump to the lowest point). */
export function gStart(m: Model): number {
  let a = 0, b = m.events.low;
  for (let i = 0; i < 80; i++) {
    const c = (a + b) / 2;
    if (m.state(c).b.y > G_ENTER) a = c; else b = c;
  }
  return (a + b) / 2;
}
const person = PERSON, lean0 = 0.2;
const sizeOf = (part: number) => (part === 2 ? PERSON_REAL : PERSON);
const feetOff = (lean: number, size = person): [number, number] => [
  (-ACTOR_WAIST[0] * Math.cos(lean) - ACTOR_WAIST[1] * Math.sin(lean)) * size,
  (ACTOR_WAIST[0] * Math.sin(lean) - ACTOR_WAIST[1] * Math.cos(lean)) * size,
];
/** His feet's height (m) when his harness ring is at height y, standing upright. */
export const feetY = (y: number, size: number) => y + feetOff(0, size)[1];
export const DECK_TOP = H + feetOff(lean0)[1];
export const DECK_EDGE = feetOff(lean0)[0] + 0.05;
const deckT = 1.2, anchorZ = -0.9;
/** His speed at the point where the forces balance (energy: 30² + 2·g·6 − K·6²/m = 960 m²/s²). */
const V_EQ = Math.sqrt(960);
/**
 * ד is about the two equal forces (owner, 2026-12-13): their arrows are drawn as long as the velocity arrow is in the
 * other parts at that moment, and the velocity as short as the forces are there (the two scales swapped, still exact).
 */
const SCALE = { force: 0.000385, vel: 0.025 };
export const SCALE_D = { force: (SCALE.vel * V_EQ) / (mass * g), vel: (SCALE.force * mass * g) / V_EQ };
/** He leans out at the start and is upright after the first few centimeters of the fall (his feet leave the edge). */
const leanAt = (drop: number) => lean0 * Math.max(0, 1 - drop / 0.12);

// ───────────── part א: the experiment with equal weights on a test spring ─────────────
const demoX = 29, demoTop = 8, demoL = 2, adds = [0.5, 1.6, 2.7];
/** The test spring's stretch (m): one meter more for each equal weight, reached smoothly after it is hung. */
export const demoStretch = (t: number) => adds.reduce((s, a) => { const u = Math.min(1, Math.max(0, (t - a) / 0.6)); return s + u * u * (3 - 2 * u); }, 0);
const demoWeights = (t: number) => adds.filter((a) => t >= a).length;

const given = (low: boolean): Row3[] => [
  { heb: "גובה הקורה מעל הקרקע:", tex: "77\\,\\text{m}" },
  { heb: "מסת יצחק:", tex: "m = 60\\,\\text{kg}" },
  { heb: "קבוע הקפיץ:", tex: "K = 100\\,\\text{N/m}" },
  { heb: "בהתחלה הקפיץ רפוי." },
  ...(low ? [{ heb: "הנקודה הנמוכה ביותר מעל הקרקע:", tex: "2\\,\\text{m}" }] : []),
  { heb: "בלי חיכוך,", tex: "g = 10\\,\\text{m/s}^2" },
];
const panel = (low: boolean, asked: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given(low), ...extra], asked });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  base,
  k,
  // 1 N → 0.000385 units (600 N ≈ 1.85 m, so the weight stays above the ground at the lowest point; 3000 N ≈ 9.2 m);
  // 1 m/s → 0.025 units (30 m/s ≈ 6 m)
  scale: SCALE,
  // one fixed picture for ב to ה: the whole tower and the whole jump, from the deck down to the lowest point
  fitWindow: (m) => [0, m.events.low],
  unframed: ["dPost", "dArm"],
  views: {
    flat: { target: P(2, 40), dir: [0, 0, 1], span: [100 * k, 86 * k] },
    persp: { target: P(0, 38), dir: [0.3, 0.06, 1], span: [96 * k, 86 * k] },
  },
  allowNumbers: ["10"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, 0], size: [120 * k, 60 * k], rough: true },
    // a steel lattice tower and the jump platform on top; its edge is just behind Yitzhak's heels
    { kind: "tower", id: "tower", at: P(-14, 0), top: (DECK_TOP - deckT) * k, w: 4 * k },
    { kind: "box", id: "deck", at: P((-17 + DECK_EDGE) / 2, DECK_TOP - deckT / 2), size: [(DECK_EDGE + 17) * k, deckT * k, 4 * k], tone: "line", look: "steel" },
    // the arm that holds the spring's fixed end, 77 m high, beside him
    { kind: "box", id: "post", at: P(-2, (DECK_TOP + 78.6) / 2, anchorZ), size: [0.3 * k, (78.6 - DECK_TOP) * k, 0.3 * k], tone: "line", look: "steel" },
    { kind: "box", id: "arm", at: P(-1, 78.6, anchorZ), size: [2.3 * k, 0.3 * k, 0.3 * k], tone: "line", look: "steel" },
    { kind: "line", id: "link", pts: [P(0, 78.6, anchorZ), P(0, H, anchorZ)], tone: "line", width: 2 },
    // the experiment's stand (seen in part א)
    { kind: "box", id: "dPost", at: P(demoX - 3, demoTop / 2), size: [0.25 * k, demoTop * k, 0.25 * k], tone: "line", look: "steel" },
    { kind: "box", id: "dArm", at: P(demoX - 1.5, demoTop), size: [3.2 * k, 0.25 * k, 0.25 * k], tone: "line", look: "steel" },
  ],
  frame: (m, t, part) => {
    // in part א the jump has not started: he stands on the edge while the experiment runs
    const tj = part === 0 ? 0 : t;
    const s = m.state(tj).b, y = s.y, from = partFrom(scene, m, part);
    // this part's arrow scales; ד's window ends where the forces balance, and its arrows are not drawn after it
    // ג asks about the moment he stops: his forces are drawn there (on the way down the spring's arrow is longer than
    // the close view is tall); his velocity is drawn as he falls into it
    const low = tj >= m.events.low - 1e-9;
    const sc = { scale: partScale(scene, part) }, shown = part !== 3 || tj <= m.events.eq + 1e-9;
    const taut = tj >= m.events.taut - 1e-9;
    const drop = H - y;
    // a loose spring (before it is taut) sags so that its bent center line stays exactly 45 m long
    const chordLen = Math.hypot(H - y, anchorZ);
    const slack = taut ? 0 : slackFor(chordLen, L0) * k;
    const sag: V3 = [Math.min(1, drop / 20), -Math.max(0, 1 - drop / 20), 0];
    const size = sizeOf(part);
    const items: Item[] = compact([
      // ב asks the spring's own length: the spring is orange in that part
      { kind: "spring", id: "spring", from: P(0, H, anchorZ), to: P(0, y), coils: 18, radius: 0.45 * k, wire: 0.09 * k, tone: part === 1 ? "ask" : "body", slack, side: sag },
      { kind: "actor", id: "jumper", at: P(0, y), facing: 1, height: size * k, pose: tj < 1e-9 ? "stand" : "fall", harness: true, lean: leanAt(drop) },
      part !== 0 && trail("trail", m, "b", from, t, (x, yy) => P(x + 6, yy)),
      // ג to ה ask about Yitzhak himself (the net force on him, where it is zero, his time up): a ring around him
      part >= 2 && halo("haloJ", P(0, y), size * k * 0.62),
      part !== 0 && shown && Math.abs(s.vy) > 0.3 && exact(sc, "V", P(4.5, y), [0, s.vy, 0], "vel", "vel", "\\vec V"),
    ]);
    // forces on Yitzhak, from his waist: the weight always; the spring's force K·(yT − y) from the moment it is taut
    const Fe = taut ? K * (yT - y) : 0;
    if (part >= 1 && shown && (part !== 2 || low)) {
      // side by side (both can point down, near the top), so they never cover each other
      items.push(exact(sc, "W", P(-1.6, y), [0, -mass * g, 0], "force", "weight", "m\\vec g"));
      if (Math.abs(Fe) > 1) items.push(exact(sc, "Fe", P(1.6, y), [0, Fe, 0], "force", "contact", "\\vec F_e"));
    }
    if (part === 0) {
      // the experiment: the test spring stretches one ruler mark for each equal weight; its force grows by equal steps
      const st = demoStretch(t), n = demoWeights(t), hook = demoTop - demoL - st;
      // א asks what K means: the test spring itself is orange (as the jump's spring is in ב)
      items.push({ kind: "spring", id: "dSpring", from: P(demoX, demoTop), to: P(demoX, hook), coils: 10, radius: 0.22 * k, wire: 0.05 * k, tone: "ask" });
      for (let i = 0; i < n; i++) items.push({ kind: "box", id: `dW${i}`, at: P(demoX, hook - 0.25 - i * 0.32), size: [0.9 * k, 0.26 * k, 0.9 * k], tone: "line", look: "steel" });
      if (st > 1e-6) items.push(exact(scene, "dFe", P(demoX + 0.75, hook), [0, K * st, 0], "force", "contact", "\\vec F_e"));
      // the ruler: one mark for every meter, starting at the spring's own end (no numbers)
      items.push({ kind: "line", id: "ruler", pts: [P(demoX - 1.1, demoTop - demoL), P(demoX - 1.1, demoTop - demoL - 3.5)], tone: "text", width: 2 });
      for (let i = 0; i <= 3; i++) items.push({ kind: "line", id: `tick${i}`, pts: [P(demoX - 1.4, demoTop - demoL - i), P(demoX - 0.8, demoTop - demoL - i)], tone: "text" });
      items.push({ kind: "line", id: "hookLevel", pts: [P(demoX - 1.4, hook), P(demoX, hook)], tone: "ask", dashed: true });
      items.push({ kind: "label", id: "dK", at: P(demoX - 1.1, demoTop - demoL + 0.6), label: tex("K = 100\\,\\text{N/m}\\;?", "ask"), offsetPx: [-40, -6] });
    }
    if (part === 1 && low) {
      items.push({ kind: "line", id: "L0span", pts: [P(-6, H), P(-6, yT)], tone: "ask", dashed: true });
      items.push(ask("askL0", P(-6, (H + yT) / 2), "L_0 = ?", [-40, 0]));
    }
    if (part === 2 && low) {
      // beside him (it used to start below the ground), with the given height: from the ground to his harness ring
      items.push(asked("Fnet", P(3.6, y), [0, Math.sign(Fe - mass * g) || 1, 0], 0.7, "\\Sigma\\vec F = ?"));
      items.push({ kind: "line", id: "hLow", pts: [P(-3, 0), P(-3, y)], tone: "data", dashed: true });
      items.push({ kind: "line", id: "hLowTop", pts: [P(-3.6, y), P(-0.4, y)], tone: "data" });
      items.push({ kind: "line", id: "hLowBase", pts: [P(-3.6, 0.02), P(-2.4, 0.02)], tone: "data" });
      items.push({ kind: "label", id: "hLowL", at: P(-3, y / 2), label: tex("2\\,\\text{m}", "data"), offsetPx: [-30, 0] });
    }
    // ד: where it stops (the forces balance), the asked height from the ground, with no value
    if (part === 3 && tj >= m.events.eq - 1e-9) {
      items.push({ kind: "line", id: "hSpan", pts: [P(-6, 0), P(-6, y)], tone: "ask", dashed: true });
      items.push(ask("askH", P(-6, y / 2), "h = ?", [-40, 0]));
    }
    // ה: the asked time of the way up, beside his path
    if (part === 4) items.push(ask("askT", P(10, yEq), "t = ?", [40, 0]));
    if (part === 4) {
      // the center of the oscillation (the answer of ד, so it is marked only here, with no value)
      items.push({ kind: "line", id: "eqLine", pts: [P(-10, yEq), P(10, yEq)], tone: "line", dashed: true });
      items.push({ kind: "label", id: "eqHeb", at: P(-10, yEq), label: heb("מרכז התנודה", "text"), offsetPx: [-50, 0] });
    }
    return items;
  },
  parts: [
    {
      // its own fixed picture of the experiment, level and from the front like every part (owner, 2026-12-13)
      to: () => 3.6, pace: 1.4, follow: false, views: {
        flat: { target: P(demoX - 1.2, 4.6), dir: [0, 0, 1], span: [9 * k, 9.5 * k] },
        persp: { target: P(demoX - 1.2, 4.4), dir: [0.3, 0.06, 1], span: [9 * k, 9.5 * k] },
      },
      caption: "K אומר כמה קשה למתוח את הקפיץ. בניסוי שלידכם תולים על קפיץ משקולות זהות, אחת אחרי השנייה. תסתכלו כמה הוא מתארך עם כל משקולת, ומה קורה לכוח שלו. מה המספר 100 N/m מספר לנו?",
      panel: panel(false, [{ heb: "מה המשמעות של הנתון", tex: "K = 100\\,\\text{N/m}\\;?" }], [{ heb: "בניסוי: כל המשקולות זהות, וכל שנת על הסרגל היא מטר אחד." }]),
    },
    {
      caption: "יצחק קופץ. בהתחלה הקפיץ רפוי, והוא פשוט נופל. מנקודה מסוימת הקפיץ נמתח, בולם אותו, ובגובה 2 m מעל הקרקע מחזיר אותו למעלה. כמה ארוך הקפיץ כשהוא רפוי?",
      panel: panel(true, [{ heb: "האורך של הקפיץ הרפוי:", tex: "L_0 = ?" }]),
    },
    {
      // a close, level, front view of the end of the fall: the 2 m between him and the ground are clearly seen;
      // the part starts once he is already inside it (the same clock: the time comes from the model)
      from: gStart,
      views: {
        flat: { target: P(0.3, G_TOP / 2), dir: [0, 0, 1], span: [10.5 * k, G_TOP * k] },
        persp: { target: P(0.3, G_TOP / 2), dir: [0.3, 0.06, 1], span: [10.5 * k, G_TOP * k] },
      },
      caption: "בנקודה הכי נמוכה יצחק עוצר לרגע. הכובד מושך אותו למטה, והקפיץ מושך למעלה. הכוח השקול הוא הסכום של כל הכוחות שפועלים על הגוף לאורך ציר התנועה, כאן הציר האנכי. אז מי חזק יותר, ובכמה?",
      panel: panel(true, [{ heb: "הכוח השקול בגובה 2 m (גודל וכיוון):", tex: "\\Sigma\\vec F = ?" }]),
    },
    {
      continuous: true,
      // the owner: it stops at the point where the weight and the spring's force are equal (equal arrows)
      to: (m) => m.events.eq,
      scale: SCALE_D,
      caption: "בדרך למטה הקפיץ מושך חזק יותר ויותר. עקבו אחרי שני החצים: ההנפשה נעצרת בדיוק כשהם באותו אורך ומאזנים זה את זה. באיזה גובה זה קורה?",
      panel: panel(true, [{ heb: "הגובה שבו הכוח השקול אפס:", tex: "h = ?" }]),
    },
    {
      continuous: true,
      caption: "מהנקודה הכי נמוכה הקפיץ זורק את יצחק חזרה למעלה, עד הנקודה הכי גבוהה. כמה זמן לוקחת העלייה הזו?",
      panel: panel(true, [{ heb: "זמן העלייה מהנקודה הנמוכה לגבוהה:", tex: "t = ?" }]),
    },
  ],
};
