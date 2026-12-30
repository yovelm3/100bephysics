import { spec as base } from "../../animations/q/bagrut-2011-q2";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb } from "./_kit";

/**
 * 2011 q2 in 3D (batch 10), in a lab: boxes on a table pulled through springs. The verified runs (`base.formula()`): the
 * end of each spring is drawn away slowly (2 cm/s) and the box stays at rest until the spring's pull reaches the largest
 * static friction: there each run stops and a sign says "on the verge of moving". א, ו: the empty box; ב, ג, ד, ה:
 * three setups side by side, with 1, 2 and 3 cylinders, so the longer stretch of the heavier box is seen.
 * The model's h.x is the stretch Δℓ: the spring's end is at the box's side + its natural length (6 cm) + Δℓ. A paper
 * tape under each spring marks the natural length.
 * Rule 2: the boxes are 10 cm long (the question gives no size); springs and stretches are to scale (k = 10 per metre).
 * Arrows: א asks for the force diagram: none. ו asks the friction: crimson, against the pull, fixed length, and nothing
 * else (the spring's equal pull beside it would give the answer). ד, ה: the spring's pull on each box, fixed length.
 * Text never moves.
 */
const k = 10, W = 0.1, HB = 0.06, D = 0.09, L0 = 0.06, TOP = 0.35, GAP = 0.27;
const X0 = [-0.04 - GAP - 0.03, -0.04 - 0.03, -0.04 + GAP - 0.03];
const P = (x: number, y: number, z = 0): V3 => [x * k, (TOP + y) * k, z * k];
/** The end of a spring for the model's stretch, for the box standing at `x0` (its middle). */
export const pullAt = (x0: number, dl: number): V3 => P(x0 + W / 2 + L0 + dl, 0.025);
export const laneX = X0;

