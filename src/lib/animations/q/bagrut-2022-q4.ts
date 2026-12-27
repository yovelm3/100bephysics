import { body, type State } from "../engine";
type Acc = Record<string, [number, number]>;
import { askLabel, storySpec } from "../kits";

/**
 * 2022 q4: a body released from h₀ on a smooth slope (the question draws a curve; the model uses a straight slope at
 * 40°, since on a smooth track only the height matters), a rough BC of ℓ = 0.25 m with μ = 0.386 (from the trend line),
 * a smooth CD of 0.6 m and an elastic wall at D. It goes back over BC and up the slope to h₁ = h₀ − 2μℓ. h₀ = 1.491 m,
 * the trend line's cut with the height axis.
 */
const g = 10, h0 = 1.4914, mu = 0.3862, l = 0.25, cd = 0.6, th = (40 * Math.PI) / 180, dec = mu * g;
const L0 = h0 / Math.sin(th), dn = [g * Math.sin(th) * Math.cos(th), -g * Math.sin(th) * Math.sin(th)] as [number, number];
const h1 = h0 - 2 * mu * l, xD = l + cd;
const vB = Math.sqrt(2 * g * h0), vC = Math.sqrt(vB * vB - 2 * dec * l), vB2 = Math.sqrt(vC * vC - 2 * dec * l);
const tBC1 = (vB - vC) / dec, tBC2 = (vC - vB2) / dec, tUp = vB2 / (g * Math.sin(th));
const flat = (s: State) => { const v = Math.hypot(s.b.vx, s.b.vy); s.b.vx = v; s.b.vy = 0; s.b.y = 0; };
const up = (s: State) => { const v = Math.abs(s.b.vx); s.b.vx = -v * Math.cos(th); s.b.vy = v * Math.sin(th); s.b.y = 0; s.b.x = 0; };
const fr = (s: State): Acc => ({ b: [s.b.vx > 0 ? -dec : dec, 0] });
export const spec = storySpec({
  id: "bagrut-2022-q4",
  view: { x0: -2.0, x1: 1.1, y0: -0.3, y1: 1.8 },
  scale: 1,
  scenarios: {
    a: { init: { b: body(-L0 * Math.cos(th), h0) }, phases: [
      { end: "B", acc: { b: dn }, dur: () => Math.sqrt((2 * L0) / (g * Math.sin(th))), force: () => ({ b: dn }), until: (s) => s.b.y <= 0, jump: flat },
      { end: "C", acc: { b: [-dec, 0] }, dur: () => tBC1, force: fr, until: (s) => s.b.x >= l },
      { end: "D", acc: { b: [0, 0] }, dur: () => cd / vC, force: () => ({ b: [0, 0] }), until: (s) => s.b.x >= xD, jump: (s) => { s.b.vx = -s.b.vx; } },
      { end: "C2", acc: { b: [0, 0] }, dur: () => cd / vC, force: () => ({ b: [0, 0] }), until: (s) => s.b.x <= l },
      { end: "B2", acc: { b: [dec, 0] }, dur: () => tBC2, force: fr, until: (s) => s.b.x <= 0, jump: up },
      { end: "top", acc: { b: dn }, dur: () => tUp, force: () => ({ b: dn }), until: (s) => s.b.vy <= 1e-9 },
    ], record: { h1: ["top", (s) => s.b.y] } },
  },
  order: { a: ["B", "C", "D", "C2", "B2", "top"] },
  answers: { "a.h1": [h1, 1e-3] },
  parts: [
    { to: (m) => m.events["a.C"], pace: 0.6, holds: (m) => [{ at: m.events["a.B"], label: "B" }], caption: "הגוף מגיע לקטע המחוספס BC. מי פועל עליו שם, ולאיזה כיוון?" },
    { to: (m) => m.events["a.top"], pace: 0.6, holds: (m) => [{ at: m.events["a.D"], label: "D" }], caption: "בדרך לקיר ובחזרה הגוף עובר את הקטע המחוספס. כמה פעמים החיכוך עושה עבודה?" },
    { to: (m) => m.events["a.top"], pace: 0.6, caption: "בכל הלוך ושוב הגוף מאבד אותה כמות אנרגיה. איך זה משפיע על הגובה שאליו הוא מגיע?" },
    { to: (m) => m.events["a.top"], pace: 0.6, caption: "הנקודות בטבלה הן הגבהים בכל פעם. איך ייראו על מערכת צירים?" },
    { to: (m) => m.events["a.top"], pace: 0.6, caption: "אם הגובה יורד באותה כמות בכל פעם, איזה קו עובר הכי קרוב לנקודות?" },
    { to: (m) => m.events["a.top"], pace: 0.6, caption: "מה הגובה כשמספר המדידה הוא אפס, כלומר לפני שהחיכוך עשה משהו?" },
    { to: (m) => m.events["a.top"], pace: 0.6, caption: "השיפוע של הקו מספר כמה גובה הולך לאיבוד בכל פעם. מה הוא אומר על החיכוך?" },
    { to: (m) => m.events["a.top"], pace: 0.6, holds: (m) => [{ at: m.events["a.D"], label: "D" }], caption: "אחרי שציפו את הקיר הגוף חוזר נמוך יותר. מה הקיר עשה לאנרגיה שלו?" },
  ],
  draw: (P, m, t, part) => {
    const b = m.state(t)["a.b"];
    P.line(-L0 * Math.cos(th) - 0.1, h0 + 0.1 * Math.tan(th), 0, 0, { tone: "line", w: 2 });
    P.ground(0, -2.0, xD);
    P.line(0, 0, l, 0, { tone: "data", w: 4 });
    P.wall(xD, 0, 0.6, "right");
    P.mono(0, 0, "B", { tone: "data", size: 12, dyPx: 16 });
    P.mono(l, 0, "C", { tone: "data", size: 12, dyPx: 16 });
    P.mono(xD, 0, "D", { tone: "data", size: 12, dyPx: 16, dxPx: -8 });
    P.mono(-L0 * Math.cos(th), h0, "A", { tone: "data", size: 12, dxPx: -14 });
    const onSlope = b.x < -1e-6;
    P.block(b.x, b.y, { wPx: 18, hPx: 14, angle: onSlope ? -th : 0, label: "" });
    if (Math.hypot(b.vx, b.vy) > 1e-6) P.arrowPx(b.x, b.y + 0.2, b.vx * 6, -b.vy * 6, { tone: "vel", label: "v" });
    if (part === 0 && b.x >= 0) askLabel(P, b.x, b.y, "כוחות?", 0, -40);
    if (part === 1) askLabel(P, l / 2, 0, "W_f = ?", 0, 34);
    if (part >= 2 && part <= 6 && t >= m.events["a.top"] - 1e-9) askLabel(P, b.x, b.y, part === 5 ? "h₀ = ?" : part === 6 ? "μ = ?" : "h_n ?", -30, -10);
    if (part === 7) askLabel(P, xD, 0.4, "W_N ?", -30, 0);
  },
});
