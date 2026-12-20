import { askLabel, spinMotion } from "../kits";

/**
 * 2025 q3: a 0.2 kg ball on two strings: A from the top of a turning rod at 37° to it, B horizontal 30 cm lower
 * (T_B = 3 N). The circle's radius is 0.3·tan 37°; the rate is the one the solution finds, f = (1/2π)·√(a/r) with
 * a = (T_B + T_A sin 37°)/m and T_A = mg/cos 37°. Seen from the side: the rod is the axis, the ball goes around it.
 */
const m = 0.2, g = 10, th = (37 * Math.PI) / 180, d = 0.3, TB = 3;
const r = d * Math.tan(th), TA = (m * g) / Math.cos(th), acc = (TB + TA * Math.sin(th)) / m;
const f = Math.sqrt(acc / r) / (2 * Math.PI);
export const spec = spinMotion({
  id: "bagrut-2025-q3",
  r,
  period: 1 / f,
  laps: 2,
  answers: { a: [4 * Math.PI ** 2 * 1.589045341685431 ** 2 * r, 0.01] },
  view: { x0: -0.55, x1: 0.55, y0: -0.48, y1: 0.12 },
  parts: [
    { to: (mm) => mm.events.lap2, pace: 3, caption: "הכדור מסתובב עם המוט, וחוט B אופקי. אילו כוחות פועלים על הכדור?" },
    { to: (mm) => mm.events.lap2, pace: 3, caption: "חוט A נוטה ב-37° מהמוט. מה המתיחות בחוט A?" },
    { to: (mm) => mm.events.lap2, pace: 3, caption: "המתיחות בחוט B היא 3 ניוטון. מה תדירות הסיבוב?" },
    { to: (mm) => mm.events.lap1 / 4, pace: 6, caption: "ברבע סיבוב: האם המתיחות בחוט A מבצעת עבודה על הכדור?" },
    { to: (mm) => mm.events.lap2, pace: 3, caption: "רוצים שחוט B יהיה רפוי והזווית תישאר 37°. האם לשנות את התדירות?" },
    { to: (mm) => mm.events.lap2, pace: 3, caption: "אם מסובבים מהר יותר באותו מסלול: האם המתיחות בחוט A משתנה?" },
  ],
  draw: (P, c, _m, _t, part) => {
    const top = 0, low = -d;
    P.line(0, 0.1, 0, -0.45, { tone: "line", w: 4 });
    P.line(-r, low, r, low, { tone: "idle", w: 1, dash: "4 4" });
    const x = c.x, front = c.z < 0;
    P.line(0, top, x, low, { tone: "line", w: 1.4 });
    P.line(0, low, x, low, { tone: "line", w: 1.4 });
    P.circle(x, low, front ? 8 : 6, { fill: front ? "body" : "soft" });
    P.mono(0.04, top, "A", { tone: "data", size: 11, anchor: "start", dyPx: -4 });
    P.mono(-0.04, low, "B", { tone: "data", size: 11, anchor: "end", dyPx: -6 });
    if (part === 0) askLabel(P, x, low, "?", 0, -24);
    if (part === 1) askLabel(P, x / 2, low / 2, "T_A = ?", 30, -6);
    if (part === 2) askLabel(P, 0, 0.08, "f = ?", 30, 0);
    if (part === 3) askLabel(P, x, low, "W = ?", 0, -24);
    if (part === 4) askLabel(P, 0, 0.08, "f ?", 30, 0);
    if (part === 5) askLabel(P, x / 2, low / 2, "T_A ?", 30, -6);
  },
});