const GRAPH: Graph3 = {
  title: "תרשים ב: ההתארכות לפי מספר הגלילים", cursor: false,
  x: { label: "n", max: 7, ticks: [1, 2, 3, 4, 5, 6] }, y: { label: "\\Delta\\ell\\,(\\text{m})", min: 0, max: 0.2, ticks: [0.04, 0.08, 0.12, 0.16] },
  lines: [{ pts: [[0.5, 0.06], [6.5, 0.18]], tone: "data" }],
};
const given: Row3[] = [
  { heb: "קופסה ריקה שמסתה", tex: "M", then: "על שולחן אופקי. קבוע הקפיץ:" }, { tex: "K" },
  { heb: "כל גליל במסה", tex: "m", then: ". מודדים את ההתארכות כשהקופסה על סף תנועה." },
];
const givenD: Row3[] = [...given, { heb: "נתון:", tex: "K = 12\\,\\text{N/m},\\ m = 80\\,\\text{g}" }];
const FE: Legend3 = { tone: "contact", tex: "\\vec F_e", heb: "הקפיץ מושך את הקופסה (האורך לא מראה את הגודל)" };
const FS: Legend3 = { tone: "force", tex: "\\vec f_s", heb: "החיכוך הסטטי על הקופסה (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [], graph: Graph3 | undefined = GRAPH): Panel3 => ({ given: gv, asked: q, legend, graph });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: P(0, 0.05), dir: [0, 0, 1], span: [9, 3] },
    persp: { target: P(0, 0.05), dir: [0.08, 0.1, 1], span: [9, 3] },
  },
  allowNumbers: ["0", "1", "2", "3", "4", "5", "6"],
  unframed: ["table", "legL", "legR"],
  setting: () => [
    { kind: "ground", id: "floor", y: 0, center: [0, 0], size: [16, 9], rough: false },
    { kind: "box", id: "table", at: P(0, -0.0125), size: [1.0 * k, 0.025 * k, 0.24 * k], tone: "soft", look: "wood" },
    ...([["legL", -0.46], ["legR", 0.46]] as const).map(([id, x]): Item => ({ kind: "box", id, at: [x * k, (TOP - 0.025) * k / 2, 0], size: [0.03 * k, (TOP - 0.025) * k, 0.2 * k], tone: "soft", look: "wood" })),
  ],
  frame: (m, t, part) => {
    const single = part === 0 || part === 5, lanes = single ? [{ n: 0, x: -0.05 }] : [1, 2, 3].map((n, i) => ({ n, x: X0[i] })), items: Item[] = [];
    for (const { n, x } of lanes) {
      const slip = m.events[`n${n}.slip`], dl = m.state(Math.min(t, slip))[`n${n}.h`].x, end = pullAt(x, dl), side = P(x + W / 2, 0.025), wall = 0.004;
      items.push(...compact([
        // an open box: a floor and four walls, the front one low, so the cylinders inside are seen
        { kind: "box", id: `floor${n}`, at: P(x, wall / 2 + 0.0005), size: [W * k, wall * k, D * k], tone: "body", look: "wood" },
        { kind: "box", id: `back${n}`, at: P(x, HB / 2, -D / 2 + wall / 2), size: [W * k, HB * k, wall * k], tone: "body", look: "wood" },
        { kind: "box", id: `front${n}`, at: P(x, HB * 0.17, D / 2 - wall / 2), size: [W * k, HB * 0.34 * k, wall * k], tone: "body", look: "wood" },
        ...[-1, 1].map((s): Item => ({ kind: "box", id: `side${n}${s}`, at: P(x + s * (W / 2 - wall / 2), HB / 2), size: [wall * k, HB * k, D * k], tone: "body", look: "wood" })),
        ...Array.from({ length: n }, (_, i): Item => ({ kind: "disc", id: `cyl${n}${i}`, at: P(x + (i - (n - 1) / 2) * 0.028, 0.05, 0), r: 0.012 * k, h: 0.044 * k, look: "weight" })),
        { kind: "spring", id: `spring${n}`, from: side, to: end, coils: 8, radius: 0.09, wire: 0.018, tone: "line" },
        { kind: "box", id: `handle${n}`, at: [end[0] + 0.03, end[1], 0], size: [0.06, 0.36, 0.36], tone: "paint" },
        // the measuring tape, and where a loose spring ends
        { kind: "box", id: `tape${n}`, at: P(x + W / 2 + 0.065, 0.001, 0.055), size: [1.25, 0.02, 0.18], tone: "soft", look: "paper" },
        { kind: "box", id: `rest${n}`, at: P(x + W / 2 + L0, 0.0035, 0.055), size: [0.025, 0.03, 0.2], tone: "data" },
        { kind: "box", id: `now${n}`, at: P(x + W / 2 + L0 + dl, 0.0035, 0.055), size: [0.025, 0.03, 0.2], tone: part === 1 || part === 2 ? "ask" : "force" },
        (part === 3 || part === 4) && asked(`Fe${n}`, P(x + W / 2, 0.072), [1, 0, 0], 0.55, undefined, "contact"),
        part === 5 && asked("f", P(x - W / 2, 0.008, D / 2 + 0.005), [-1, 0, 0], 0.8, undefined, "force"),
        !single && t >= slip - 1e-9 && { kind: "label", id: `verge${n}`, at: P(x + 0.03, -0.055, 0.12), label: heb("על סף תנועה", "data"), offsetPx: [0, 0] },
      ]));
    }
    const BADGE: V3 = P(0, single ? 0.13 : 0.16);
    const lab = (w: string) => items.push({ kind: "label", id: "ask", at: BADGE, label: heb(w, "ask"), offsetPx: [0, 0] });
    if (part === 0) lab("אילו כוחות על הקופסה?");
    if (part === 1) lab("מה השיפוע, ומה הוא אומר?");
    if (part === 2) items.push(ask("ask", BADGE, "\\Delta\\ell(n)\\;?", [0, 0]));
    if (part === 3) items.push(ask("ask", BADGE, "\\mu = ?", [0, 0]));
    if (part === 4) items.push(ask("ask", BADGE, "M = ?", [0, 0]));
    if (part === 5) items.push(ask("ask", BADGE, "f_s = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "הקפיץ נמתח ומושך, והקופסה בכל זאת לא זזה. מי עוצר אותה? זכרו גם את שני הכוחות בציר האנכי.",
      panel: panel(given, [{ heb: "תרשים הכוחות על הקופסה הריקה, עם השם של כל כוח." }], [], undefined),
    },
    {
      caption: "שלוש קופסאות, עם גליל אחד, שניים ושלושה. באיזו מהן צריך למתוח את הקפיץ יותר? השיפוע אומר כמה מתיחה מוסיף כל גליל.",
      panel: panel(given, [{ heb: "השיפוע של הגרף, והמשמעות הפיזיקלית שלו." }]),
    },
    {
      caption: "על סף תנועה הקופסה עוד במנוחה, והחיכוך הסטטי בדיוק בגבול שלו. כתבו שקילות בכל ציר, ובודדו את ההתארכות.",
      panel: panel(given, [{ heb: "הוכיחו:", tex: "\\Delta\\ell = \\frac{\\mu m g}{K}n + \\frac{\\mu M g}{K}" }]),
    },
    {
      caption: "בנוסחה מסעיף ג, מה שכופל את n הוא השיפוע. את השיפוע כבר מצאתם מהגרף. מה עוד נתון?",
      panel: panel(givenD, [{ heb: "מקדם החיכוך הסטטי:", tex: "\\mu = ?" }], [FE]),
    },
    {
      caption: "כשהקופסה ריקה אין בה גלילים בכלל. איפה בגרף רואים את המצב הזה, אם ממשיכים את הקו עד הציר האנכי?",
      panel: panel(givenD, [{ heb: "המסה של הקופסה הריקה:", tex: "M = ?" }], [FE]),
    },
    {
      stress: "חיכוך",
      caption: "הפעם הקפיץ מתוח רק קצת, והקופסה רחוקה מסף התנועה. חיכוך סטטי הוא לא תמיד המקסימלי: כמה חיכוך צריך כדי שהיא תישאר במנוחה?",
      panel: panel([...givenD, { heb: "הקופסה ריקה, וההתארכות:", tex: "\\Delta\\ell = 0.02\\,\\text{m}" }], [{ heb: "גודל כוח החיכוך על הקופסה:", tex: "f_s = ?" }], [FS], undefined),
    },
  ],
};
