import { shmSpec } from "./_shm";

/**
 * 2020 q5: m₁ = 60 g on a vertical spring, pulled 20 cm down from equilibrium and released, T₁ = 0.5 s
 * (k = m₁·(4π)² ≈ 9.47 N/m). The question's y is positive down; the model's x is positive up, so A = −0.2 m.
 */
const m1 = 0.06, w = 4 * Math.PI;
export const spec = shmSpec({
  id: "bagrut-2020-q5",
  k: m1 * w * w, m: m1, A: -0.2, vertical: true, periods: 1.5,
  answers: { T: [0.5, 1e-9], vmax: [0.8 * Math.PI, 1e-9] },
  parts: [
    { caption: "משחררים ממנוחה בקצה התחתון. איפה המשקולת בזמן אפס, ומה זמן המחזור?", ask: "y(t) = ?" },
    { caption: "בדרך למעלה המשקולת עוברת בחצי הדרך למרכז. כמה מהר, ולאן?", ask: "v = ?" },
    { caption: "מדביקים משקולת נוספת, והמחזור ארוך יותר. כמה מסה נוספה?", ask: "m₂ = ?", clock: false },
    { caption: "עם המשקולת הנוספת הקפיץ מתארך יותר. כמה ירדה נקודת שיווי המשקל?", ask: "Δy = ?", at: "eq", clock: false },
    { caption: "ככל שהמשקולת רחוקה יותר מהמרכז, הקפיץ מושך אותה חזק יותר בחזרה. איך התאוצה תלויה בהעתק?", ask: "a(y) ?" },
  ],
});
