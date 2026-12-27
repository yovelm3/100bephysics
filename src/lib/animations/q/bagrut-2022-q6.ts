import { orbitSpec } from "./_space";

/**
 * 2022 q6: lander 2 on a circle 260 km above the Moon (r₂ = 2.0·10⁶ m, GM from the formula sheet), the model of the
 * scene. Lander 1 is drawn on its own circle, r₁ = r₂·(10/9)^(2/3), with T₁ = (10/9)·T₂: nine laps of lander 1 take
 * as long as ten of lander 2.
 */
const G = 6.67e-11, MM = 7.35e22, RM = 1.74e6, r2 = RM + 2.6e5, gm = G * MM;
const T2 = 2 * Math.PI * Math.sqrt(r2 ** 3 / gm), r1 = r2 * (10 / 9) ** (2 / 3), T1 = (10 / 9) * T2;
export const spec = orbitSpec({
  id: "bagrut-2022-q6", R: RM, r: r2, gm, laps: 1, span: r1,
  answers: { a: [gm / (r2 * r2), 1e-3] },
  extra: (P, _c, t) => {
    P.ring(0, 0, r1, { tone: "idle", w: 1, dash: "5 5" });
    const a = 0.8 + (2 * Math.PI * t) / T1;
    P.circle(r1 * Math.cos(a), r1 * Math.sin(a), 5, { fill: "runner" });
    P.mono(r1 * Math.cos(a), r1 * Math.sin(a), "1", { tone: "data", size: 12, dyPx: -12 });
    P.heb(0, 0, "הירח", { tone: "data", size: 12, dyPx: 4 });
  },
  parts: [
    { caption: "בדרך לירח: כדור הארץ מושך את הטיל אחורה, והירח קדימה. איפה שתי המשיכות שוות?", ask: "x = ?", at: "center" },
    { caption: "שתי נחתות מקיפות את הירח. בזמן שנחתת 1 מקיפה תשע פעמים, נחתת 2 מקיפה עשר. מי רחוקה יותר?", ask: "r₁ / r₂ = ?", at: "orbit" },
    { caption: "המהירות של נחתת 2 קבועה בגודל, אבל הכיוון משתנה כל הזמן. האם יש לה תאוצה?", ask: "a = ?", at: "sat" },
    { caption: "הירח מושך את הנחתת, והנחתת מושכת את הירח. איזה חוק אומר שהמשיכות שוות?", ask: "?", at: "sat" },
    { caption: "הנחתת יורדת לפני הירח ועוצרת לרגע מעליו. לאן צריך לפלוט את הגז?", ask: "?", at: "center" },
  ],
});
