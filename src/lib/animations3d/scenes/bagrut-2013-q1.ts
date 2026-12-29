import { spec as base } from "../../animations/q/bagrut-2013-q1";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { SKETCH_NOTE, ask, asked, compact, heb, tex } from "./_kit";

/**
 * 2013 q1 in 3D (batch 6): two motorboats, א (yellow) and ב (green), sail on straight parallel lanes of a lake, from
 * the same start line, as the question's position graph says. Every place is the verified model's (`base.formula()`):
 * ב sails at a steady speed to 3 km at 150 s, then slows evenly (0.1875 m/s², the answer of ד) and reaches 4 km at
 * 230 s; א sails steadily to 1 km at 150 s, then faster, also reaching 4 km at 230 s.
 * Rule 2 (documented enlargement): on a 4 km lake a boat is a speck, so both boats are drawn 400 m long (about sixty
 * times life size); the point that moves is the middle of each hull at the waterline, exactly the model's x.
 * Arrows: ה asks to mark ב's final speed on its graph, and the speeds give the averages of ב: both velocities have a
 * fixed length in every part (the length would show the speeds). Text never moves: the arrows carry no labels (the
 * legend names them), the names are painted on the hulls, and every badge stands still.
 */
const k = 0.01, BOAT = 400, ZA = -120, ZB = 120, WL = 0.02;
const P = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
/** The middle of each hull at the waterline: the model's x, on its lane. */
export const boatA = (x: number): V3 => [x * k, WL, ZA * k];
export const boatB = (x: number): V3 => [x * k, WL, ZB * k];

const M0 = base.formula();
const ts = Array.from({ length: 47 }, (_, i) => i * 5);
/** The question's graph: the places of the boats (km) against the time (s), from the verified model. */
const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 250, ticks: [50, 100, 150, 200, 250] },
  y: { label: "x\\,(\\text{km})", min: 0, max: 4.5, ticks: [1, 2, 3, 4] },
  lines: [
    { pts: ts.map((t) => [t, Math.round(M0.state(t).a.x / 10) / 100] as [number, number]), tone: "paint", name: "א" },
    { pts: ts.map((t) => [t, Math.round(M0.state(t).b.x / 10) / 100] as [number, number]), tone: "paint2", name: "ב" },
  ],
  title: "הגרף בשאלה:",
};
const EMPTY: Graph3 = { x: { label: "t\\,(\\text{s})", max: 250, ticks: [50, 100, 150, 200, 250] }, y: { label: "v_B", min: 0, max: 1 }, lines: [], title: "מערכת צירים לשרטוט:" };
const given: Row3[] = [
  { heb: "הגרף: המקום של שתי הסירות כפונקציה של הזמן." },
  { heb: "הסירות נעות במסלולים ישרים ומקבילים, מאותו קו זינוק." },
];
const givenC: Row3[] = [...given, { heb: "מהרגע", tex: "t = 150\\,\\text{s}", then: "ועד 230 שניות סירה ב נעה בתאוצה קבועה." }];
const LEG: Legend3[] = [{ tone: "vel", tex: "\\vec V", heb: "המהירות של כל סירה, מעליה (האורך לא מראה את הגודל)" }];
const panel = (gv: Row3[], q: Row3[], more?: Partial<Panel3>): Panel3 => ({ given: gv, asked: q, legend: LEG, graph: GRAPH, ...more });

