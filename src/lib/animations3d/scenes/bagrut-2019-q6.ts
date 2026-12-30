import { spec as base } from "../../animations/q/bagrut-2019-q6";
import type { Graph3, Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { over, ask, asked, compact, tex } from "./_kit";

/**
 * 2019 q6 in 3D: Apollo 11 in its circular parking orbit 190 km above the Earth (M = 5.98·10²⁴ kg, R = 6.37·10⁶ m).
 * Parts א–ג2: the Earth (NASA Blue Marble) and the orbit to the same scale (6.37 : 6.56), seen from above, the
 * spacecraft (Apollo's own shape, 2.5·10⁶ m long: drawn far larger than to scale, owner, 2026-12-30) on the verified 2D model's orbit at every moment; the 2D plane (x, y)
 * maps to (x, −z), as in 2015 q5. The speed is asked (א, ג1), so its arrow has the exact direction and a fixed length in
 * every part, with no moving label (the legend names it; text never moves, owner 2026-12-16).
 * No force arrow in ב: the part asks whether there is a net force, so an arrow would be the answer.
 * Parts ד–ה: a still picture of the question's own sketch, the line between the centers with the point D. Documented
 * scale change (CLAUDE.md, rule 2): the Earth and the Moon keep their true radii (6.37 : 1.74), but the distance between
 * the centers is drawn about 14 times shorter (28 units instead of 384), like the question's sketch, so both fit on a
 * phone. The question gives no distance, so nothing it says is changed. The two pulls at D are asked quantities (ד asks
 * their sum): exact directions, the same fixed length, which never tells which is larger.
 */
const k = 1e-6, R = 6.37e6, r = 6.56e6;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
const RM = 1.737; // the Moon's true radius (1.737·10⁶ m), world units
const XM = 28, XD = 19; // schematic: the Moon's center and the point D on the line (see above)
const D: V3 = [XD, 0, 0];

const given: Row3[] = [
  { heb: "מסת כדור הארץ:", tex: "5.98\\times10^{24}\\,\\text{kg}" },
  { heb: "רדיוס כדור הארץ:", tex: "6.37\\times10^{6}\\,\\text{m}" },
  { heb: "גובה מסלול הביניים מעל פני כדור הארץ:", tex: "h = 190\\,\\text{km}" },
  { heb: "מסת החללית:", tex: "m" },
];
const givenLine: Row3[] = [
  { heb: "רק כדור הארץ והירח משפיעים על החללית." },
  { heb: "המרחק ממרכז כדור הארץ ל-D:", tex: "r_E" },
  { heb: "המרחק מ-D למרכז הירח:", tex: "r_M" },
  { heb: "הכיוון החיובי: לכיוון כדור הארץ." },
];
const LEG: Record<string, Legend3> = {
  v: { tone: "vel", tex: "\\vec V", heb: "המהירות של החללית (האורך לא מראה את הגודל)" },
  e: { tone: "force", tex: "\\vec F_E", heb: "הכבידה של כדור הארץ (האורך לא מראה את הגודל)" },
  m: { tone: "contact", tex: "\\vec F_M", heb: "הכבידה של הירח (האורך לא מראה את הגודל)" },
};
const orbitPanel = (a: Row3[]): Panel3 => ({ given, asked: a, legend: [LEG.v] });
const linePanel = (a: Row3[]): Panel3 => ({ given: givenLine, asked: a, legend: [LEG.e, LEG.m] });

// the line picture of ד–ה, seen from above like the orbit
/**
 * After a correct answer only (owner, 2026-12-21): the net pull per kilogram along the line, from the Earth's surface
 * to the Moon's (positive toward the Earth, as the question sets it). The Moon's mass (7.35·10²² kg) and the distance
 * (3.84·10⁸ m) are not in the question: they only shape the curve, and no number is printed on the graph.
 */
const GM_E = 6.67e-11 * 5.98e24, GM_M = 6.67e-11 * 7.35e22, DEM = 3.84e8, R_M = 1.737e6;
const AFTER: Graph3 = {
  x: { label: "r", max: DEM - R_M, ticks: [] },
  y: { label: "\\Sigma F_G / m", min: -2, max: 10, ticks: [0] },
  lines: [{
    tone: "force",
    pts: Array.from({ length: 121 }, (_, i): [number, number] => {
      const x = R * Math.pow((DEM - R_M) / R, i / 120);
      return [x, GM_E / x ** 2 - GM_M / (DEM - x) ** 2];
    }),
  }],
  title: "השקול לפי המרחק ממרכז כדור הארץ (חיובי: לכיוון כדור הארץ)",
};
const LINE_VIEW: Scene3D["views"] = {
  flat: { target: [(XM + RM - R * k) / 2, 0, -2], dir: [0, 1, 0.002], span: [XM + R * k + RM + 3, 22] },
  persp: { target: [(XM + RM - R * k) / 2, 0, -2], dir: [0, 1, 0.3], span: [XM + R * k + RM + 3, 22] },
  flatLabel: "מבט מלמעלה (2D)",
};
const BADGE: V3 = [0, 0, -(r * k) - 1.6];

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: { vel: 0.00022 },
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.6 * r * k, 2.6 * r * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.5 * r * k, 2.5 * r * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [{ kind: "planet", id: "earth", r: R * k, spin: 0 }],
  frame: (m, t, part) => {
    if (part >= 4) {
      const items: Item[] = [
        { kind: "planet", id: "moon", r: RM, spin: 0, look: "moon", at: [XM, 0, 0] },
        { kind: "line", id: "centers", pts: [[0, 0, 0], [XM, 0, 0]], tone: "line", dashed: true },
        { kind: "sphere", id: "ship", at: D, r: 1.5, tone: "body", look: "apollo", dir: [1, 0, 0] },
        { kind: "label", id: "nameD", at: D, label: tex("D", "text"), offsetPx: [0, 26] },
        { kind: "label", id: "nameE", at: [0, 0, R * k], label: { heb: "כדור הארץ", tone: "text" }, offsetPx: [0, 18] },
        { kind: "label", id: "nameM", at: [XM, 0, RM], label: { heb: "הירח", tone: "text" }, offsetPx: [0, 18] },
        { kind: "dim", id: "rE", from: [0, 0, -7.6], to: [XD, 0, -7.6], text: "r_E" },
        { kind: "dim", id: "rM", from: [XD, 0, -7.6], to: [XM, 0, -7.6], text: "r_M" },
        // the positive direction, once: toward the Earth (the question says so)
        { kind: "arrow", id: "plus", from: [XD - 3, 0, 4.5], vec: [-4.5, 0, 0], tone: "line", label: tex("+", "text") },
        asked("FE", D, [-1, 0, 0], 4.5, undefined, "force"),
        asked("FM", D, [1, 0, 0], 4.5, undefined, "contact"),
      ];
      items.push(part === 4
        ? ask("askF", [XD, 0, -9.6], "\\Sigma F_G = ?", [0, -6])
        : ask("askG", [XD, 0, -9.6], "\\Sigma F_G(r)\\;?", [0, -6]));
      return items;
    }
    const b = m.state(t).b;
    const c = P(b.x, b.y);
    const pts: V3[] = [];
    if (t > 1e-9) for (let i = 0; i <= 120; i++) { const s = m.state((t * i) / 120).b; pts.push(P(s.x, s.y)); }
    const items: Item[] = compact([
      { kind: "ring", id: "orbit", center: [0, 0, 0], r: r * k, normal: "y", tone: "line", dashed: true },
      { kind: "sphere", id: "ship", at: c, r: 1.4, over: R * k, tone: "body", look: "apollo", dir: [b.vx, 0, -b.vy] },
      pts.length > 1 && { kind: "line", id: "trail", pts, tone: "line", dashed: true },
      over(asked("V", c, [b.vx, 0, -b.vy], 3.2, undefined, part === 0 || part === 2 ? "ask" : "vel")),
      { kind: "label", id: "nameH", at: P(0, -r), label: tex("h = 190\\,\\text{km}", "text"), offsetPx: [0, 22] },
    ]);
    const badge = ["V = ?", "\\Sigma \\vec F\\;?", "V(m)\\;?", "E(m)\\;?"][part];
    items.push(ask("askO", BADGE, badge, [0, -6]));
    return items;
  },
  parts: [
    {
      caption: "שיטה קבועה למסלול מעגלי: כוח הכבידה הוא הכוח הרדיאלי. וזהירות: הרדיוס של המסלול נמדד ממרכז כדור הארץ, לא מפני השטח.",
      continuous: true,
      panel: orbitPanel([{ heb: "גודל המהירות של החללית במסלול הביניים:", tex: "V = ?" }]),
    },
    {
      caption: "מהירות היא וקטור: יש לה גודל וגם כיוון. עקבו אחרי הכיוון של חץ המהירות לאורך הסיבוב. מה צריך לקרות כדי שגוף יהיה במצב התמדה?",
      continuous: true,
      panel: orbitPanel([{ heb: "האם התלמידה צודקת שהחללית במצב התמדה?" }]),
    },
    {
      caption: "כתבו את המשוואה לפני שאתם עונים, ובדקו: האם המסה של החללית נשארת בביטוי של המהירות, או שהיא מצטמצמת?",
      continuous: true,
      panel: orbitPanel([{ heb: "אם המסה הייתה גדולה יותר, גודל המהירות היה גדל, קטן או לא משתנה?" }]),
    },
    {
      caption: "זהירות עם הסימן! במסלול סביב כדור הארץ האנרגיה הכוללת שלילית. כשמספר שלילי 'גדל בגודלו', האם הוא גדל או קטן?",
      continuous: true,
      panel: orbitPanel([{ heb: "אם המסה הייתה גדולה יותר, האנרגיה המכנית הכוללת הייתה גדלה, קטנה או לא משתנה?" }]),
    },
    {
      caption: "שני כוחות על אותו קו, בכיוונים הפוכים. התחילו מהכיוון החיובי שנקבע בשאלה, ותנו לכל כוח סימן לפני שאתם מחברים.",
      still: 0,
      views: LINE_VIEW,
      note: "המרחק בין כדור הארץ לירח מצויר קצר בהרבה מהאמיתי, כמו בתרשים של השאלה.",
      panel: linePanel([{ heb: "השקול של כוחות הכבידה על החללית ב-D:", tex: "\\Sigma F_G = ?" }]),
    },
    {
      caption: "בדקו את הקצוות קודם: ליד כדור הארץ מי מושך חזק יותר, וליד הירח? ואז שאלו איפה בדרך השקול חייב לעבור דרך אפס.",
      still: 0,
      views: LINE_VIEW,
      note: "המרחק בין כדור הארץ לירח מצויר קצר בהרבה מהאמיתי, כמו בתרשים של השאלה.",
      afterGraph: AFTER,
      panel: linePanel([{ heb: "איזה מארבעת הגרפים בשאלה מתאר את השקול לפי המרחק r ממרכז כדור הארץ?" }]),
    },
  ],
};
