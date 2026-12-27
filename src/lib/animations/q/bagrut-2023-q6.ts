import { orbitSpec } from "./_space";

/**
 * 2023 q6: Trappist-1 and its three nearest planets on circles. The star's mass comes from planet b
 * (r = 1.73·10⁹ m, T = 1.51 days): M = 4π²r³/(GT²) ≈ 1.80·10²⁹ kg. The model is planet b's orbit; c and d are drawn
 * on their own circles at the places that the same law gives (r_c from the table, r_d and both periods from Kepler).
 */
const G = 6.67e-11, DAY = 86400, rb = 1.73e9, rc = 2.36e9, Tb = 1.51 * DAY, Td = 4.05 * DAY;
const gm = (4 * Math.PI ** 2 * rb ** 3) / (Tb * Tb), M = gm / G;
const rd = rb * (Td / Tb) ** (2 / 3), Tc = Tb * (rc / rb) ** 1.5;
export const spec = orbitSpec({
  id: "bagrut-2023-q6", R: 0.08e9, r: rb, gm, laps: 1, span: rd,
  answers: { v: [Math.sqrt((G * M) / rb), 1] },
  extra: (P, _c, t) => {
    for (const [r, T, lab, a0] of [[rc, Tc, "c", 1.1], [rd, Td, "d", 2.3]] as const) {
      P.ring(0, 0, r, { tone: "idle", w: 1, dash: "5 5" });
      const a = a0 + (2 * Math.PI * t) / T;
      P.circle(r * Math.cos(a), r * Math.sin(a), 5, { fill: "runner" });
      P.mono(r * Math.cos(a), r * Math.sin(a), lab, { tone: "data", size: 12, dyPx: -12 });
    }
    P.mono(0, 0, "Trappist-1", { tone: "data", size: 11, dyPx: 22 });
  },
  parts: [
    { caption: "שלושה כוכבי לכת מקיפים את אותו כוכב. לפי החוק השלישי של קפלר: מה זמן המחזור של c והרדיוס של d?", ask: "T_c, r_d = ?", at: "orbit" },
    { caption: "כוכב לכת רחוק יותר: האם הוא נע מהר יותר?", ask: "v ?", at: "sat" },
    { caption: "הכבידה של הכוכב מאיצה את b אל המרכז. מה גודל התאוצה?", ask: "g_b = ?", at: "sat" },
    { caption: "אדם שעומד על b: האם המשקל שלו נקבע מהתאוצה הזו?", ask: "?", at: "sat" },
    { caption: "מזמן המחזור ורדיוס המסלול של b אפשר למצוא את המסה של הכוכב. מה היא?", ask: "M = ?", at: "center" },
    { caption: "חללית מקיפה את הכוכב וחללית אחרת את השמש, באותו רדיוס. איזו צריכה יותר אנרגיה כדי להימלט?", ask: "ΔE_I / ΔE_II = ?", at: "center" },
  ],
});
