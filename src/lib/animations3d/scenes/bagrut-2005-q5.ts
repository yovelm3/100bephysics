import { spec as base, yEq, yT } from "../../animations/q/bagrut-2005-q5";
import { slackFor } from "../math";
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
 * ground, never touching it, in the same whole-tower picture as ב, ד, ה, with the same 3.3 m drawing). In ג the model's
 * point is his feet: they stop exactly at the model's lowest point, 2 m, and his harness ring (where the spring is tied)
 * is drawn above them. The spring's fixed end, the arm and the platform are raised by the same height, so the drawn
 * spring keeps the model's length (H − y) and he starts standing on a platform 77 m high.
 */
export const FEET_PART = 2;
const person = PERSON, lean0 = 0.2;
const feetOff = (lean: number): [number, number] => [
  (-ACTOR_WAIST[0] * Math.cos(lean) - ACTOR_WAIST[1] * Math.sin(lean)) * person,
  (ACTOR_WAIST[0] * Math.sin(lean) - ACTOR_WAIST[1] * Math.cos(lean)) * person,
];
export const DECK_TOP = H + feetOff(lean0)[1];
export const DECK_EDGE = feetOff(lean0)[0] + 0.05;
/** In ג: how far his harness ring is above his feet (m), at this lean (upright: about 1.88 m). */
const ringAboveFeet = (lean: number) => -feetOff(lean)[1];
/** His feet's height (m) from the drawn jumper: his harness ring's height and his lean. */
export const feetOf = (a: { at: V3; lean?: number }) => a.at[1] / k - ringAboveFeet(a.lean ?? 0);
/** The arm that holds the spring's fixed end: above his head on the platform (raised in ג with everything up there). */
const armY = (part: number) => 78.6 + (part === FEET_PART ? ringAboveFeet(0) : 0);
const anchorY = (part: number) => H + (part === FEET_PART ? ringAboveFeet(0) : 0);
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
    // the experiment's stand (seen in part א)
    { kind: "box", id: "dPost", at: P(demoX - 3, demoTop / 2), size: [0.25 * k, demoTop * k, 0.25 * k], tone: "line", look: "steel" },
    { kind: "box", id: "dArm", at: P(demoX - 1.5, demoTop), size: [3.2 * k, 0.25 * k, 0.25 * k], tone: "line", look: "steel" },
  ],
  frame: (m, t, part) => {
    // in part א the jump has not started: he stands on the edge while the experiment runs
    const tj = part === 0 ? 0 : t;
    const s = m.state(tj).b, y = s.y, from = partFrom(scene, m, part);
    // this part's arrow scales; ד's window ends where the forces balance, and its arrows are not drawn after it
    const sc = { scale: partScale(scene, part) }, shown = part !== 3 || tj <= m.events.eq + 1e-9;
    const taut = tj >= m.events.taut - 1e-9;
    const drop = H - y;
    // a loose spring (before it is taut) sags so that its bent center line stays exactly 45 m long
    const chordLen = Math.hypot(H - y, anchorZ);
    const slack = taut ? 0 : slackFor(chordLen, L0) * k;
    const sag: V3 = [Math.min(1, drop / 20), -Math.max(0, 1 - drop / 20), 0];
    // his harness ring: at the model's point, or in ג above his feet (the model's point there)
    const feet = part === FEET_PART, lean = leanAt(drop), yb = feet ? y + ringAboveFeet(lean) : y;
    const top = armY(part), anchor = anchorY(part);
    const items: Item[] = compact([
      // the arm that holds the spring's fixed end, beside him, above his head
      { kind: "box", id: "post", at: P(-2, (DECK_TOP + top) / 2, anchorZ), size: [0.3 * k, (top - DECK_TOP) * k, 0.3 * k], tone: "line", look: "steel" },
      { kind: "box", id: "arm", at: P(-1, top, anchorZ), size: [2.3 * k, 0.3 * k, 0.3 * k], tone: "line", look: "steel" },
      { kind: "line", id: "link", pts: [P(0, top, anchorZ), P(0, anchor, anchorZ)], tone: "line", width: 2 },
      // ג: the platform's edge raised to 77 m, where his feet stand at the start
      feet && { kind: "box", id: "step", at: P((DECK_EDGE - 1.2) / 2, (DECK_TOP + H) / 2), size: [(1.2 + DECK_EDGE) * k, (H - DECK_TOP) * k, 1.6 * k], tone: "line", look: "steel" },
      // ב asks the spring's own length: the spring is orange in that part
      { kind: "spring", id: "spring", from: P(0, anchor, anchorZ), to: P(0, yb), coils: 18, radius: 0.45 * k, wire: 0.09 * k, tone: part === 1 ? "ask" : "body", slack, side: sag },
      { kind: "actor", id: "jumper", at: P(0, yb), facing: 1, height: person * k, pose: tj < 1e-9 ? "stand" : "fall", harness: true, lean },
      part !== 0 && trail("trail", m, "b", from, t, (x, yy) => P(x + 6, yy)),
      // ג to ה ask about Yitzhak himself (the net force on him, where it is zero, his time up): a ring around him
      part >= 2 && halo("haloJ", P(0, yb), person * k * 0.62),
      part !== 0 && shown && Math.abs(s.vy) > 0.3 && exact(sc, "V", P(4.5, yb), [0, s.vy, 0], "vel", "vel", "\\vec V"),
    ]);
    // forces on Yitzhak, from his waist: the weight always; the spring's force K·(yT − y) from the moment it is taut
    const Fe = taut ? K * (yT - y) : 0;
    if (part >= 1 && shown) {
      // side by side (both can point down, near the top), so they never cover each other
      items.push(exact(sc, "W", P(-1.6, yb), [0, -mass * g, 0], "force", "weight", "m\\vec g"));
      if (Math.abs(Fe) > 1) items.push(exact(sc, "Fe", P(1.6, yb), [0, Fe, 0], "force", "contact", "\\vec F_e"));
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
    const low = tj >= m.events.low - 1e-9;
    if (part === 1 && low) {
      items.push({ kind: "line", id: "L0span", pts: [P(-6, H), P(-6, yT)], tone: "ask", dashed: true });
      items.push(ask("askL0", P(-6, (H + yT) / 2), "L_0 = ?", [-40, 0]));
    }
    if (part === FEET_PART) {
      // the asked net force beside him all the way: its direction (exact) follows the model, its length is fixed
      items.push(asked("Fnet", P(3.6, yb), [0, Math.sign(Fe - mass * g) || -1, 0], 1.0, "\\Sigma\\vec F = ?"));
      // the given height at the stop: from the ground to his feet, 2 m (they never reach the ground)
      if (low) {
        // in the labels' color (high contrast on the grass, light and dark), as the ruler of א; thick dashes, so the
        // 2 m stay visible in the whole-tower picture
        items.push({ kind: "line", id: "hLow", pts: [P(-3, 0), P(-3, y)], tone: "text", dashed: true });
        for (let i = 0; i < 4; i++) items.push({ kind: "line", id: `hLowD${i}`, pts: [P(-3, (y * (2 * i)) / 7), P(-3, (y * (2 * i + 1)) / 7)], tone: "text", width: 3 });
        items.push({ kind: "line", id: "hLowTop", pts: [P(-3.6, y), P(0, y)], tone: "text", width: 3 });
        items.push({ kind: "line", id: "hLowBase", pts: [P(-3.6, 0.02), P(-2.4, 0.02)], tone: "text", width: 3 });
        // the point on the ground right under him: the empty 2 m between it and his feet
        items.push({ kind: "ring", id: "hLowSpot", center: P(0, 0.03), r: 1.2 * k, normal: "y", tone: "text", dashed: true });
        items.push({ kind: "label", id: "hLowL", at: P(-3, y / 2), label: tex("2\\,\\text{m}", "data"), offsetPx: [-30, 0] });
      }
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
