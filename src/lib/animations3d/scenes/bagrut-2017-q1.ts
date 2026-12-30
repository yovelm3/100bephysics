import { spec as base } from "../../animations/q/bagrut-2017-q1";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, compact, exact, tex } from "./_kit";

/**
 * 2017 q1 in 3D (batch 4): a penalty kicked "Panenka" style on a football pitch, 11 m from the goal line, at
 * 11.5 m/s and 55° above the ground, toward the middle of a 2.44 m high goal. Every place is the verified model's
 * (`base.formula()`, a parabola in the plane of the kick, x along the pitch toward the goal, y up): the ball's center
 * is at (x, y + r) above the grass. P and Q are the 2D model's points (Q is the top).
 * Documented enlargement (rule 2): the ball is drawn 40 cm across (a real one is 22 cm, a few pixels on a phone in the
 * picture of the whole kick); the goal, the crossbar's height and the distance are to scale, so 2.44 m reads right.
 * The kicker is a realistic invented person from the Rocketbox library (owner, 2026-12-24) in a yellow jersey: his right
 * foot meets the ball under its back at t = 0 (`KICKER`), then follows through and he watches the ball; the pitch is mowed
 * in bands, with the goal area, the penalty area and a real net.
 * Arrows: no speed is asked, so the velocity is in exact proportion. ב1 compares the horizontal speeds at P and Q, and
 * ב2 the accelerations there: an arrow would be the answer, so those two parts show none. Text never moves: no labels on
 * moving arrows (the legend names them), the names of P and Q, the goal's measure and the badges stand still.
 */
const k = 1, D = 11, H = 2.44, RB = 0.2, DEPTH = 1.8, HALF = 3.66;
const g = 10, a = (55 * Math.PI) / 180, v0 = 11.5, vy0 = v0 * Math.sin(a);
/** The ball's center: the model's point, lifted by the drawn radius so it rests on the grass at the kick. */
export const ballAt = (x: number, y: number): V3 => [x, y + RB, 0];
/** Where the kicker stands, so that his right foot is under the back of the ball at the kick. */
export const KICKER: V3 = [-0.8, 0, -0.16];
const T_P = 0.4 * (vy0 / g), T_Q = vy0 / g;

