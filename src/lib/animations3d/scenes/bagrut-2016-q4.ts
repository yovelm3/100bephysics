import { spec as base } from "../../animations/q/bagrut-2016-q4";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { impact, ask, asked, compact, exact, heb } from "./_kit";

/**
 * 2016 q4 in 3D: a close-up (a macro view) of two small boxes on a smooth level track: m (0.5 kg) at 2 m/s
 * hits M, at rest, elastically. Every place is the verified model's (`base.formula()`): they touch at 1 ms, push each
 * other for 2 ms and part at 3 ms, m going back at 1.2 m/s and M on at 0.8 m/s, exactly the question's graph.
 * The model's boxes are 2 mm wide and, in the contact, overlap by up to a millimetre (they are not rigid): a short
 * buffer spring on m's front takes that overlap. m's box stands BUMP behind its front face (a.x + 1 mm), the buffer runs
 * from it to the contact face, and it is squeezed exactly by the model's overlap.
 * One scale for the whole scene (k = 10 units a metre, Pillar 1.3), so the painted names fit. Rule 2: the boxes are drawn
 * 2.4 mm cubes, all the same size (the masses of M and M′ are asked, so the picture never hints them).
 * Each part tells its own story (the owner's design, 2026-12-28):
 * א only m matters: M is faded, and a point rides on m's line of the graph; ב a stop before the hit and one after it;
 * ג the contact alone, slowly: the net force on each box, blue along the positive direction and crimson against it (fixed
 * lengths, not a size), no velocities (they are blue too); ד the time of the contact on the graph, no force arrows; ה two
 * pictures side by side, before and after, both at the model's pace; ו M is exchanged for M′ and m goes on forward,
 * more slowly (the model's `swap` story; the mass that is shown is not written, and the greatest mass is what is asked).
 * Velocities are data (the graph): in proportion, growing and shrinking. Text never moves.
 */
const k = 10, W = 0.0024 * k, BUMP = 0.0016 * k, HALF = 0.001 * k, Y = W / 2;
/** The boxes' middles: m behind its buffer, M ahead of its face (the model's centers ± 1 mm are the faces). */
export const boxM = (ax: number): V3 => [ax * k + HALF - BUMP - W / 2, Y, 0];
export const boxBig = (bx: number): V3 => [bx * k - HALF + W / 2, Y, 0];
/** ה: how far the "before" picture stands to the left of its place and the "after" picture to the right. */
export const APART = 0.0052 * k;
/** ה: the line between the two pictures. */
const DIVIDE = -0.002 * k;
/** ה: the "after" picture runs together with the "before" one: from the parting, at the same pace. */
export const afterTime = (sep: number, t: number) => sep + t;
/** ו: M fades out in place, then M′ fades in, while m is still on its way. */
export const swapFade = (t: number, hit: number): [number, number] => {
  const at = (a: number, b: number) => Math.min(1, Math.max(0, (t / hit - a) / (b - a)));
  return [1 - at(0.12, 0.4), at(0.45, 0.72)];
};

