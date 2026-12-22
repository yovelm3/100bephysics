import { askLabel, spinMotion } from "../kits";

/**
 * 2024 q3: a 2 kg body on a 1 m string from the end A of a 3 m arm AO that turns about the vertical axis OO'. The
 * string is at 30° to the vertical, so the circle's radius is R = 3 + 1·sin 30° = 3.5 m around the axis, and the rate
 * is the one the solution finds, f = (1/2π)·√(g tan 30° / R). Seen from the side: the axis at x = 0, A at x = 3.
 */
const g = 10, al = Math.PI / 6, a = 3, L = 1;
const R = a + L * Math.sin(al), f = Math.sqrt((g * Math.tan(al)) / R) / (2 * Math.PI);
const drop = L * Math.cos(al);
export const spec = spinMotion({
  id: "bagrut-2024-q3",
  r: R,
  period: 1 / f,
  laps: 1,
  answers: { a: [g * Math.tan(al), 1e-6] },
  view: { x0: -4.3, x1: 4.3, y0: -3.2, y1: 0.8 },
  parts: [
    { to: (mm) => mm.events.lap1, pace: 1, caption: "הגוף מסתובב עם המוט והחוט נוטה הצידה. אילו כוחות באמת פועלים עליו?" },
    { to: (mm) => mm.events.lap1, pace: 1, caption: "החוט נוטה ב-30° מהאנך. מה המתיחות בחוט?" },
    { to: (mm) => mm.events.lap1, pace: 1, caption: "ואם המתקן עומד? החוט תלוי ישר למטה. האם המתיחות משתנה?" },
    { to: (mm) => mm.events.lap1, pace: 1, caption: "איפה מרכז המעגל? לא מתחת ל-A, אלא על הציר. מה התדירות?" },
    { to: (mm) => mm.events.lap1, pace: 1, caption: "החוט נקרע ב-45 ניוטון. כמה מהר אפשר לסובב?" },
  ],
  draw: (P, c, _m, _t, part) => {
    P.line(0, 0.25, 0, -3, { tone: "line", w: 5 });
    const x = c.x, y = -drop, front = c.z < 0;
    P.line(0, 0, (a * c.x) / R, 0, { tone: "line", w: 4 });
    P.line(-R, y, R, y, { tone: "idle", w: 1, dash: "4 4" });
    P.line((a * c.x) / R, 0, x, y, { tone: "line", w: 1.4 });
    P.circle(x, y, front ? 8 : 6, { fill: front ? "body" : "soft" });
    P.mono(0, 0.25, "O", { tone: "data", size: 11, dyPx: -6 });
    P.mono(0, -3, "O'", { tone: "data", size: 11, dyPx: 14 });
    if (part === 0) askLabel(P, x, y, "?", 0, -24);
    if (part === 1 || part === 2) askLabel(P, (x + (a * c.x) / R) / 2, y / 2, "T = ?", 30, -6);
    if (part === 3) askLabel(P, 0, 0.6, "f = ?", 30, 0);
    if (part === 4) askLabel(P, 0, 0.6, "f_max = ?", 30, 0);
  },
});
