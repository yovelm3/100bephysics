import { askLabel, joinSpecs } from "../kits";
import { disk, orbitSpec } from "./_space";
import { keplerSpec } from "./_kepler";

/**
 * 2025 q6: Explorer 1 on an ellipse around the Earth: 2,515 km above the surface at the far point A, 354 km at the
 * near point B (M = 5.97·10²⁴ kg from the formula sheet, R = 6.37·10⁶ m). Parts ג–ה: another satellite on a circle with
 * a period of 100 minutes (r from Kepler's third law), and a circle 1,000 km higher (dashed).
 */
const gm = 6.67e-11 * 5.97e24, R = 6.37e6, rA = R + 2.515e6, rP = R + 0.354e6;
const r1 = Math.cbrt((gm * 6000 ** 2) / (4 * Math.PI ** 2)), r2 = r1 + 1e6;
const Tell = 2 * Math.PI * Math.sqrt(((rA + rP) / 2) ** 3 / gm);
const ell = keplerSpec({
  id: "bagrut-2025-q6", gm, rA, rP,
  view: { x0: -1.6 * rA, x1: 1.6 * rA, y0: -1.15 * rA, y1: 1.15 * rA },
  parts: [
    { to: (m) => m.events.apo, pace: 10 / Tell, hideClock: true, caption: "הלוויין עובר בנקודה A, הרחוקה, ובנקודה B, הקרובה. איפה הוא מהיר יותר?" },
    { to: (m) => m.events.peri, pace: 10 / Tell, hideClock: true, caption: "בדרך מ-A ל-B: האם כוח הכבידה מבצע עבודה על הלוויין?" },
  ],
  draw: (P, m, t, part) => {
    disk(P, 0, 0, R);
    const pts: [number, number][] = [];
    const a = (rA + rP) / 2, e = (rA - rP) / (rA + rP), b = a * Math.sqrt(1 - e * e);
    for (let i = 0; i <= 120; i++) { const E = (2 * Math.PI * i) / 120; pts.push([a * (Math.cos(E) - e), b * Math.sin(E)]); }
    P.poly(pts, { tone: "idle", fill: "none", w: 1, dash: "5 5" });
    P.mono(-rA, 0, "A", { tone: "data", size: 12, anchor: "end", dxPx: -10 });
    P.mono(rP, 0, "B", { tone: "data", size: 12, anchor: "start", dxPx: 10 });
    const s = m.state(t).b;
    P.circle(s.x, s.y, 6, { fill: "body" });
    const vs = 46 / Math.hypot(s.vx, s.vy);
    P.arrowPx(s.x, s.y, s.vx * vs, -s.vy * vs, { tone: "vel", label: "v" });
    if (part === 0) { askLabel(P, -rA, 0, "v_A ?", -10, -22); askLabel(P, rP, 0, "v_B ?", 10, -22); }
    if (part === 1) askLabel(P, s.x, s.y, "W ?", 16, -18);
  },
});
const circ = orbitSpec({
  id: "bagrut-2025-q6", R, r: r1, gm, laps: 1, span: r2,
  answers: { v: [Math.sqrt(gm / 7134238.815011949), 1] },
  extra: (P, _c, _t, part) => { if (part >= 1) P.ring(0, 0, r2, { tone: "idle", w: 1, dash: "2 6" }); },
  parts: [
    { caption: "לוויין אחר מקיף את כדור הארץ במעגל, בהקפה של 100 דקות. מה רדיוס המסלול?", ask: "r = ?", at: "orbit" },
    { caption: "מעבירים אותו למסלול מעגלי גבוה ב-1,000 ק\"מ. כמה עבודה צריך?", ask: "W = ?" },
    { caption: "במסלול הגבוה: האם זמן המחזור שווה ל-100 דקות, קצר יותר או ארוך יותר?", ask: "T ?" },
  ],
});
export const spec = joinSpecs("bagrut-2025-q6", [{ key: "e", spec: ell, parts: [0, 1] }, { key: "c", spec: circ, parts: [0, 1, 2] }]);
