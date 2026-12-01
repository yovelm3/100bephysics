import type { Painter } from "../engine";
import { spinMotion } from "../kits";
import { disk } from "./_space";

/**
 * 1991 q5: two satellites around the same star, at V and 2V. The ratios of the radii and of the periods are what is
 * asked, so the two orbits are never drawn next to each other (their sizes or lap times would give the answers).
 * Both orbits are shown schematically (labelled not to scale). In part ג a meteorite doubles the speed, and the
 * picture stops at the hit: the path after it is what is asked.
 */
const gm = 1, r = 8;
const T = 2 * Math.PI * Math.sqrt(r ** 3 / gm);
const HIT = 0.25; // laps
const pace = 8 / T;
// the second orbit is drawn SCHEMATICALLY (not to scale): its radius and speed are not the real ratios
const r2 = 5.2, T2 = 0.7 * T;

export const spec = spinMotion({
  id: "bagrut-1991-q5",
  r,
  period: T,
  laps: 1,
  gm,
  view: { x0: -22, x1: 22, y0: -10, y1: 13.5 },
  parts: [
    { to: () => T, pace, hideClock: true, caption: "לוויין אחד נע במהירות V, ולוויין שני במהירות 2V. לאיזה מהם רדיוס מסלול גדול יותר, ופי כמה?",
      holds: () => [{ at: 0.001 * T, label: "החוק השני של ניוטון: רק כוח הכבידה פועל, ויש תאוצה למרכז" }, { at: 0.5 * T, label: "אותו קשר נכון לכל לוויין. מה שונה ביניהם? המהירות" }] },
    { to: () => T, pace, hideClock: true, caption: "לאיזה לוויין זמן מחזור גדול יותר, ופי כמה?",
      holds: () => [{ at: 0.001 * T, label: "זמן המחזור: הזמן של הקפה אחת" }, { at: T, label: "הקפה אחת הושלמה. איזו דרך עבר הלוויין?" }] },
    { to: () => HIT * T, pace: 3 * pace, hideClock: true, caption: "מטאוריט פוגע בלוויין הראשון בכיוון התנועה, והמהירות מוכפלת. האם הלוויין ישתחרר מהכוכב?",
      holds: () => [{ at: 0.1 * T, label: "לפני הפגיעה: מסלול מעגלי, והמטאוריט מתקרב מאחור" }, { at: HIT * T, label: "רגע הפגיעה: הגודל של המהירות מוכפל, הכיוון לא משתנה" }] },
  ],
  draw: (P: Painter, c, _m, t, part) => {
    disk(P, 0, 0, 1);
    P.ring(0, 0, r, { tone: "idle", w: 1, dash: "5 5" });
    // the second satellite's orbit, schematic: both orbits stay visible
    P.ring(0, 0, r2, { tone: "idle", w: 1, dash: "5 5" });
    const a2 = (2 * Math.PI * t) / T2;
    P.circle(r2 * Math.cos(a2), r2 * Math.sin(a2), 5, { fill: "runner" });
    P.heb(-21, 4.4, "השרטוט אינו בקנה מידה", { tone: "text", size: 12, anchor: "end" });
    const hit = part === 2 && t >= HIT * T - 1e-6;
    const sx = P.sx(c.x), sy = P.sy(c.z);
    const speed = Math.hypot(c.vx, c.vz);
    const ux = c.vx / speed, uy = -c.vz / speed; // along the motion, in screen coordinates
    const ix = -c.x / r, iy = c.z / r;           // toward the center, in screen coordinates
    P.circle(c.x, c.z, 6, { fill: "body" });
    // velocity: V, and twice as long after the hit
    const len = hit ? 96 : 48;
    P.arrowScreen(sx, sy, sx + ux * len, sy + uy * len, { tone: "vel", w: 3 });
    P.textPx(sx + ux * (len + 15), sy + uy * (len + 15) + 5, hit ? "2V" : "V", { tone: "vel", size: 14, weight: 700 });
    // gravity toward the center, and the radius it lies on
    P.arrowScreen(sx, sy, sx + ix * 42, sy + iy * 42, { tone: "force", w: 3 });
    P.textPx(sx + ix * 30 + ux * 16, sy + iy * 30 + uy * 16 + 5, "FG", { tone: "force", size: 13, weight: 700 });
    P.path([[sx + ix * 46, sy + iy * 46], [P.sx(0) - ix * 16, P.sy(0) - iy * 16]], { tone: "idle", w: 1, dash: "3 3" });
    // the radial positive direction, beside the force and not on it: always toward the center
    const ax = sx - ux * 20, ay = sy - uy * 20;
    P.arrowScreen(ax, ay, ax + ix * 34, ay + iy * 34, { tone: "text", w: 1.5 });
    P.textPx(ax + ix * 34 - ux * 12, ay + iy * 34 - uy * 12 + 5, "+", { tone: "text", size: 14, weight: 700 });
    P.heb(-21, -7.2, "הציר הרדיאלי חיובי:", { tone: "text", size: 12, anchor: "end" });
    P.heb(-21, -8.6, "תמיד לכיוון מרכז המעגל", { tone: "text", size: 12, anchor: "end" });
    // the data
    P.heb(-21, part === 2 ? 10.8 : 8.6, part === 2 ? "לוויין 1: המטאוריט פוגע בו" : "לוויין 1: מהירות V", { tone: "text", size: 13, anchor: "end" });
    if (part < 2) P.heb(-21, 6.6, "לוויין 2: מהירות 2V", { tone: "text", size: 13, anchor: "end" });
    // what is asked, in one free spot on the right
    const ask = (text: string, row = 0) => P.textPx(P.sx(11.5), P.sy(4) + row * 24, text, { tone: "ask", size: 15, anchor: "start", weight: 700 });
    if (part === 0) ask("r1 / r2 = ?");
    if (part === 1) ask("T1 / T2 = ?");
    if (hit) P.heb(18, 1, "ישתחרר?", { tone: "ask", size: 15 });
    // the meteorite comes from behind along the tangent of the hit point, faster than the satellite
    if (part === 2 && t > 0.03 * T) {
      const back = (Math.max(0, HIT * T - t) / T) * 62;
      const mx = back + (hit ? 0.9 : 0.55), my = r;
      P.circle(mx, my, 4, { fill: "runner" });
      P.heb(mx, my + 1.4, "מטאוריט", { tone: "runner", size: 11 });
    }
  },
});
