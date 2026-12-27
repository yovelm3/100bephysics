import { body, type State } from "../engine";
type Acc = Record<string, [number, number]>;
import { askLabel, storySpec } from "../kits";

/**
 * 2023 q5: a smooth incline and a rough floor, μ = h/x_A = 0.4 (from the work-energy theorem). Scenario a: A released
 * from h = 0.6 m on an incline at 30° (the angle is not given and does not matter on a smooth incline), reaches the
 * bottom at √12 m/s and stops 1.5 m further. Scenario d: B (1.2 kg) arrives at 4 m/s and hits A (0.4 kg) at rest,
 * an elastic collision: B goes on at 2 m/s and A at 6 m/s, and friction stops each one. B starts 0.3 m before A so
 * that friction brings it to exactly 4 m/s at the hit. Scenario e: A from the same H on two inclines, α = 25° and
 * β = 50°: the same speed at the bottom.
 */
const g = 10, mu = 0.4, h = 0.6, th = Math.PI / 6, dec = mu * g, mA = 0.4, mB = 1.2;
const vBot = Math.sqrt(2 * g * h), xA = (vBot * vBot) / (2 * dec), L = h / Math.sin(th);
const down = (t: number) => [g * Math.sin(t) * Math.cos(t), -g * Math.sin(t) * Math.sin(t)] as [number, number];
const sl = down(th);
const flat = (s: State) => { const v = Math.hypot(s.b.vx, s.b.vy); s.b.vx = v; s.b.vy = 0; s.b.y = 0; };
const stop = (k: string) => (s: State) => { s[k].vx = 0; };
const d0 = 0.3, vIn = 4, v0 = Math.sqrt(vIn * vIn + 2 * dec * d0), tIn = (v0 - vIn) / dec;
const uB = ((mB - mA) / (mA + mB)) * vIn, uA = ((2 * mB) / (mA + mB)) * vIn;
const fr = (s: State): Acc => ({ A: [s.A.vx > 1e-12 ? -dec : 0, 0], B: [s.B.vx > 1e-12 ? -dec : 0, 0] });
const H = 0.4, aa = (25 * Math.PI) / 180, bb = (50 * Math.PI) / 180;
const tSl = (t: number) => Math.sqrt((2 * (H / Math.sin(t))) / (g * Math.sin(t)));
const sp = (s: State, k: string) => Math.hypot(s[k].vx, s[k].vy);
export const spec = storySpec({
  id: "bagrut-2023-q5",
  view: { x0: -1.3, x1: 2.6, y0: -0.3, y1: 1.0 },
  scale: 1,
  scenarios: {
    a: { init: { b: body(-L * Math.cos(th), h) }, phases: [
      { end: "bottom", acc: { b: sl }, dur: () => Math.sqrt((2 * L) / (g * Math.sin(th))), force: () => ({ b: sl }), until: (s) => s.b.y <= 0, jump: flat },
      { end: "stop", acc: { b: [-dec, 0] }, dur: (s) => s.b.vx / dec, force: (s) => ({ b: [s.b.vx > 0 ? -dec : 0, 0] }), until: (s) => s.b.vx <= 0, jump: stop("b") },
    ], record: { x: ["stop", (s) => s.b.x], v: ["bottom", (s) => s.b.vx] } },
    d: { init: { A: body(0.5, 0), B: body(0.5 - d0, 0, v0, 0) }, phases: [
      { end: "hit", acc: { A: [0, 0], B: [-dec, 0] }, dur: () => tIn, force: fr, until: (s) => s.B.x >= s.A.x, jump: (s) => { s.B.vx = uB; s.A.vx = uA; } },
      { end: "Bstop", acc: { A: [-dec, 0], B: [-dec, 0] }, dur: () => uB / dec, force: fr, until: (s) => s.B.vx <= 1e-9, jump: stop("B") },
      { end: "Astop", acc: { A: [-dec, 0], B: [0, 0] }, dur: (s) => s.A.vx / dec, force: fr, until: (s) => s.A.vx <= 1e-9, jump: stop("A") },
    ], record: { J: ["hit", (s) => mB * (s.B.vx - vIn)] } },
    e: { init: { p: body(-H / Math.tan(aa), H), q: body(1.4 - H / Math.tan(bb), H) }, phases: [
      { end: "q", acc: { p: down(aa), q: down(bb) }, dur: () => tSl(bb), force: (s) => ({ p: down(aa), q: s.q.y > 0 ? down(bb) : [0, 0] }), until: (s) => s.q.y <= 0, jump: (s) => { s.q.vx = 0; s.q.vy = 0; s.q.y = 0; } },
      { end: "p", acc: { p: down(aa), q: [0, 0] }, dur: () => tSl(aa) - tSl(bb), force: () => ({ p: down(aa), q: [0, 0] }), until: (s) => s.p.y <= 0 },
    ], record: { vp: ["p", (s) => sp(s, "p")] } },
  },
  order: { a: ["bottom", "stop"], d: ["hit", "Bstop", "Astop"], e: ["q", "p"] },
  answers: { "a.x": [xA, 1e-3], "d.J": [mB * (uB - vIn), 1e-6], "e.vp": [Math.sqrt(2 * g * H), 1e-3] },
  parts: [
    { to: (m) => m.events["a.stop"], pace: 0.6, caption: "הגוף מחליק במישור החלק ונעצר על המשטח המחוספס. איפה האנרגיה המכנית נשמרת?" },
    { to: (m) => m.events["a.stop"], pace: 0.6, caption: "המהירות גדלה בירידה וקטנה על המשטח. מה זה אומר על התנע?" },
    { to: (m) => m.events["a.stop"], pace: 0.6, caption: "הגוף A עובר 1.5 מטרים על המשטח עד שהוא נעצר. כמה חזק החיכוך?" },
    { to: (m) => m.events["a.stop"], pace: 0.6, caption: "גוף B כבד פי שלושה. האם הוא יעבור על המשטח יותר, פחות או אותו מרחק?" },
    { to: (m) => m.events["d.Astop"], pace: 0.6, holds: (m) => [{ at: m.events["d.hit"], label: "התנגשות" }], caption: "B פוגע ב-A, שעומד. מה קורה לתנע של B בהתנגשות?" },
    { to: (m) => m.events["e.p"], pace: 0.6, caption: "אותו גובה, שתי זוויות. מה גודל המתקף על הגוף עד תחתית המישור?" },
  ],
  draw: (P, m, t, part) => {
    const st = m.state(t);
    if (part <= 3) {
      P.line(-L * Math.cos(th) - 0.1, h + 0.1 * Math.tan(th), 0, 0, { tone: "line", w: 2 });
      P.ground(0, -1.3, 2.6);
      const b = st["a.b"], onSlope = b.y > 1e-6;
      P.block(b.x, b.y, { wPx: 26, hPx: 18, angle: onSlope ? -th : 0, label: part === 3 ? "B" : "A" });
      if (Math.hypot(b.vx, b.vy) > 1e-6) P.arrowPx(b.x, b.y + 0.18, b.vx * 12, -b.vy * 12, { tone: "vel", label: "v" });
      if (part === 2 && t >= m.events["a.stop"] - 1e-9) askLabel(P, xA / 2, 0, "μ = ?", 0, 30);
      if (part === 3 && t >= m.events["a.stop"] - 1e-9) askLabel(P, xA, 0, "x_B ? x_A", 0, 30);
      if (part <= 1) askLabel(P, -0.5, 0.8, part === 0 ? "E ?" : "p ?", 0, 0);
    } else if (part === 4) {
      P.ground(0, -1.3, 2.6);
      const A = st["d.A"], B = st["d.B"];
      P.block(A.x + 0.05, 0.05, { wPx: 18, hPx: 18, label: "A" });
      P.block(B.x - 0.07, 0.07, { wPx: 26, hPx: 26, label: "B" });
      if (B.vx > 1e-6) P.arrowPx(B.x - 0.07, 0.35, B.vx * 12, 0, { tone: "vel", label: "v_B" });
      if (A.vx > 1e-6) P.arrowPx(A.x + 0.05, 0.35, A.vx * 12, 0, { tone: "vel", label: "v_A" });
      P.arrowPx(2.2, 0.8, 30, 0, { tone: "data", label: "+" });
      if (t >= m.events["d.hit"] - 1e-9) askLabel(P, 0.5, 0.07, "J_B = ?", -20, -60);
    } else {
      P.ground(0, -1.3, 2.6);
      P.line(-H / Math.tan(aa) - 0.05, H + 0.05 * Math.tan(aa), 0, 0, { tone: "line", w: 2 });
      P.line(1.4 - H / Math.tan(bb) - 0.05, H + 0.05 * Math.tan(bb), 1.4, 0, { tone: "line", w: 2 });
      P.mono(0, 0, "α", { tone: "data", size: 12, dxPx: -30, dyPx: -6 });
      P.mono(1.4, 0, "β", { tone: "data", size: 12, dxPx: -18, dyPx: -8 });
      const p = st["e.p"], q = st["e.q"];
      P.block(p.x, p.y, { wPx: 22, hPx: 14, angle: p.y > 1e-6 ? -aa : 0, label: "" });
      P.block(q.x, q.y, { wPx: 22, hPx: 14, angle: q.y > 1e-6 ? -bb : 0, label: "" });
      askLabel(P, 0.7, 0.8, "J₁ ? J₂", 0, 0);
    }
  },
});
