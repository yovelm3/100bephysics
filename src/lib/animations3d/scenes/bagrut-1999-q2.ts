import { spec as base } from "../../animations/q/bagrut-1999-q2";
import type { Item, Panel3, Row3, Scene3D } from "../types";
import { ask, asked, at2, compact, exact, halo, partFrom, tex, trail } from "./_kit";
import type { V3 } from "../types";

/**
 * 1999 q2 in 3D, in a workshop: A (m₁ = 3 kg) and B (m₂ = 2 kg) on a string over a pulley, held at rest 3.5 m above the
 * floor by a person until t = 2 s; from 2 s to 4 s the person pushes B down with 15 N; at 4 s the person lets go.
 * The person stands on a steel platform behind B, facing the viewer: holds B's back face, then presses on its top
 * (crouching as B goes down), then stands up and stays there. No friction and no incline in this question.
 * Bodies' heights are the bottoms of the boxes (B's lowest point is the asked distance to the floor). The pulley turns
 * with the string: angle = (yA − 3.5 m) / r. The crates hang r to each side of the pulley's center.
 * Parts: א T at rest (a still picture) · ב1 a while pushing · ב2 T while pushing · ג a after letting go (played on
 * until B stops and comes back up) · ד the smallest distance of B.
 * Arrows in proportion (scale × newtons) for every quantity that no part asks; a quantity that some part asks (T at
 * rest, T and a while pushing, a after letting go) has the exact direction and a fixed length (orange in its own part).
 */
const k = 1, g = 10, mA = 3, mB = 2, F = 15, H = 3.5, r = 0.75, yPulley = 8.15, beamY = 9.35;
const P = (x: number, y: number, z = 0) => at2(k, x, y, z);
const xA = r, xB = -r, hA = 0.62, hB = 0.52, wB = 0.55;
/** The person: feet on a platform 2 m high, behind B, 1.85 m tall. */
const platY = 2, feetZ = -0.74, person = 1.85;
/** Tension and B's acceleration (down positive) from Newton's second law: from the question's data only. */
const tension = (push: number) => (mA * (mB * g + push) + mA * mB * g) / (mA + mB);
const accel = (push: number) => (mB * g + push - mA * g) / (mA + mB);
/** Part ג plays on after B stops and turns back (owner: about a second more, so its speed visibly grows upward). */
export const RELEASE_EXTRA = 2.2;
/**
 * The system's positive direction, drawn once (owner, 2026-12-13): a curved arrow over the pulley, along the string,
 * the way the system moves (A up on the right, B down on the left), instead of a "+" mark beside every body.
 */
const RA = r + 0.2, ZA = 0.3;
const arcPt = (deg: number): V3 => P(RA * Math.cos((deg * Math.PI) / 180), yPulley + RA * Math.sin((deg * Math.PI) / 180), ZA);
const plusArc = (): Item[] => {
  const end = 196, tip = arcPt(end), d = (end * Math.PI) / 180;
  return [
    { kind: "line", id: "plusArc", pts: Array.from({ length: 33 }, (_, i) => arcPt(-12 + ((end + 12) * i) / 32)), tone: "text", width: 1.5 },
    { kind: "arrow", id: "plusArcTip", from: tip, vec: [-Math.sin(d) * 0.28, Math.cos(d) * 0.28, 0], tone: "text", label: tex("+", "text") },
  ];
};

const given = (push: boolean): Row3[] => [
  { heb: "מסת A:", tex: "m_1 = 3\\,\\text{kg}" },
  { heb: "מסת B:", tex: "m_2 = 2\\,\\text{kg}" },
  { heb: "גובה הגופים מעל הרצפה בהתחלה:", tex: "3.5\\,\\text{m}" },
  ...(push ? [{ heb: "הדחיפה על B, מ-2 עד 4 שניות:", tex: "F = 15\\,\\text{N}" }] : []),
  { heb: "בלי חיכוך, חוט בלי מסה,", tex: "g = 10\\,\\text{m/s}^2" },
];
const panel = (push: boolean, asked: Row3[]): Panel3 => ({ given: given(push), asked });