const M_PTS: [number, number][] = [[0, 2], [1, 2], [3, -1.2], [3.5, -1.2]], BIG_PTS: [number, number][] = [[0, 0], [1, 0], [3, 0.8], [3.5, 0.8]];
const graph = (o: { mark?: boolean; faint?: boolean; band?: boolean } = {}): Graph3 => ({
  x: { label: "t\\,(\\text{ms})", max: 3.5, ticks: [1, 2, 3], tScale: 1000 },
  y: { label: "v\\,(\\text{m/s})", min: -1.5, max: 2.5, ticks: [-1, 1, 2] },
  lines: [{ pts: M_PTS, tone: "body", name: "m", mark: o.mark }, { pts: BIG_PTS, tone: "b2", name: "M", faint: o.faint, mark: o.mark && !o.faint }],
  ...(o.band ? { band: { from: 1, to: 3, name: "זמן המגע" } } : {}),
  title: "הגרף בשאלה:",
});
const given: Row3[] = [
  { heb: "משטח אופקי חלק. התיבה", tex: "m = 0.5\\,\\text{kg}", then: "נעה אל M שעומדת." },
  { heb: "ההתנגשות אלסטית. הזמן בגרף באלפיות שנייה." },
];
const givenF: Row3[] = [{ heb: "משטח אופקי חלק:", tex: "m = 0.5\\,\\text{kg}" }, { heb: "מחליפים את M בתיבה", tex: "M'", then: "וההתנגשות שוב אלסטית." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v_m,\\ \\vec v_M", heb: "המהירויות של התיבות" }];
const LEG_F: Legend3[] = [
  { tone: "vel", tex: "\\vec F_M", heb: "הכוח השקול על M, בכיוון החיובי" },
  { tone: "force", tex: "\\vec F_m", heb: "הכוח השקול על m, בכיוון השלילי. האורך לא מראה את הגודל." },
];
const panel = (gv: Row3[], q: Row3[], g?: Graph3, legend = LEG): Panel3 => ({ given: gv, asked: q, legend, graph: g });
const crate = (id: string, at: V3, tone: "body" | "b2" | "paint2", tex: string, opacity?: number): Item =>
  ({ kind: "box", id, at, size: [W, W, W], tone, look: "crate", opacity, label: { tex, tone: "text", onBody: true } });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: "blur", floorShine: 0.3 },
  base,
  k,
  // 2 m/s → 2 mm (20 mm in the scene): the velocities in proportion
  scale: { vel: 0.001 * k },
  axis: { dir: [1, 0, 0] },
  growing: ["vm", "vM", "vm2", "vM2"],
  views: {
    flat: { target: [-0.001 * k, 0.003 * k, 0], dir: [0, 0, 1], span: [0.014 * k, 0.007 * k] },
    persp: { target: [-0.001 * k, 0.003 * k, 0], dir: [0.12, 0.1, 1], span: [0.014 * k, 0.007 * k] },
  },
  // the question's graph prints 1, 2, 3 ms and −1, 1, 2 m/s on its axes
  allowNumbers: ["1", "2", "3"],
  // the track and its bench run on beyond both sides of the picture, so the close-up holds the boxes alone
  unframed: ["track", "bench", "floor"],
  setting: () => [
    { kind: "track", id: "track", pts: [[-0.05 * k, 0, 0], [0.05 * k, 0, 0]], width: 0.005 * k, smooth: true },
    { kind: "box", id: "bench", at: [0, -0.0072 * k, -0.002 * k], size: [0.12 * k, 0.012 * k, 0.016 * k], tone: "soft", look: "wood" },
    { kind: "ground", id: "floor", y: -0.06 * k, center: [0, 0], size: [0.6 * k, 0.4 * k], rough: false },
  ],
  frame: (m, t, part) => {
    const s = m.state(t), swap = part === 5, a = swap ? s["swap.a"] : s.a, b = swap ? s["swap.b"] : s.b;
    /** One pair of boxes at one moment, `dx` aside, with the buffer and the velocities. */
    const pair = (a: { x: number; vx: number }, b: { x: number; vx: number }, dx: number, n: string): (Item | false)[] => {
      const A = boxM(a.x), B = boxBig(b.x), front = a.x * k + HALF, face = b.x * k - HALF;
      A[0] += dx; B[0] += dx;
      const [out, into] = swap ? swapFade(t, m.events["swap.hit"]) : [0, 0];
      return [
        crate(`m${n}`, A, "body", "m"),
        ...(swap ? [crate("oldM", B, "b2", "M", out), crate("M", B, "paint2", "M'", into)] : [crate(`M${n}`, B, "b2", "M", part === 0 ? 0.3 : undefined)]),
        { kind: "spring", id: `buffer${n}`, from: [front - BUMP + dx, Y, 0], to: [Math.min(front, face) + dx, Y, 0], coils: 5, radius: 0.0004 * k, wire: 0.00008 * k, tone: "line" },
        part !== 2 && Math.abs(a.vx) > 1e-6 && exact(scene, `vm${n}`, [A[0], W + 0.0008 * k, 0], [a.vx, 0, 0], "vel", "vel"),
        part !== 2 && part !== 0 && Math.abs(b.vx) > 1e-6 && exact(scene, `vM${n}`, [B[0], W + 0.0008 * k, 0], [b.vx, 0, 0], "vel", "vel"),
      ];
    };
    const items: Item[] = [];
    if (part === 4) {
      const z = m.state(afterTime(m.events.sep, t)), top = W + 0.0032 * k;
      items.push(...compact([...pair(a, b, -APART, ""), ...pair(z.a, z.b, APART, "2")]),
        { kind: "line", id: "divide", pts: [[DIVIDE, 0.0004 * k, 0], [DIVIDE, top + 0.001 * k, 0]], tone: "data", dashed: true },
        { kind: "label", id: "before", at: [DIVIDE - 0.0055 * k, top, 0], label: heb("לפני", "text"), offsetPx: [0, 0] },
        { kind: "label", id: "after", at: [DIVIDE + 0.0055 * k, top, 0], label: heb("אחרי", "text"), offsetPx: [0, 0] });
    } else items.push(...compact(pair(a, b, 0, "")));
    // the burst of the hit, at the face where the two boxes meet (the owner, 2026-12-30)
    if (part !== 4) { const boom = impact(scene, m, part, "boom", [a.x * k + HALF, Y, W / 2 + 0.0002 * k], t, m.events[swap ? "swap.hit" : "hit"], 0.0016 * k); if (boom) items.push(boom); }
    // ג: the net force on each box, from its middle, only while they touch
    if (part === 2 && b.x * k - HALF < a.x * k + HALF - 1e-9) {
      const z = W / 2 + 0.0002 * k, L = 0.0022 * k;
      items.push(asked("FM", [boxBig(b.x)[0], W + 0.0008 * k, z], [1, 0, 0], L, undefined, "vel"), asked("Fm", [boxM(a.x)[0], W + 0.0008 * k, z], [-1, 0, 0], L, undefined, "force"));
    }
    const BADGE: V3 = [part === 4 ? DIVIDE : swap ? -0.0005 * k : -0.001 * k, (part === 4 ? 0.0074 : 0.0062) * k, 0];
    const Q: [string, boolean][] = [["איך נעה m?", true], ["M = ?", false], ["\\bar F = ?", false], ["למה השיפועים שונים?", true], ["האם האנרגיה הקינטית נשמרה?", true], ["M'_{max} = ?", false]];
    const [q, hebrew] = Q[part];
    items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "עקבו אחרי הנקודה שזזה על הקו של m בגרף, ובאותו זמן אחרי התיבה עצמה. מתי המהירות לא משתנה? ומה קורה לתיבה כשהקו חוצה את הציר?",
      panel: panel(given, [{ heb: "תארו במילים איך נעה התיבה m בזמן שבגרף." }], graph({ mark: true, faint: true })),
      holds: (m) => [{ at: m.events.stop, label: "שימו לב לנקודה על הגרף", secs: 2 }],
    },
    {
      caption: "אין כוח חיצוני אופקי, אז התנע הכולל נשמר. עצרנו רגע לפני ההתנגשות ורגע אחריה: את כל המהירויות קוראים מהגרף, וחסרה רק מסה אחת.",
      panel: panel(given, [{ heb: "המסה של התיבה M:", tex: "M = ?" }], graph({ mark: true })),
      holds: (m) => [{ at: m.events.hit, label: "רגע לפני ההתנגשות", secs: 2.5 }, { at: m.events.sep, label: "רגע אחרי ההתנגשות", secs: 2.5 }],
    },
    {
      caption: "כאן רואים רק את המגע, לאט מאוד. הכוח הממוצע על M הוא שינוי התנע שלה חלקי זמן המגע. כמה זמן נמשך המגע לפי הגרף? שימו לב שהזמן באלפיות שנייה.",
      pace: 4000,
      panel: panel(given, [{ heb: "הכוח השקול הממוצע על M בזמן ההתנגשות:", tex: "\\bar F = ?" }], graph({ band: true }), LEG_F),
    },
    {
      caption: "השיפוע בגרף הוא התאוצה. בזמן המגע כל תיבה דוחפת את השנייה. מה החוק השלישי אומר על הכוחות, ומה החוק השני אומר כשהמסות שונות?",
      panel: panel(given, [{ heb: "הסבירו בעזרת חוקי ניוטון למה השיפועים שונים בגודל ובסימן." }], graph({ mark: true, band: true })),
    },
    {
      caption: "משמאל התיבות לפני ההתנגשות, ומימין אחריה. בהתנגשות אלסטית האנרגיה הקינטית הכוללת בשני הצדדים שווה. חשבו את שתיהן, ואל תשכחו ששתי התיבות נעות אחרי ההתנגשות.",
      to: (m) => m.events.hit,
      pace: 5000,
      panel: panel(given, [{ heb: "הוכיחו שההתנגשות אלסטית." }], { ...graph(), cursor: false }),
    },
    {
      caption: "הפעם במקום M עומדת תיבה אחרת. במקרה שבציור m ממשיכה קדימה אחרי ההתנגשות. עד איזו מסה של התיבה האחרת זה עוד יקרה? חשבו מתי המהירות של m אחרי ההתנגשות לא שלילית.",
      panel: panel(givenF, [{ heb: "המסה המרבית של", tex: "M'", then: "כך ש-m לא תשנה כיוון:" }, { tex: "M'_{max} = ?" }]),
    },
  ],
};
