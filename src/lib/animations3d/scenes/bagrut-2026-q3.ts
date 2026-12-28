import { spec as base, h, iB, iC, iD, low, main, r, xE } from "../../animations/q/bagrut-2026-q3";
import type { Item, Legend3, Panel3, Pick3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, measure, tex, moving } from "./_kit";

/**
 * 2026 q3 in 3D (batch 3): a smooth toy track in a lab: from A down to B, around a vertical loop (r = 10 cm, center O,
 * C on the upper right, D at the top), then up to the end E (h = 30 cm), where the body leaves at 4 m/s, 37° above the
 * horizontal, and flies to the floor. Three verified stories (`base.formula()`, joined on one clock as in 2D): "t" the
 * whole track from A (א, ב, ד1), "l" the release from the least height H₁ (ד2), "f" the flight after E (ג, ה).
 * The track is the 2D model's own curve (the question does not give the shape of the descent or of the exit, only the
 * heights); its loop drifts sideways by a few centimeters, entry behind and exit in front, as on a real loop track, so
 * the two ends never lie on top of each other. The drift is across the picture (z) and changes no height or distance.
 * The model's point is where the body touches the track; the body (4 cm across) is drawn on the track's inner side,
 * and in the flight with the same offset it had at E, so its path is the model's.
 * Arrows: the speed at the floor is asked (ג), so the velocity has the exact direction and a fixed length in every part.
 * ב asks the direction of the acceleration at C, so no acceleration is drawn there (the tangent and the radius at C
 * as drawing aids); ד1 asks to draw the forces at D, so no force is drawn. Text never moves: the arrow has no label
 * (the legend names it), the points' names stand still, every badge has a fixed place.
 */
const k = 1;
export const R_BALL = 0.02, WIDTH = 0.04, DZ = 0.03;
/** Arc length along a path (the same sums as the 2D track model). */
const arcLen = (p: [number, number][]) => p.reduce<number[]>((a, q, i) => (i ? [...a, a[i - 1] + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])] : [0]), []);
const LM = arcLen(main), LL = arcLen(low);
const LOOP0 = iB, LOOP1 = iB + 600;
/** The sideways drift of the loop (see above): behind before B, in front after the loop, linear along the loop. */
const zOf = (s: number, L: number[]) => (s <= L[LOOP0] ? -DZ : s >= L[LOOP1] ? DZ : -DZ + (2 * DZ * (s - L[LOOP0])) / (L[LOOP1] - L[LOOP0]));
/** The track's inner normal at a point of a path (toward the side the body rides on). */
const normalAt = (p: [number, number][], i: number): [number, number] => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
};
const idxOf = (s: number, L: number[]) => { let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L[mid] <= s) lo = mid; else hi = mid; } return lo; };
const NE = normalAt(main, main.length - 1);
/** The body's center: on a track, the model's point lifted by the body's radius along the inner normal; in the flight, with E's offset. */
export const onTrack = (x: number, y: number, s: number, which: "main" | "low"): V3 => {
  const p = which === "main" ? main : low, L = which === "main" ? LM : LL, n = normalAt(p, idxOf(s, L));
  return [x + R_BALL * n[0], y + R_BALL * n[1], zOf(s, L)];
};
export const inFlight = (x: number, y: number): V3 => [x + R_BALL * NE[0], y + R_BALL * NE[1], DZ];
const track3 = (p: [number, number][], L: number[], step = 3): V3[] => p.filter((_, i) => i % step === 0 || i === p.length - 1).map(([x, y], j, arr) => { const i = p.indexOf(arr[j]); return [x, y, zOf(L[i], L)]; });
const MAIN3 = track3(main, LM);
/** For ד2: the low release, and the same exit as the main track (the question's track has one end E). */
const LOW3 = track3(low, LL);
const EXIT3: V3[] = main.slice(LOOP1 + 1).filter((_, i) => i % 3 === 0).map(([x, y]) => [x, y, DZ]);
const pt = (i: number, p = main, L = LM): V3 => [p[i][0], p[i][1], zOf(L[i], L)];
const O: V3 = [0, r, 0];

