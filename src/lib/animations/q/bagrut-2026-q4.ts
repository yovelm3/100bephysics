import { body, type Phase, type State } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2026 q4: a 0.1 kg body sent from C at 4 m/s along a flat part CB and up a slope BA. The slope's angle and the length
 * of CB are not given: drawn as 30° and 1 m (the answers do not depend on them). The friction coefficient follows from
 * trial 2 (stops 20% lower: friction work −0.16 J), μ = 0.16 / (m·g·(1 + 1.28·cos 30°)); the force of trial 3 follows from
 * its work, F = 0.8 J / (1 + 1.28) m. s: the distance along the track from C (s = 1 at B).
 * Trial 1: no friction. Trial 2: up to A1 and back to C. Trial 3: F along the motion. Trial 4: the same F, horizontal.
 */
const g = 10, m = 0.1, v0 = 4, al = Math.PI / 6, LBC = 1, h1 = 0.64, s1 = LBC + h1 / Math.sin(al);
const mu = 0.16 / (m * g * (LBC + (h1 / Math.sin(al)) * Math.cos(al)));
const F = 0.8 / (s1 * m) * m; // newtons
const sn = Math.sin(al), cs = Math.cos(al);
/** One stretch with a constant acceleration, to a place (sEnd) or to a speed (vEnd). Build 2 uses the forces per kg. */
const leg = (end: string, acc: number, forces: () => number, to: { s?: number; v?: number }): Phase => ({
  end,
  acc: { b: [acc, 0] },
  dur: (s: State) => {
    const v = s.b.vx, x = s.b.x;
    if (to.v !== undefined) return (to.v - v) / acc;
    const d = to.s! - x;
    if (Math.abs(acc) < 1e-12) return d / v;
    const disc = Math.sqrt(Math.max(0, v * v + 2 * acc * d));
    const roots = [(-v + disc) / acc, (-v - disc) / acc].filter((r) => r > 1e-12).sort((p, q) => p - q);
    return roots[0];
  },
  force: () => ({ b: [forces(), 0] }),
  until: (s: State) => (to.v !== undefined ? (acc < 0 ? s.b.vx <= to.v : s.b.vx >= to.v) : (s.b.vx > 0 ? s.b.x >= to.s! : s.b.x <= to.s!)),
});
const start = { b: body(0, 0, v0, 0) };
// forces per kg along the track (+ toward A)
const fl = (Fa: number, dir: 1 | -1) => () => Fa / m - dir * mu * g;
const up = (Fa: number, Fn: number) => () => Fa / m - g * sn - mu * (g * cs + Fn / m);
const a2up = -(g * sn + mu * g * cs), a2dn = -(g * sn - mu * g * cs);
const a4 = F * cs / m - g * sn - mu * (g * cs + (F * sn) / m);
export const spec = storySpec({
  id: "bagrut-2026-q4",
  view: { x0: -1.6, x1: 1.4, y0: -0.25, y1: 1.05 },
  scale: 2.6,
  scenarios: {
    e1: { init: start, phases: [leg("B", 0, () => 0, { s: LBC }), leg("A", -g * sn, () => -g * sn, { v: 0 })], record: { h: ["A", (s) => (s.b.x - LBC) * sn] } },
    e2: {
      init: start,
      phases: [leg("B", -mu * g, fl(0, 1), { s: LBC }), leg("A1", a2up, up(0, 0), { v: 0 }), leg("B2", a2dn, () => -g * sn + mu * g * cs, { s: LBC }), leg("C", mu * g, fl(0, -1), { s: 0 })],
      record: { h1: ["A1", (s) => (s.b.x - LBC) * sn], vC: ["C", (s) => -s.b.vx] },
    },
    e3: { init: start, phases: [leg("B", F / m - mu * g, fl(F, 1), { s: LBC }), leg("A1", F / m + a2up, up(F, 0), { s: s1 })], record: { vA1: ["A1", (s) => s.b.vx], WF: ["A1", (s) => F * s.b.x] } },
    e4: { init: start, phases: [leg("B", F / m - mu * g, fl(F, 1), { s: LBC }), leg("v4", a4, up(F * cs, F * sn), { v: v0 })], record: { gap: ["v4", (s) => s1 - s.b.x] } },
  },
  order: { e1: ["B", "A"], e2: ["B", "A1", "B2", "C"], e3: ["B", "A1"], e4: ["B", "v4"] },
  answers: {
    "e1.h": [0.8, 1e-6], "e2.h1": [h1, 1e-6], "e2.vC": [3.098386676965934, 1e-3], "e3.vA1": [v0, 1e-3], "e3.WF": [0.8, 1e-6],
    // trial 4 reaches 4 m/s before A1: gap > 0 (closed form from the same accelerations)
    "e4.gap": [(() => { const vB2 = v0 * v0 + 2 * (F / m - mu * g) * LBC; return s1 - (LBC + (v0 * v0 - vB2) / (2 * a4)); })(), 1e-3],
  },
  parts: [
    { to: (mm) => mm.events["e1.A"], pace: 1.5, caption: "ניסוי 1, בלי חיכוך: הגוף עולה במישור המשופע ונעצר לרגע ב-A. מה הגובה של A?" },
    { to: (mm) => mm.events["e2.A1"], pace: 1.5, caption: "ניסוי 2, עם חיכוך: הגוף נעצר ב-A₁, נמוך יותר. כמה עבודה עשה כוח החיכוך?", holds: (mm) => [{ at: mm.events["e2.A1"], label: "A₁" }] },
    { to: (mm) => mm.events["e2.C"], pace: 1.5, caption: "הגוף מחליק חזרה עד C. מה גודל המהירות שלו שם?" },
    { to: (mm) => mm.events["e3.A1"], pace: 1.5, caption: "ניסוי 3: כוח F בכיוון התנועה, והגוף מגיע ל-A₁ במהירות 4 m/s. כמה עבודה עשה F?" },
    { to: (mm) => Math.max(mm.events["e3.A1"], mm.events["e4.v4"]), pace: 1.5, caption: "ניסוי 4: אותו כוח, אבל אופקי. איפה הגוף מגיע ל-4 m/s: לפני A₁, ב-A₁ או אחריה?" },
  ],
  draw: (P, mm, t, part) => {
    const pos = (s: number): [number, number] => (s <= LBC ? [LBC - s, 0] : [-(s - LBC) * cs, (s - LBC) * sn]);
    const top = pos(LBC + 0.8 / sn);
    P.poly([[LBC + 0.2, -0.04], [0, -0.04], top, [top[0], -0.04]], { tone: "line", fill: "soft", w: 2 });
    P.mono(LBC, 0, "C", { tone: "data", size: 11, dyPx: 16 });
    P.mono(0, 0, "B", { tone: "data", size: 11, dyPx: 16 });
    P.mono(top[0], top[1], "A", { tone: "data", size: 11, dxPx: -10 });
    if (part >= 1) { const a1 = pos(s1); P.circle(a1[0], a1[1], 3, { fill: "data" }); P.mono(a1[0], a1[1], "A₁", { tone: "data", size: 11, dxPx: -12, dyPx: 6 }); }
    const show = (key: string, tone?: "body" | "b2", label?: string) => {
      const s = mm.state(t)[`${key}.b`], [x, y] = pos(s.x), ang = s.x > LBC ? -(Math.PI - al) + Math.PI : 0;
      P.block(x + (s.x > LBC ? 0.025 * sn : 0), y + 0.025 * (s.x > LBC ? cs : 1), { wPx: 18, hPx: 14, angle: s.x > LBC ? al * -1 + 0 : ang, tone, label });
      return [x, y] as [number, number];
    };
    const key = ["e1", "e2", "e2", "e3", "e3"][part];
    const p = show(key, "body", part === 4 ? "3" : undefined);
    if (part === 4) {
      const q = show("e4", "b2", "4");
      if (t >= mm.events["e4.v4"] - 1e-9) askLabel(P, q[0], q[1], "v = 4 m/s ?", -10, -30);
    }
    if (part === 0 && t >= mm.events["e1.A"] - 1e-9) askLabel(P, p[0], p[1], "h = ?", -20, -24);
    if (part === 1 && t >= mm.events["e2.A1"] - 1e-9) askLabel(P, p[0], p[1], "W_f = ?", -20, -24);
    if (part === 2 && t >= mm.events["e2.C"] - 1e-9) askLabel(P, p[0], p[1], "v_C = ?", 0, -28);
    if (part === 3) askLabel(P, p[0], p[1], "W_F = ?", 0, -28);
  },
});
