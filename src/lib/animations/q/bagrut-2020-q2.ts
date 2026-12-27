import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2020 q2: two slopes at 36.87° (sin 0.6, cos 0.8) meeting at a pulley 3 m up. m₂ (4 kg) on the left, m₁ (1 kg) on the
 * right, μ_k = 0.2. Scenario a: from rest, m₂ down and m₁ up at 2 m/s² for 1 s. Scenario b: m₁ moves down its slope at
 * 2.6 m/s and slows at 5.2 m/s² (friction against the motion on both), stopping after 0.5 s.
 */
const c = 0.8, sn = 0.6, top = 3, a = 2, ad = 5.2, v0 = 2.6;
const L = (s: number) => [-s * c, top - s * sn] as const;
const Rt = (s: number) => [s * c, top - s * sn] as const;
const dirL: [number, number] = [-c, -sn], dirR: [number, number] = [-c, sn];
const mul = (d: [number, number], k: number): [number, number] => [d[0] * k, d[1] * k];
export const spec = storySpec({
  id: "bagrut-2020-q2",
  view: { x0: -4.4, x1: 4.4, y0: -0.3, y1: 3.6 },
  scale: 4,
  scenarios: {
    a: {
      init: { A: body(...L(1.5)), B: body(...Rt(3)) },
      phases: [{ end: "go", acc: { A: mul(dirL, a), B: mul(dirR, a) }, dur: () => 1, force: () => ({ A: mul(dirL, a), B: mul(dirR, a) }), until: (_s, t) => t >= 1 - 1e-12 }],
      record: { a: ["go", (s) => Math.hypot(s.A.vx, s.A.vy)] },
    },
    b: {
      init: { A: body(...L(3), ...mul(dirL, -v0)), B: body(...Rt(1.5), ...mul(dirR, -v0)) },
      phases: [{ end: "stop", acc: { A: mul(dirL, ad), B: mul(dirR, ad) }, dur: () => v0 / ad, force: () => ({ A: mul(dirL, ad), B: mul(dirR, ad) }), until: (s) => s.B.vx <= 1e-9, jump: (s) => { s.A.vx = 0; s.A.vy = 0; s.B.vx = 0; s.B.vy = 0; } }],
      record: { d: ["stop", (s) => s.B.x - Rt(1.5)[0]] },
    },
  },
  order: { a: ["go"], b: ["stop"] },
  answers: { "a.a": [a, 1e-3], "b.d": [(c * v0 * v0) / (2 * ad), 1e-3] },
  parts: [
    { to: (m) => m.events["a.go"], pace: 1, caption: "m2 כבד יותר ויורד, m1 עולה. על כל אחד: כובד, נורמלי, חוט וחיכוך. לאן החיכוך?" },
    { to: (m) => m.events["a.go"], pace: 1, caption: "לכל גוף שני כיוונים: לאורך המדרון וניצב לו. מה קורה בכל אחד?" },
    { to: (m) => m.events["a.go"], pace: 1, caption: "התאוצה ידועה. כמה חזק החיכוך צריך להיות כדי שתצא בדיוק כזו?" },
    { to: (m) => m.events["b.stop"], pace: 1, caption: "עכשיו m1 נדחף במורד והכול נע הפוך. החיכוך מתהפך. כמה מהר המערכת מאטה?" },
  ],
  draw: (P, m, t, part) => {
    const sc = part === 3 ? "b" : "a";
    const st = m.state(t), A = st[`${sc}.A`], B = st[`${sc}.B`];
    P.poly([[-4, 0], [0, top], [4, 0]], { tone: "line", fill: "soft", w: 2, close: true });
    P.pulley(0, top + 0.15, 10);
    P.line(A.x + 0.1, A.y + 0.25, -0.15, top + 0.15, { tone: "line", w: 1.3 });
    P.line(B.x - 0.1, B.y + 0.25, 0.15, top + 0.15, { tone: "line", w: 1.3 });
    P.block(A.x, A.y + 0.18, { wPx: 30, hPx: 22, angle: 36.87, label: "m₂" });
    P.block(B.x, B.y + 0.15, { wPx: 24, hPx: 18, angle: -36.87, tone: "runner", label: "m₁" });
    if (Math.hypot(B.vx, B.vy) > 1e-6) P.arrowPx(B.x, B.y + 0.5, B.vx * 14, -B.vy * 14, { tone: "vel", label: "v₁" });
    if (part === 0) askLabel(P, 0, 1.2, "כוחות?", 0, 0);
    if (part === 1) askLabel(P, 0, 1.2, "ΣF = ?", 0, 0);
    if (part === 2) askLabel(P, 0, 1.2, "μ_k = ?", 0, 0);
    if (part === 3) askLabel(P, B.x, B.y, "a = ?", 20, -30);
  },
});
