import { orbitSpec } from "./_space";

/**
 * 2020 q6: a lander on a circle 200 km above the Moon (r_S = 1.94·10⁶ m), v_A = √(GM_M/r_S) ≈ 1590 m/s.
 */
const G = 6.67e-11, MM = 7.35e22, RM = 1.74e6, gm = G * MM, r = RM + 2e5;
export const spec = orbitSpec({
  id: "bagrut-2020-q6", R: RM, r, gm, laps: 1,
  answers: { v: [Math.sqrt(gm / r), 0.01] },
  parts: [
    { caption: "בנקודה A גם כדור הארץ וגם הירח מושכים את הגשושית. מי חזק יותר, ופי כמה?", ask: "F_E / F_M = ?", at: "sat" },
    { caption: "הגשושית מקיפה את הירח במעגל. מי מספק את הכוח אל המרכז, וכמה מהר היא נעה?", ask: "v_A = ?", at: "sat" },
    { caption: "הירח מקיף את כדור הארץ, והגשושית מקיפה את הירח. אפשר להשוות ביניהם?", ask: "T_S ?", at: "center" },
    { caption: "מהמסלול ועד הקרקע במהירות אפס. כמה אנרגיה המנועים צריכים לקחת?", ask: "W = ?", at: "orbit" },
    { caption: "כדי להאט צריך כוח נגד התנועה. לאיזה כיוון המנוע צריך לפלוט את הגזים?", ask: "?", at: "sat" },
  ],
});