export const scene: Scene3D = {
  id: base.id,
  world: "workshop",
  base,
  k,
  // 1 N → 0.045 units (30 N ≈ 1.35 m); 1 m/s → 0.5 units; 1 m/s² → 0.45 units
  scale: { force: 0.045, vel: 0.5, acc: 0.45 },
  place: (x, y) => P(x < 0 ? xB : xA, y),
  allowNumbers: ["10"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [10, 6], rough: true },
    // a steel beam with the pulley's bracket, and the person's steel platform behind B
    { kind: "box", id: "beam", at: P(0, beamY), size: [4.6, 0.3, 1.1], tone: "line", look: "steel" },
    { kind: "box", id: "platform", at: P(xB, platY / 2, -1.1), size: [1.3, platY, 1.2], tone: "soft", look: "steel" },
  ],
  // the front, level picture holds the whole case: beam, pulley, both crates, the person and the platform
  views: {
    flat: { target: P(0, 4.75), dir: [0, 0, 1], span: [6.6, 9.9] },
    persp: { target: P(-0.1, 4.6), dir: [0.35, 0.1, 1], span: [6.4, 9.4] },
  },
  frame: (m, t, part) => {
    const s = m.state(t), A = s.A, B = s.B;
    const from = partFrom(scene, m, part);
    const topA = A.y + hA, topB = B.y + hB, cA = A.y + hA / 2, cB = B.y + hB / 2;
    const pushing = t >= 2 - 1e-12 && t <= 4 + 1e-12, holding = t < 2 - 1e-12, after = t > 4 + 1e-12;
    // ב2 asks the tension: the string itself is bright red in that part
    const rope = part === 2 ? "force" : "soft";
    const items: Item[] = compact([
      { kind: "pulley", id: "pulley", at: P(0, yPulley), r, angle: (A.y - H) / r },
      // the string leaves the pulley's rim straight down on both sides
      // and it pulses (glows and swells about once a second), so the question's focus on the tension is seen at once
      { kind: "line", id: "strA", pts: [P(xA, yPulley), P(xA, topA)], tone: rope, width: 2, pulse: part === 2 },
      { kind: "line", id: "strB", pts: [P(xB, yPulley), P(xB, topB)], tone: rope, width: 2, pulse: part === 2 },
      // ב1: the names are written on the crates' front faces (owner, 2026-12-13); the masses are in the side panel
      { kind: "box", id: "A", at: P(xA, cA), size: [0.66, hA, 0.66], tone: "body", look: "crate", label: part === 1 ? { tex: "A", tone: "text", onBody: true } : tex("A\\,(m_1)", "text") },
      { kind: "box", id: "B", at: P(xB, cB), size: [wB, hB, wB], tone: "b2", look: "crate", label: part === 1 ? { tex: "B", tone: "text", onBody: true } : tex("B\\,(m_2)", "text") },
      // א (approved as it is) keeps a "+" beside each body; the other parts draw the system's direction once, over the pulley
      part === 0 && { kind: "arrow", id: "plusA", from: P(xA + 0.95, cA - 0.25), vec: [0, 0.5, 0], tone: "text", label: tex("+", "text") },
      part === 0 && { kind: "arrow", id: "plusB", from: P(xB - 0.95, cB + 0.25), vec: [0, -0.5, 0], tone: "text", label: tex("+", "text") },
      ...(part === 0 ? [] : plusArc()),
      // what the part asks about: both crates (the acceleration of the system: ב1, ג), B alone (its distance: ד)
      (part === 1 || part === 3) && halo("haloA", P(xA, cA), 0.45),
      (part === 1 || part === 3 || part === 4) && halo("haloB", P(xB, cB), 0.4),
      // the person: holds B's back face (until 2 s), presses on its top (2 s to 4 s), then lets go and stands
      { kind: "actor", id: "person", at: P(xB, platY, feetZ), facing: "z", height: person,
        pose: after ? "stand" : "reach",
        hands: holding ? [P(xB - 0.13, cB, -wB / 2 - 0.01), P(xB + 0.13, cB, -wB / 2 - 0.01)] : [P(xB - 0.13, topB + 0.015, -0.08), P(xB + 0.13, topB + 0.015, -0.08)] },
    ]);
    if (pushing) items.push(exact(scene, "F", P(xB - 0.12, topB + F * scene.scale.force!, 0.12), [0, -F, 0], "force", "force", "\\vec F"));

    // ד asks only where B stops: no weights and tensions there (less clutter), only the motion
    const forces = part !== 4;
    // weights: always in proportion (data: m·g)
    if (forces) items.push(exact(scene, "WA", P(xA, A.y, 0.12), [0, -mA * g, 0], "force", "weight", "m_1\\vec g"));
    if (forces) items.push(exact(scene, "WB", P(xB, B.y, 0.12), [0, -mB * g, 0], "force", "weight", "m_2\\vec g"));
    // tension: asked at rest (א) and while pushing (ב2); after the hand lets go it is not asked: in proportion
    const tFixed = 1.1;
    const tAsked = part === 0 || (part === 2 && pushing);
    if (!forces) { /* ד: no tension arrows */ } else if (after) {
      items.push(exact(scene, "TA", P(xA - 0.08, topA, 0.12), [0, tension(0), 0], "force", "contact", "\\vec T"), exact(scene, "TB", P(xB + 0.08, topB, 0.12), [0, tension(0), 0], "force", "contact", "\\vec T"));
    } else {
      // ב2: the badge "T = ?" pops up on the red string itself; the arrows keep only their names
      const tone = tAsked ? "ask" : "contact", lab = tAsked && part !== 2 ? "\\vec T = ?" : "\\vec T";
      items.push(asked("TA", P(xA - 0.08, topA, 0.12), [0, 1, 0], tFixed, lab, tone), asked("TB", P(xB + 0.08, topB, 0.12), [0, 1, 0], tFixed, "\\vec T", tone));
      if (part === 2 && pushing) items.push({ kind: "label", id: "askT", at: P(0, (yPulley + Math.max(topA, topB)) / 2 + 0.3, 0.12), label: { tex: "T = ?", tone: "ask", pop: true }, offsetPx: [0, 0] });
    }
    // acceleration: asked while pushing (ב1) and after letting go (ג): exact direction, fixed length
    const aB = pushing && t > 2 + 1e-9 ? accel(F) : after ? accel(0) : 0; // B down positive
    if (aB !== 0) {
      const askNow = (part === 1 && pushing) || (part === 3 && after);
      const tone = askNow ? "ask" : "acc", lab = askNow ? "\\vec a = ?" : "\\vec a";
      items.push(asked("aA", P(xA + 0.45, cA), [0, Math.sign(aB), 0], 0.75, lab, tone), asked("aB", P(xB - 0.45, cB), [0, -Math.sign(aB), 0], 0.75, "\\vec a", tone));
    }
    // velocities in proportion (never asked): while it speeds up, and after letting go (it slows, stops, comes back)
    // (not in ב1: it asks the acceleration only, so the picture keeps the forces and the asked arrows)
    if (part >= 3) {
      if (Math.abs(A.vy) > 0.02) items.push(exact(scene, "VA", P(xA + 0.7, cA), [0, A.vy, 0], "vel", "vel", "\\vec V"));
      if (Math.abs(B.vy) > 0.02) items.push(exact(scene, "VB", P(xB - 0.7, cB), [0, B.vy, 0], "vel", "vel", "\\vec V"));
    }
    if (part === 4) {
      const tr = trail("trailB", m, "B", from, t, (x, y) => P(xB - 0.3, y));
      if (tr) items.push(tr);
      if (t >= m.events.lowest - 1e-9) {
        items.push({ kind: "line", id: "dSpan", pts: [P(xB - 0.3, 0), P(xB - 0.3, B.y)], tone: "ask", dashed: true });
        items.push(ask("askD", P(xB - 0.3, B.y / 2), "d = ?", [-44, 0]));
      }
    }
    return items;
  },
  parts: [
    {
      // approved by the owner as it is: its own picture, as before (the bodies at rest, seen at an angle)
      views: {
        flat: { target: P(0, 4.75), dir: [0, 0, 1], span: [6.6, 9.9] },
        persp: { target: P(-0.1, 4.6), dir: [0.8, 0.32, 1], span: [6.4, 9.4] },
      },
      follow: { min: 4 * k },
      still: 1,
      caption: "האדם מחזיק את B, ושני הארגזים תלויים בלי לזוז. כשגוף לא זז, הכוחות עליו מאזנים זה את זה. מה זה אומר על המתיחות בחוט? סובבו את הציור ותסתכלו על כל ארגז לחוד.",
      panel: panel(false, [{ heb: "המתיחות בחוט כשהגופים במנוחה:", tex: "T = ?" }]),
    },
    {
      caption: "בדיוק בשנייה 2 האדם מתחיל ללחוץ את B למטה, ולוחץ כל הזמן עד שנייה 4. עכשיו הכוחות כבר לא מתאזנים, ולכן הארגזים מאיצים. בכמה המהירות שלהם גדלה בכל שנייה?",
      panel: panel(true, [{ heb: "גודל התאוצה בזמן הדחיפה:", tex: "a = ?" }]),
    },
    {
      caption: "אותה דחיפה, אותן שתי שניות. הפעם מסתכלים על החוט: בכמה כוח הוא מושך כל ארגז בזמן שהאדם לוחץ?",
      panel: panel(true, [{ heb: "המתיחות בחוט בזמן הדחיפה:", tex: "T = ?" }]),
    },
    {
      to: (m) => m.events.lowest + RELEASE_EXTRA,
      caption: "בשנייה 4 הידיים עוזבות. B ממשיך לרדת מהתנופה, אבל תסתכלו טוב: הוא מאט, נעצר לרגע וחוזר למעלה. מה התאוצה מהרגע שהיד עזבה?",
      panel: panel(true, [{ heb: "גודל התאוצה אחרי שהאדם עוזב:", tex: "a = ?" }]),
    },
    {
      caption: "B יורד, מאט ועוצר לרגע לפני שהוא חוזר למעלה. ברגע הזה הוא הכי קרוב לרצפה. כמה קרוב?",
      panel: panel(true, [{ heb: "המרחק הקטן ביותר בין B לרצפה:", tex: "d = ?" }]),
    },
  ],
};
