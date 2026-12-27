import { askLabel } from "../kits";
import { orbitSpec } from "./_space";

/**
 * 2024 q6: Uranus (M = 86.98·10²⁴ kg, R = 26.1·10⁶ m, as in the answer sheet) with two moons on circles:
 * Miranda at r_M = 13·10⁷ m and Ariel at r_A = 19·10⁷ m. The model is Miranda's orbit; Ariel's place comes from the
 * same law (period from Kepler's third law, T_A = T_M·(r_A/r_M)^{3/2}), drawn on its own circle.
 */
const gm = 6.67e-11 * 86.98e24, R = 26.1e6, rM = 13e7, rA = 19e7;
const TM = 2 * Math.PI * Math.sqrt(rM ** 3 / gm), TA = TM * (rA / rM) ** 1.5;
export const spec = orbitSpec({
  id: "bagrut-2024-q6", R, r: rM, gm, laps: 1, span: rA,
  answers: { v: [Math.sqrt(gm / rM), 1] },
  extra: (P, _c, t) => {
    P.ring(0, 0, rA, { tone: "idle", w: 1, dash: "5 5" });
    const a = 0.8 * Math.PI + (2 * Math.PI * t) / TA;
    P.circle(rA * Math.cos(a), rA * Math.sin(a), 6, { fill: "runner" });
    P.heb(rA * Math.cos(a), rA * Math.sin(a), "אריאל", { tone: "text", size: 13, dyPx: -14 });
    P.heb(0, 0, "אורנוס", { tone: "text", size: 13, dyPx: 4 });
  },
  parts: [
    { caption: "מירנדה ואריאל מקיפים את אורנוס. כמה חזק מושך אורנוס גוף על פני השטח שלו?", ask: "g = ?", at: "planet" },
    { caption: "מירנדה נעה במעגל. לאן מכוונת התאוצה שלה, ומה הגודל שלה?", ask: "a_R = ?", at: "sat" },
    { caption: "כמה זמן לוקח למירנדה להקיף את אורנוס פעם אחת?", ask: "T_M = ?", at: "orbit" },
    { caption: "אריאל רחוק יותר. פי כמה ארוכה ההקפה שלו?", ask: "T_A / T_M = ?", at: "orbit" },
    { caption: "שני ירחים ואותו כוכב לכת: האם היחס בין ריבוע זמן המחזור לחזקה שלישית של הרדיוס זהה?", ask: "?", at: "center" },
  ],
});
void askLabel;
