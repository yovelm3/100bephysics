import { spec as base } from "../../animations/q/bagrut-2011-q5";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, compact, heb, over, tex } from "./_kit";

/**
 * 2011 q5 in 3D (batch 10): Amos 1 around the Earth, seen from above the pole. The satellite is the verified model's
 * (`base.formula()`: a circle whose period is one day). The Earth and the point A on it turn at the same rate (one turn a
 * day), so A is always under the satellite: the dashed line from the centre through A to the satellite. ד: another
 * satellite with half the period, on the circle that Kepler's third law gives. The Earth and both orbits are to one scale.
 * Rule 2 (space): the satellites are drawn far larger than they are.
 * Arrows: the speed is never given: fixed length. ג: the acceleration, toward the Earth, orange, fixed length. ה asks
 * which statement is wrong, two of them about speeds: no velocity there. Text never moves; no value of a height or a
 * period is shown.
 */
const k = 1e-6, R = 6.37e6, DAY = 86400, r = base.formula().state(0).b.x, r2 = r * (1 / 2) ** (2 / 3), SAT = 3.4;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** The second satellite (ד), two turns a day. */
export const secondAt = (t: number): V3 => P(r2 * Math.cos((4 * Math.PI * t) / DAY + 2.2), r2 * Math.sin((4 * Math.PI * t) / DAY + 2.2));

const given: Row3[] = [
  { heb: "עמוס 1 במסלול מעגלי, תמיד מעל אותה נקודה A." },
  { heb: "מסת כדור הארץ:", tex: "5.98 \\times 10^{24}\\,\\text{kg}" },
  { heb: "רדיוס כדור הארץ:", tex: "6.37 \\times 10^6\\,\\text{m}" },
];
const V: Legend3 = { tone: "vel", tex: "\\vec v", heb: "המהירות של הלוויין (האורך לא מראה את הגודל)" };
const A: Legend3 = { tone: "ask", tex: "\\vec a", heb: "התאוצה, אל מרכז כדור הארץ (האורך לא מראה את הגודל)" };
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = [V]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0, 0, 0], dir: [0, 1, 0.002], span: [2.4 * r * k, 2.4 * r * k] },
    persp: { target: [0, 0, 0], dir: [0, 1, 0.3], span: [2.4 * r * k, 2.4 * r * k] },
    flatLabel: "מבט מלמעלה (2D)",
  },
  setting: () => [{ kind: "ring", id: "orbit", center: [0, 0, 0], r: r * k, normal: "y", tone: "line", dashed: true }],
  frame: (m, t, part) => {
    const b = m.state(t).b, c = P(b.x, b.y), ang = (2 * Math.PI * t) / DAY, a = P(R * 1.02 * Math.cos(ang), R * 1.02 * Math.sin(ang)), s2 = secondAt(t), two = part === 3;
    const items: Item[] = compact([
      { kind: "planet", id: "earth", r: R * k, spin: ang },
      { kind: "sphere", id: "ptA", at: a, r: 0.7, tone: "paint" },
      !two && { kind: "line", id: "above", pts: [a, c], tone: "data", dashed: true },
      { kind: "sphere", id: "sat", at: c, r: SAT, over: R * k, tone: "body", look: "station", dir: [b.vx, 0, -b.vy] },
      part <= 1 && over(asked("v", c, [b.vx, 0, -b.vy], 10, undefined, "vel")),
      part === 2 && over(asked("a", c, [-c[0], 0, -c[2]], 12)),
      two && { kind: "ring", id: "orbit2", center: [0, 0, 0], r: r2 * k, normal: "y", tone: "ask", dashed: true },
      two && { kind: "sphere", id: "sat2", at: s2, r: SAT, over: R * k, tone: "paint2", look: "station", dir: [-Math.sin((4 * Math.PI * t) / DAY + 2.2), 0, -Math.cos((4 * Math.PI * t) / DAY + 2.2)] },
      part === 1 && { kind: "ring", id: "orbitAsk", center: [0, 0, 0], r: r * k * 1.003, normal: "y", tone: "ask", dashed: true },
    ]);
    const BADGE = P(0, r * 1.14);
    if (part === 4) items.push({ kind: "label", id: "ask", at: BADGE, label: heb("איזה היגד לא נכון?", "ask"), offsetPx: [0, 0] });
    else items.push(ask("ask", BADGE, ["T = ?", "h = ?", "a = ?", "h_2 = ?"][part], [0, 0]));
    if (two) items.push({ kind: "label", id: "n1", at: P(0, -r), label: heb("עמוס 1", "data"), offsetPx: [0, 14] }, { kind: "label", id: "n2", at: P(0, -r2), label: heb("הלוויין האחר", "data"), offsetPx: [0, 14] });
    else items.push({ kind: "label", id: "nE", at: P(0, -R * 1.3), label: tex("A", "data"), offsetPx: [0, 14] });
    return items;
  },
  parts: [
    {
      caption: "הנקודה הצהובה היא A. עקבו אחריה ואחרי הלוויין: מי משלים סיבוב ראשון? וכמה זמן לוקח לכדור הארץ להסתובב פעם אחת?",
      panel: panel(given, [{ heb: "זמן המחזור של עמוס 1, בשעות. נמקו." }]),
    },
    {
      caption: "רק הכבידה מחזיקה את הלוויין במעגל. היא קושרת בין הרדיוס לזמן המחזור. זכרו שהרדיוס נמדד מהמרכז, והגובה מפני כדור הארץ.",
      panel: panel(given, [{ heb: "הגובה של המסלול מעל פני כדור הארץ:", tex: "h = ?" }]),
    },
    {
      caption: "התאוצה תמיד אל מרכז כדור הארץ. אפשר למצוא אותה מהכבידה, או מהמעגל וזמן המחזור. שתי הדרכים צריכות להסכים.",
      panel: panel(given, [{ heb: "גודל התאוצה של עמוס 1:", tex: "a = ?" }], [A]),
    },
    {
      caption: "שני לוויינים מקיפים את אותו כדור הארץ. החוק השלישי של קפלר משווה ביניהם, בלי להתחיל את החישוב מהתחלה.",
      panel: panel([...given, { heb: "הלוויין האחר משלים הקפה ב-", tex: "12", then: "שעות." }], [{ heb: "הגובה של הלוויין האחר מעל פני כדור הארץ:", tex: "h_2 = ?" }], []),
    },
    {
      caption: "A והלוויין משלימים סיבוב באותו זמן, אבל אחד מהם רחוק יותר מהמרכז. מה שווה אצל שניהם, ומה לא?",
      panel: panel([
        { heb: "(1) התנועה של לוויין במסלול היא נפילה חופשית." },
        { heb: "(2) המהירות של A שווה בגודלה למהירות של עמוס 1." },
        { heb: "(3) המהירות הזוויתית של A שווה לזו של עמוס 1." },
      ], [{ heb: "איזה היגד לא נכון, ולמה?" }], []),
    },
  ],
};
