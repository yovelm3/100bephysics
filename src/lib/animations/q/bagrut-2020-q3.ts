import { askLabel, spinMotion } from "../kits";

/**
 * 2020 q3: a traffic circle with five lanes (R = 16…32 m), seen from above. The model is the car in lane 1 at its top
 * speed, 11.31 m/s (T = 2π·16/11.31 ≈ 8.89 s). The cars in lanes 2–5 are drawn at their own top speeds from the table,
 * each angle 2π·t/T_i with T_i = 2π·R_i/v_i, so the inner car laps first.
 */
const RS = [16, 20, 24, 28, 32], VS = [11.31, 12.65, 13.86, 14.97, 16];
const TS = RS.map((r, i) => (2 * Math.PI * r) / VS[i]);
export const spec = spinMotion({
  id: "bagrut-2020-q3",
  r: RS[0],
  period: TS[0],
  laps: 1,
  answers: { v: [VS[0], 1e-6], a: [VS[0] ** 2 / RS[0], 1e-6] },
  view: { x0: -38, x1: 38, y0: -38, y1: 38 },
  parts: [
    { to: (m) => m.events.lap1, pace: 2, caption: "המכונית בנתיב הפנימי נעה במעגל. מה דוחף אותה כל הזמן אל המרכז?" },
    { to: (m) => m.events.lap1, pace: 2, caption: "למעלה ולמטה הכוחות מתאזנים. ומה קורה בכיוון המרכז?" },
    { to: (m) => m.events.lap1, pace: 2, caption: "במהירות הכי גבוהה החיכוך כבר בקצה שלו. איך זה קשור לרדיוס?" },
    { to: (m) => m.events.lap1, pace: 2, caption: "חמישה נתיבים, חמישה זוגות של מספרים. איך ייראו על מערכת צירים?" },
    { to: (m) => m.events.lap1, pace: 2, caption: "קו המגמה עולה בקו ישר. מה השיפוע שלו?" },
    { to: (m) => m.events.lap1, pace: 2, caption: "השיפוע הוא חיכוך כפול תאוצת הכובד. כמה גדול מקדם החיכוך?" },
    { to: (m) => m.events.lap1, pace: 2, caption: "חמש מכוניות, כל אחת במהירות הכי גבוהה שלה. מי תסיים סיבוב ראשונה?" },
  ],
  draw: (P, c, _m, t, part) => {
    P.ring(0, 0, 36, { tone: "line", w: 1.4 });
    P.ring(0, 0, 12, { tone: "line", w: 1.4 });
    for (const r of [18, 22, 26, 30, 34]) P.ring(0, 0, r, { tone: "idle", w: 1, dash: "6 5" });
    const many = part === 6;
    if (many) RS.forEach((r, i) => { const a = (2 * Math.PI * t) / TS[i]; P.block(r * Math.cos(a), r * Math.sin(a), { wPx: 12, hPx: 12, tone: i ? "runner" : "body", label: String(i + 1) }); });
    else P.block(c.x, c.z, { wPx: 14, hPx: 14, label: "1" });
    if (!many) P.arrowPx(c.x, c.z, c.vx * 2.4, -c.vz * 2.4, { tone: "vel", label: "v" });
    if (part === 0) askLabel(P, c.x, c.z, "כוחות?", 16, -16);
    if (part === 1) askLabel(P, 0, 0, "ΣF = ?", 0, 0);
    if (part === 2) askLabel(P, 0, 0, "v²(R) ?", 0, 0);
    if (part === 3) askLabel(P, 0, 0, "v² – R", 0, 0);
    if (part === 4) askLabel(P, 0, 0, "slope = ?", 0, 0);
    if (part === 5) askLabel(P, 0, 0, "μ_s = ?", 0, 0);
    if (part === 6) askLabel(P, 0, 0, "T₁ ? T₅", 0, 0);
  },
});
