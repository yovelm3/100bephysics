import { askLabel, graphMotion } from "../kits";

/** 2019 q1: a ball thrown up at 10 m/s from a 40 m roof; it lands at 4 s. The question gives y(t) with points A (0 s), B (1 s), C (3 s), D (4 s). */
const yAt = (t: number) => 40 + 10 * t - 5 * t * t;
const PANEL = { xPx: 70, yPx: 40, wPx: 360, hPx: 240 };
const pt = (P: Parameters<NonNullable<Parameters<typeof graphMotion>[0]["extra"]>>[0], t: number, lab: string) => {
  P.circle(0, yAt(t), 4, { fill: "data" });
  P.mono(0, yAt(t), lab, { tone: "data", size: 12, dxPx: -16, dyPx: 4 });
};
export const spec = graphMotion({
  id: "bagrut-2019-q1",
  vertical: true,
  shape: "ball",
  panel: "none",
  xGraph: { xMin: 0, xMax: 48, label: "y (m)", tTicks: [1, 2, 3, 4], xTicks: [[10, "10"], [20, "20"], [30, "30"], [40, "40"]] },
  x0: 40,
  v: [[0, 10], [4, -30]],
  names: ["A", "D"],
  range: [0, 48],
  graph: { vMin: -30, vMax: 10 },
  answers: { turn0: [1, 1e-9], "x@D": [0, 1e-9], xmax: [45, 1e-9] },
  parts: [
    { to: () => 0.4, pace: 1.5, caption: "הכדור נזרק כלפי מעלה מגג הבניין. מה גודל המהירות ההתחלתית שלו?", ask: (P) => askLabel(P, 0, 40, "V₀ = ?", 24, 0) },
    { to: () => 3, pace: 0.9, holds: () => [{ at: 3, label: "נקודה C: השוו את גודל המהירות לנקודה A" }], caption: "האם גודל המהירות בנקודה C קטן מגודל המהירות בנקודה A, גדול ממנו או שווה לו?", ask: (P, _m, t) => { askLabel(P, 0, 40, "|V| ?", 24, 0); if (t >= 3 - 1e-9) askLabel(P, 0, yAt(3), "|V| ?", 24, 0); } },
    { to: () => 1, pace: 0.9, holds: () => [{ at: 1, label: "נקודה B: השיא, המהירות אפס" }], caption: "האם התאוצה בנקודה B זהה לתאוצה בנקודה A, בגודל ובכיוון?", ask: (P, _m, t) => { askLabel(P, 0, 40, "a ?", 24, 0); if (t >= 1 - 1e-9) askLabel(P, 0, 45, "a ?", 24, 0); } },
    { to: (m) => m.events.D, pace: 0.9, holds: (m) => [{ at: m.events.D, label: "הכדור פוגע בקרקע" }], caption: "מה המהירות הממוצעת של הכדור, בגודל ובכיוון, מהזריקה ועד הפגיעה בקרקע?", ask: (P, m, t) => { if (t >= m.events.D - 1e-9) askLabel(P, 0, 20, "V̄ = ?", 24, 0); } },
    { from: () => 0, to: (m) => m.events.D, pace: 0.9, holds: (m) => [{ at: m.events.D, label: "הכדור פגע בקרקע: סוף התנועה" }], caption: "איך נראה גרף המהירות של הכדור כפונקציה של הזמן?", ask: (P, m, t) => askLabel(P, 0, 20, "V(t) ?", 24, 0) },
    { to: (m) => m.events.D, pace: 0.9, holds: () => [{ at: 3, label: "רגע הכוח האופקי בנקודה C" }], caption: "כשהכדור עובר בנקודה C פועל עליו לרגע כוח אופקי. האם הגרף של y(t) משתנה?", ask: (P, _m, t) => { if (t >= 3 - 1e-9 && t < 3.25) P.arrowPx(0, yAt(3), 46, 0, { tone: "force", label: "F" }); if (t >= 3) askLabel(P, 0, yAt(3), "y(t) ?", 24, 30); } },
  ],
  extra: (P, m, t, part) => {
    if (part === 4) {
      // part d: the velocity-time graph, drawn as the ball flies (the question asks to draw it)
      const tc = Math.min(Math.max(t, 0), 4);
      const G = P.graph({ ...PANEL, tMax: 4.2, vMin: -30, vMax: 10, xLabel: "t (s)", yLabel: "V (m/s)" });
      const vAt = (u: number) => Math.max(-30, Math.min(10, 10 - 10 * u));
      P.path(Array.from({ length: 41 }, (_, i) => { const u = (tc * i) / 40; return [G.gx(u), G.gy(vAt(u))] as [number, number]; }), { tone: "body", w: 2.6 });
      [1, 2, 3, 4].forEach((pt) => P.textPx(G.gx(pt), G.gy(-30) + 13, String(pt), { tone: "data", size: 10 }));
      [-30, -20, -10, 10].forEach((pv) => P.textPx(PANEL.xPx - 4, G.gy(pv) + 4, String(pv), { tone: "data", size: 10, anchor: "end" }));
    } else {
      // the position-time graph that the question gives: y(t) from the formula, drawn up to now
      const tc = Math.min(Math.max(t, 0), 4);
      const G = P.graph({ ...PANEL, tMax: 4.2, vMin: 0, vMax: 48, xLabel: "t (s)", yLabel: "y (m)" });
      const curve = (until: number) => Array.from({ length: 81 }, (_, i) => { const u = (until * i) / 80; return [G.gx(u), G.gy(m.state(u).b.x)] as [number, number]; });
      P.path(curve(4), { tone: "soft", w: 2 });
      P.path(curve(tc), { tone: "body", w: 2.6 });
      [1, 2, 3, 4].forEach((pt) => P.textPx(G.gx(pt), G.gy(0) + 13, String(pt), { tone: "data", size: 10 }));
      [[10, "10"], [20, "20"], [30, "30"], [40, "40"]].forEach(([pv, lab]) => P.textPx(PANEL.xPx - 4, G.gy(pv as number) + 4, lab as string, { tone: "data", size: 10, anchor: "end" }));
    }
    pt(P, 0, "A"); if (t >= 1 - 1e-9) pt(P, 1, "B"); if (t >= 3 - 1e-9) pt(P, 3, "C"); if (t >= 4 - 1e-9) pt(P, 4, "D");
  },
});