const given: Row3[] = [
  { heb: "מסילה חלקה עם לולאה אנכית. הרדיוס:", tex: "r = 10\\,\\text{cm}" },
  { heb: "הגוף משוחרר ממנוחה מ-A, בגובה", tex: "H", then: "מעל הקרקע." },
  { heb: "גובה הקצה E:", tex: "h = 30\\,\\text{cm}" },
  { heb: "המהירות ב-E:", tex: "V_E = 4\\,\\text{m/s}", then: "בזווית של 37° מעל האופק." },
];
const givenD: Row3[] = [...given, { heb: "במקרה אחר משחררים ממנוחה מגובה", tex: "H_1 < H" }];
/** ב: the question's four direction pictures 1–4 (the same arrows as the question's figure): C at the middle, O at the lower left. */
const PICKS: Pick3[] = [-90, -135, -110, 170].map((deg, i) => ({
  title: `תרשים ${i + 1}`,
  guides: [[16, 16, 84, 84], [16, 84, 84, 16]],
  dots: [{ at: [50, 50], tex: "C" }, { at: [20, 20], tex: "O" }],
  arrow: { from: [50, 50], deg },
}));
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (מתארך כשהגוף מאיץ ומתקצר כשהוא מאט)" }];
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = LEG): Panel3 => ({ given: gv, asked: q, legend });
/** Which story each part plays: the whole track, the low release, or the flight after E. */
const RUN = ["t", "t", "f", "t", "l", "f"] as const;

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  // the tracks are drawn per part (the low release in ד2), so the fixed picture holds them as structures (QA 2026-12-26:
  // on a phone the top of the low track was cut)
  framed: ["track", "lowTrack", "exitTrack"],
  views: {
    flat: { target: [0.6, 0.55, 0], dir: [0, 0, 1], span: [4.4, 1.4] },
    persp: { target: [0.6, 0.55, 0], dir: [0.1, 0.05, 1], span: [4.4, 1.4] },
  },
  setting: () => [{ kind: "ground", id: "floor", y: 0, center: [0.6, 0], size: [7, 3], rough: false }],
  frame: (m, t, part) => {
    const run = RUN[part], s = m.state(t)[`${run}:b`];
    const c = run === "f" ? inFlight(s.x, s.y) : onTrack(s.x, s.y, (s as unknown as { s: number }).s, run === "l" ? "low" : "main");
    // ג (owner, 2026-12-22): the velocity at the moment of impact stays drawn on the body at the floor (the model
    // freezes the body after landing, so the direction is the model's just before it)
    const landed = run === "f" && t >= m.events["f:land"] - 1e-9;
    const v = landed ? m.state(m.events["f:land"] - 1e-6)["f:b"] : s;
    const sp = Math.hypot(v.vx, v.vy);
    const items: Item[] = compact([
      run === "l"
        ? { kind: "track", id: "lowTrack", pts: LOW3, width: WIDTH, smooth: true, floorY: 0 }
        : { kind: "track", id: "track", pts: MAIN3, width: WIDTH, smooth: true, floorY: 0 },
      run === "l" && { kind: "track", id: "exitTrack", pts: EXIT3, width: WIDTH, smooth: true, floorY: 0 },
      { kind: "sphere", id: "body", at: c, r: R_BALL, tone: "body", look: "ball" },
      // at the floor the arrow ends at the point of impact (pointing into the floor it would be hidden by it)
      sp > 1e-6 && (landed ? asked("v", add(c, mul([v.vx / sp, v.vy / sp, 0], -0.42)), [v.vx, v.vy, 0], 0.42, undefined, "vel") : moving(scene, m, part, [`${run}:b`], "v", c, [v.vx, v.vy, 0], run === "f" ? 0.42 : 0.16, run === "f" ? { floor: 0 } : {})),
    ]);
    // the points' names, still, beside the track (outside the loop)
    const name = (id: string, at: V3, L: string, off: [number, number]) => items.push({ kind: "label", id, at, label: tex(L, "data"), offsetPx: off });
    if (run !== "l") {
      name("nA", pt(0), "A", [-14, -12]);
      name("nE", pt(main.length - 1), "E", [16, -10]);
    }
    const P = run === "l" ? low : main, L = run === "l" ? LL : LM;
    name("nB", pt(iB, P, L), "B", [0, 16]);
    name("nD", pt(iD, P, L), "D", [0, -16]);
    if (run !== "l") name("nC", pt(iC), "C", [16, -10]);
    items.push({ kind: "sphere", id: "O", at: O, r: 0.006, tone: "data" }, { kind: "label", id: "nO", at: O, label: tex("O", "data"), offsetPx: [12, 0] });
    if (part === 0) {
      items.push(...measure("H", [P[0][0] - 0.12, 0.005, 0], [P[0][0] - 0.12, P[0][1], 0], "H = ?", [-34, 0]));
      items.push({ kind: "dim", id: "hE", from: [xE + 0.1, 0.005, DZ], to: [xE + 0.1, h, DZ], text: "h" });
    }
    if (part === 1) {
      // drawing aids at C: the track's tangent and the radius to O (no acceleration: it is asked)
      const C = pt(iC), tn = normalAt(main, iC), tg: V3 = [tn[1], -tn[0], 0];
      items.push({ kind: "line", id: "tanC", pts: [add(C, mul(tg, -0.09)), add(C, mul(tg, 0.09))], tone: "soft", dashed: true });
      items.push({ kind: "line", id: "radC", pts: [C, O], tone: "soft", dashed: true });
      items.push(ask("askC", [0.35, 0.42, 0], "\\vec a_C\\;?", [0, 0]));
    }
    if (part === 2) {
      // the flight's path after E, dashed (owner, 2026-12-22): sampled from the verified model, E to the floor
      const T = m.events["f:land"], path: V3[] = [];
      for (let j = 0; j <= 40; j++) { const q = m.state((T * j) / 40)["f:b"]; path.push(inFlight(q.x, q.y)); }
      items.push({ kind: "line", id: "flightPath", pts: path, tone: "data", dashed: true });
      items.push({ kind: "dim", id: "hE", from: [xE - 0.1, 0.005, DZ], to: [xE - 0.1, h, DZ], text: "h" });
      if (t >= m.events["f:land"] - 1e-9) items.push(ask("askV", [m.state(m.events["f:land"])["f:b"].x, 0.22, DZ], "\\vec v = ?", [0, 0]));
    }
    if (part === 3) items.push(ask("askD", [0.35, 0.42, 0], "\\Sigma \\vec F_D\\;?", [0, 0]));
    if (part === 4) items.push(...measure("H1", [low[0][0] - 0.08, 0.005, 0], [low[0][0] - 0.08, low[0][1], 0], "H_1 = ?", [-34, 0]));
    if (part === 5) items.push(ask("askY", [1.7, 0.85, DZ], "y_{max}\\;?", [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      // slower than the 2D (owner, 2026-12-22: the body ran too fast to follow): the same verified motion, played 3 times slower
      pace: 6,
      caption: "מסילה חלקה ובלי התנגדות אוויר: האנרגיה המכנית נשמרת לאורך כל הדרך. מה יש לגוף ב-A, כשהוא במנוחה, ומה יש לו ב-E?",
      panel: panel(given, [{ heb: "הגובה של A מעל הקרקע:", tex: "H = ?" }]),
    },
    {
      caption: "בנקודה C התאוצה בנויה משני חלקים: אחד מסובב את הכיוון, אל המרכז, ואחד משנה את גודל המהירות, לאורך המשיק. האם הגוף ב-C מאט או מאיץ?",
      panel: { ...panel(given, [{ heb: "איזה מהתרשימים 1 עד 4 מתאר את כיוון התאוצה ב-C?" }], []), picks: PICKS },
      circle: { center: O, r },
    },
    {
      caption: "אחרי E יש רק כובד. פרקו את המהירות ב-E לשני רכיבים: האופקי לא משתנה, והאנכי משתנה כמו בזריקה כלפי מעלה מגובה h.",
      panel: panel(given, [{ heb: "מהירות הפגיעה בקרקע (גודל וכיוון):", tex: "\\vec v = ?" }]),
    },
    {
      caption: "בראש הלולאה הגוף הפוך. מי נוגע בו שם? רק המסילה, מלמעלה. ומה עוד פועל עליו תמיד?",
      panel: panel(givenD, [{ heb: "תרשים הכוחות על הגוף בנקודה D" }], []),
      circle: { center: O, r },
    },
    {
      continuous: true,
      caption: "המקרה הגבולי: בראש הלולאה המסילה כמעט לא דוחפת, והכובד לבדו מחזיק את הגוף על המעגל. מצאו את המהירות שם, ואז חזרו לאנרגיה.",
      panel: panel(givenD, [{ heb: "הגובה המינימלי שממנו הגוף לא מתנתק בלולאה:", tex: "H_1 = ?" }]),
      circle: { center: O, r },
    },
    {
      caption: "בשיא המעוף המהירות לא אפס: נשאר לגוף הרכיב האופקי. אם לגוף נשארה אנרגיה קינטית, מה זה אומר על הגובה שלו לעומת A?",
      panel: panel(given, [{ heb: "הגובה המרבי אחרי E: גדול מ-H, קטן ממנו או שווה לו?" }]),
    },
  ],
};