const given: Row3[] = [
  { heb: "בעיטת עונשין: הכדור נע בפרבולה, במישור שניצב למגרש ולקו השער." },
  { heb: "המרחק מקו השער d, המהירות ההתחלתית", tex: "V_0", then: ", והזווית α מעל המגרש." },
  { heb: "התנגדות האוויר זניחה." },
];
const givenC: Row3[] = [
  given[0],
  { heb: "המרחק מקו השער:", tex: "d = 11\\,\\text{m}" },
  { heb: "המהירות:", tex: "V_0 = 11.5\\,\\text{m/s}", then: "בזווית" },
  { tex: "\\alpha = 55^\\circ" },
  { heb: "גובה השער:", tex: "h = 2.44\\,\\text{m}" },
];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec v", heb: "המהירות של הכדור" }];
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = LEG): Panel3 => ({ given: gv, asked: q, legend });
const WHITE = "soft" as const;
/** A box marked on the grass in front of the goal: `depth` from the goal line, `half` wide each side of the middle. */
const box6 = (id: string, depth: number, half: number): Item[] => [
  { kind: "box", id: `${id}Front`, at: [D - depth, 0.006, 0], size: [0.12, 0.012, 2 * half], tone: WHITE, look: "marking" },
  ...[-1, 1].map((sd, i): Item => ({ kind: "box", id: `${id}${i ? "R" : "L"}`, at: [D - depth / 2, 0.006, sd * half], size: [depth, 0.012, 0.12], tone: WHITE, look: "marking" })),
];

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "stadium" },
  base,
  k,
  // 11.5 m/s → 2.3 m
  scale: { vel: 0.2 },
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [6.3, 2.4, 0], dir: [0, 0, 1], span: [15, 6.2] },
    persp: { target: [6.3, 2.4, 0], dir: [0.25, 0.08, 1], span: [15, 6.2] },
  },
  // the goal line, the spot and the net run across the pitch (toward the viewer): the picture frames the kick and the goal's face
  unframed: ["goalLine", "spot", "netSide0", "netSide1", "netTop", "netBack", "postL", "postR", "bar", ...["six", "box"].flatMap((b) => [`${b}Front`, `${b}L`, `${b}R`])],
  setting: () => [
    { kind: "ground", id: "pitch", y: 0, center: [4, 0], size: [70, 56], rough: true, look: "pitch" },
    // the markings, white on the grass: the goal line, the goal area (5.5 m) and the penalty area (16.5 m), and the spot
    { kind: "box", id: "goalLine", at: [D, 0.006, 0], size: [0.12, 0.012, 54], tone: WHITE, look: "marking" },
    ...box6("six", 5.5, HALF + 5.5),
    ...box6("box", 16.5, HALF + 16.5),
    { kind: "box", id: "spot", at: [0, 0.006, 0], size: [0.24, 0.012, 0.24], tone: WHITE, look: "marking" },
    // the goal: two white posts, the crossbar at 2.44 m, and the net behind it
    { kind: "box", id: "postL", at: [D, H / 2, -HALF], size: [0.12, H, 0.12], tone: WHITE, look: "marking" },
    { kind: "box", id: "postR", at: [D, H / 2, HALF], size: [0.12, H, 0.12], tone: WHITE, look: "marking" },
    { kind: "box", id: "bar", at: [D, H, 0], size: [0.12, 0.12, 2 * HALF + 0.12], tone: WHITE, look: "marking" },
    { kind: "net", id: "netBack", corners: [[D + DEPTH, 0, -HALF], [D + DEPTH, 0, HALF], [D + DEPTH, H * 0.75, HALF], [D + DEPTH, H * 0.75, -HALF]], cell: 0.12 },
    { kind: "net", id: "netTop", corners: [[D, H, -HALF], [D, H, HALF], [D + DEPTH, H * 0.75, HALF], [D + DEPTH, H * 0.75, -HALF]], cell: 0.12 },
    ...[-HALF, HALF].map((z, i): Item => ({ kind: "net", id: `netSide${i}`, corners: [[D, 0, z], [D + DEPTH, 0, z], [D + DEPTH, H * 0.75, z], [D, H, z]], cell: 0.12 })),
  ],
  frame: (m, t, part) => {
    const s = m.state(t).b, c = ballAt(s.x, s.y);
    const T = m.events.land;
    const path: V3[] = Array.from({ length: 61 }, (_, i) => { const q = m.state((T * i) / 60).b; return ballAt(q.x, q.y); });
    const pq = part === 1 || part === 2;
    const items: Item[] = compact([
      pq && { kind: "line", id: "path", pts: path, tone: "line", dashed: true },
      ...(pq ? ([["P", T_P], ["Q", T_Q]] as [string, number][]).flatMap(([L, tt]): Item[] => {
        const q = m.state(tt).b, at = ballAt(q.x, q.y);
        return [{ kind: "sphere", id: `pt${L}`, at, r: 0.09, tone: "data" }, { kind: "label", id: `n${L}`, at, label: tex(L, "data"), offsetPx: [0, -22] }];
      }) : []),
      // the kicker, behind the spot, facing the goal: his right foot meets the ball at t = 0 and follows through
      { kind: "actor", id: "kicker", at: KICKER, height: 1.8, facing: 1, pose: "kick", phase: t, character: "footballer" },
      { kind: "sphere", id: "ball", at: c, r: RB, tone: "body", look: "football" },
      !pq && exact(scene, "v", c, [s.vx, s.vy, 0], "vel", "vel"),
      part === 3 && { kind: "dim", id: "h", from: [D + 0.4, 0, -HALF], to: [D + 0.4, H, -HALF], text: "2.44\\,\\text{m}" },
    ]);
    const BADGE: V3 = [4, 5.6, 0];
    items.push(ask("ask", BADGE, ["v_y(t)\\;?", "v_{x,P}\\;?\\;v_{x,Q}", "a_P\\;?\\;a_Q", "y = ?", "V > V_0\\;?"][part], [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "בזמן התעופה פועל על הכדור רק כוח הכובד, כלפי מטה. עקבו רק אחרי החלק האנכי של התנועה: עולה, מאט, נעצר בשיא, ויורד.",
      panel: panel(given, [{ heb: "איזה מהגרפים 1-4 מתאר את הרכיב האנכי של המהירות לפי הזמן?" }]),
    },
    {
      continuous: true,
      caption: "האם יש כוח שפועל על הכדור בכיוון האופקי? אם אין, מה קורה לרכיב האופקי של המהירות לאורך כל המסלול?",
      panel: panel(given, [{ heb: "הרכיב האופקי של המהירות ב-P לעומת Q: קטן, גדול או שווה?" }], []),
    },
    {
      continuous: true,
      caption: "התאוצה נקבעת לפי הכוח השקול חלקי המסה. איזה כוח פועל על הכדור ב-P, ואיזה ב-Q?",
      panel: panel(given, [{ heb: "התאוצה ב-P לעומת Q: קטנה, גדולה או שווה?" }], []),
    },
    {
      caption: "מהתנועה האופקית מוצאים מתי הכדור מגיע לקו השער. באותו רגע, מה הגובה שלו? משווים לגובה השער.",
      panel: panel(givenC, [{ heb: "האם הכדור נכנס לשער? הגובה בקו השער:", tex: "y = ?" }]),
    },
    {
      caption: "מהירות גדולה יותר באותה זווית: הכדור מגיע לקו השער מוקדם יותר, אבל גם עולה גבוה יותר. האם זה תמיד בגובה מתחת למשקוף?",
      panel: panel([...given.slice(0, 1), { heb: "אותו מרחק ואותה זווית, מהירות גדולה מ-", tex: "V_0" }], [{ heb: "האם הכדור נכנס בוודאות לשער? הסבירו בלי לחשב." }]),
    },
  ],
};
