import { arc, askLabel, joinSpecs, trackMotion } from "../kits";
import type { Model, Painter } from "../engine";

/**
 * 2023 q4: a smooth track: from the release height h down to A, then a vertical loop of radius R (from the trend line of
 * the table, R = 2mg/slope ≈ 0.157 m) from A through B and the top C to D. Spec 1: released from h = 1.0 m, one row of
 * the table. Spec 2 (part ה): released from h₁ = 2.5R, where the trend line crosses the h axis: the normal force at C
 * is zero and the speed there is √(g·R). The shape of the descent is not given (an arc of radius 1.5 m); on a smooth
 * track only the heights matter.
 */
const HS = [0.6, 0.8, 1.0, 1.2, 1.4], NS = [0.2, 0.55, 0.75, 0.95, 1.2];
const hm = HS.reduce((s, v) => s + v, 0) / 5, nm = NS.reduce((s, v) => s + v, 0) / 5;
const SL = HS.reduce((s, h, i) => s + (h - hm) * (NS[i] - nm), 0) / HS.reduce((s, h) => s + (h - hm) ** 2, 0);
const B0 = nm - SL * hm, MG = -B0 / 5, R = (2 * MG) / SL, H1 = -B0 / SL;
const Rd = 1.5;
const descent = (h: number) => { const a0 = Math.acos((Rd - h) / Rd); return arc(0, Rd, Rd, -a0, 0, 300); };
const loop = arc(0, R, R, 0, 1.5 * Math.PI, 450).slice(1);
const path = (h: number) => [...descent(h), ...loop];
const draw = (P: Painter, m: Model, t: number, h: number) => {
  P.ground(0, -1.4, 0.5);
  P.circle(0, R, 2, { fill: "line" }); P.mono(0, R, "O", { tone: "data", size: 10, dxPx: 8 });
  for (const [lab, x, y, dx, dy] of [["A", 0, 0, 0, 14], ["B", R, R, 12, 4], ["C", 0, 2 * R, 0, -10], ["D", -R, R, -12, 4]] as const) P.mono(x, y, lab, { tone: "data", size: 11, dxPx: dx, dyPx: dy });
  P.heb(0, 2 * R, "חיישן", { tone: "text", size: 11, dxPx: 30, dyPx: -12 });
  P.mono(-Math.sqrt(Rd * Rd - (Rd - h) ** 2), h, "P", { tone: "data", size: 11, dxPx: -10 });
  void m; void t;
};
export const iC = 300 + 300, iB = 300 + 150;
/** The two tracks of the model (release from 1.0 m, and from h₁), the loop radius and h₁, for the 3D scene. */
export const MAIN = path(1.0), LOW = path(H1);
export { R as RLOOP, H1, HS, NS, SL, B0 };
const one = trackMotion({
  id: "bagrut-2023-q4", path: path(1.0), points: { B: iB, C: iC },
  answers: { "v@C": [Math.sqrt(2 * 10 * (1.0 - 2 * R)), 2e-3] },
  view: { x0: -1.4, x1: 0.5, y0: -0.1, y1: 1.15 },
  parts: [
    { to: (m) => m.events.C, pace: 1.5, holds: (m) => [{ at: m.events.C, label: "C" }], caption: "הכדור משתחרר ועובר בראש הלולאה, בנקודה C. אילו כוחות פועלים עליו שם?", ask: (P, m, t) => { if (t >= m.events.C - 1e-9) askLabel(P, 0, 2 * R, "כוחות?", 14, -24); } },
    { to: (m) => m.events.C, pace: 1.5, caption: "ככל שמשחררים מגובה רב יותר, הכדור מהיר יותר ב-C. איך זה משנה את הכוח על החיישן?", ask: (P) => askLabel(P, 0, 2 * R, "N_C(h) = ?", 14, -24) },
    { to: (m) => m.events.end, pace: 1.5, caption: "כל שחרור מגובה אחר הוא נקודה אחת בדיאגרמה: הגובה והכוח שהחיישן הראה." },
    { to: (m) => m.events.end, pace: 1.5, caption: "הנקודות כמעט על קו ישר. איך מעבירים את הקו שמתאים להן ביותר?" },
    { to: (m) => m.events.C, pace: 1.5, caption: "השיפוע והחיתוך של הקו מספרים משהו על הכדור ועל הלולאה. מה?", ask: (P) => askLabel(P, R, R, "R, m = ?", 20, 0) },
    { to: (m) => m.events.C, pace: 1.5, caption: "הנורה נדלקת רק כשהכוח על החיישן מספיק גדול. מאיזה גובה צריך לשחרר?", ask: (P) => askLabel(P, -1.25, 0.6, "h_min = ?", 0, 0) },
  ],
  extra: (P, m, t) => draw(P, m, t, 1.0),
});
const low = trackMotion({
  id: "bagrut-2023-q4", path: path(H1), points: { C: iC },
  answers: { "v@C": [Math.sqrt(10 * R), 2e-3] },
  view: { x0: -1.4, x1: 0.5, y0: -0.1, y1: 1.15 },
  endIndex: iC,
  parts: [
    { to: (m) => m.events.C, pace: 1.5, holds: (m) => [{ at: m.events.C, label: "C" }], caption: "מהגובה שבו הקו חותך את הציר, הכוח על החיישן אפס. האם הכדור עומד ב-C?", ask: (P, m, t) => { if (t >= m.events.C - 1e-9) askLabel(P, 0, 2 * R, "v_C = ?", 14, -24); } },
  ],
  extra: (P, m, t) => draw(P, m, t, H1),
});
export const spec = joinSpecs("bagrut-2023-q4", [{ key: "h", spec: one, parts: [0, 1, 2, 3, 4, 5] }, { key: "l", spec: low, parts: [0] }]);