const SETTING: Item[] = [
  // the shore around the lake, so the picture has land under the water line
  { kind: "ground", id: "shore", y: 0, center: [2000 * k, -200 * k], size: [9000 * k, 3000 * k], rough: true },
  { kind: "box", id: "lake", at: [2050 * k, WL - 0.05, 0], size: [4900 * k, 0.1, 760 * k], tone: "soft", look: "water" },
  { kind: "pin", id: "start", at: P(0, 2, 330), h: 60 * k, tone: "data", label: tex("x = 0", "data") },
  { kind: "pin", id: "km4", at: P(4000, 2, 330), h: 60 * k, tone: "data", label: tex("4\\,\\text{km}", "data") },
];

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: {},
  base,
  k,
  scale: {},
  axis: { dir: [1, 0, 0] },
  unframed: ["lake", "shore"],
  // the numbers printed on the question's graph (time 50 to 250 s, places 1 to 4 km) and the start line
  allowNumbers: ["0", "1", "2", "3", "4", "50", "100", "200", "250"],
  views: {
    flat: { target: P(2000, 100), dir: [0, 0, 1], span: [4400 * k, 600 * k] },
    persp: { target: P(2000, 100), dir: [0.12, 0.1, 1], span: [4400 * k, 600 * k] },
  },
  setting: () => SETTING,
  frame: (m, t, part) => {
    const s = m.state(t), top = 0.34 * BOAT;
    const items: Item[] = compact([
      { kind: "vehicle", id: "boatA", at: boatA(s.a.x), len: BOAT * k, look: "boat", tone: "paint", facing: 1, label: { heb: "א", tone: "text", onBody: "only" } },
      { kind: "vehicle", id: "boatB", at: boatB(s.b.x), len: BOAT * k, look: "boat", tone: "paint2", facing: 1, label: { heb: "ב", tone: "text", onBody: "only" } },
      asked("vA", P(s.a.x, top + 40, ZA), [1, 0, 0], 1.6, undefined, "vel"),
      asked("vB", P(s.b.x, top + 40, ZB), [1, 0, 0], 1.6, undefined, "vel"),
    ]);
    const BADGE = P(2000, 520);
    const Q: [string, boolean, boolean][] = [
      ["מהי מהירות ממוצעת?", true, true],
      ["של מי המהירות הממוצעת גדולה יותר?", true, t >= m.events.end - 1e-9],
      ["האם התאוצה של ב חיובית או שלילית?", true, true],
      ["a_B = ?", false, true],
      ["v_B(t)\\ ?", false, true],
    ];
    const [q, hebrew, show] = Q[part];
    if (show) items.push(hebrew ? { kind: "label", id: "ask", at: BADGE, label: heb(q, "ask"), offsetPx: [0, 0] } : ask("ask", BADGE, q, [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "כל סירה עוברת דרך מסוימת בזמן מסוים. מהירות ממוצעת לא מתעניינת במה שקרה באמצע, רק בהתחלה ובסוף.",
      panel: panel(given, [{ heb: "הגדירו את המושג \"מהירות ממוצעת\"." }]),
    },
    {
      continuous: true,
      caption: "שתי הסירות יוצאות יחד מאותו קו ומגיעות יחד לאותו מקום. כמה דרך עברה כל אחת, ובכמה זמן?",
      panel: panel(given, [{ heb: "ב-230 שניות: המהירות הממוצעת של א גדולה מזו של ב, קטנה ממנה או שווה לה?" }]),
    },
    {
      caption: "בגרף המקום, השיפוע הוא המהירות. מ-150 שניות הקו של ב מתעקם. האם השיפוע שלו גדל או קטן?",
      panel: panel(givenC, [{ heb: "האם התאוצה של סירה ב חיובית או שלילית? נמקו." }]),
    },
    {
      caption: "ידוע איפה ב נמצאת ב-150 שניות ומה המהירות שלה שם, וידוע איפה היא ב-230 שניות. איזו משוואת מקום מחברת ביניהם?",
      panel: panel(givenC, [{ heb: "גודל התאוצה של סירה ב מהרגע", tex: "t = 150\\,\\text{s}", then: ":" }, { tex: "a_B = ?" }]),
    },
    {
      continuous: true,
      caption: "בהתחלה ב שטה במהירות קבועה, ואחר כך מאטה בקצב קבוע. איך נראה כל קטע בגרף מהירות לפי זמן?",
      note: SKETCH_NOTE,
      panel: panel(given, [{ heb: "שרטטו גרף מדויק של המהירות של סירה ב כפונקציה של הזמן, וציינו עליו את המהירות הסופית." }], { drawOn: EMPTY }),
    },
  ],
};
