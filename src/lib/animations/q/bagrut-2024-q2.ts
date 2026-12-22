import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2024 q2: a box on a rough table pulled by a string over a pulley at the edge. The best-fit line of the table gives
 * a = F/m − μg with slope 1.54 1/kg and intercept −3.49 m/s² (m ≈ 0.649 kg, μ ≈ 0.349). Scenario a: one of the
 * measurements, F = 4.5 N, from rest over 0.8 m of table. Scenario b (part ה): F = 1.5 N is below μmg ≈ 2.27 N,
 * so static friction holds the box and it stays at rest for the whole window.
 */
const FS = [3.5, 4.0, 4.5, 5.0, 5.5], AS = [1.9, 2.7, 3.4, 4.2, 5.0];
const fm = FS.reduce((s, v) => s + v, 0) / 5, am = AS.reduce((s, v) => s + v, 0) / 5;
const SL = FS.reduce((s, f, i) => s + (f - fm) * (AS[i] - am), 0) / FS.reduce((s, f) => s + (f - fm) ** 2, 0);
const B0 = am - SL * fm, m = 1 / SL, mu = -B0 / 10, L = 0.8;
const a45 = 4.5 / m - mu * 10;
const fs = (F: number) => (F > mu * m * 10 ? (F - mu * m * 10) / m : 0);
export const spec = storySpec({
  id: "bagrut-2024-q2",
  view: { x0: -0.2, x1: 1.15, y0: -0.25, y1: 0.35 },
  scale: 0.6,
  scenarios: {
    a: { init: { b: body(0, 0) }, phases: [{ end: "edge", acc: { b: [a45, 0] }, dur: () => Math.sqrt((2 * L) / a45), force: () => ({ b: [fs(4.5), 0] }), until: (s) => s.b.x >= L }], record: { a: ["edge", (s) => s.b.vx ** 2 / (2 * s.b.x)] } },
    b: { init: { b: body(0, 0) }, phases: [{ end: "hold", acc: { b: [0, 0] }, dur: () => 1, force: () => ({ b: [fs(1.5), 0] }), until: (_s, t) => t >= 1 - 1e-12 }], record: { x: ["hold", (s) => s.b.x] } },
  },
  order: { a: ["edge"], b: ["hold"] },
  answers: { "a.a": [a45, 1e-6], "b.x": [0, 1e-9] },
  parts: [
    { to: (mm) => mm.events["a.edge"], pace: 0.4, caption: "התלמידה מושכת את החוט, והתיבה מחליקה לכיוון הגלגלת. אילו כוחות פועלים עליה?" },
    { to: (mm) => mm.events["a.edge"], pace: 0.4, caption: "כוח המשיכה מול החיכוך: מה קובע את התאוצה של התיבה?" },
    { to: (mm) => mm.events["a.edge"], pace: 0.4, caption: "כל משיכה בכוח אחר נותנת תאוצה אחרת. כל מדידה היא נקודה אחת על הגרף." },
    { to: (mm) => mm.events["a.edge"], pace: 0.4, caption: "הנקודות כמעט על קו ישר. איך מעבירים את הקו שמתאים להן ביותר?" },
    { to: (mm) => mm.events["a.edge"], pace: 0.4, caption: "השיפוע של הקו מספר משהו על התיבה. מה?" },
    { to: (mm) => mm.events["a.edge"], pace: 0.4, caption: "איפה הקו חותך את הצירים, ומה זה אומר על החיכוך?" },
    { to: (mm) => mm.events["b.hold"], pace: 1, caption: "משיכה חלשה במיוחד. האם התיבה בכלל זזה?" },
  ],
  draw: (P, mm, t, part) => {
    P.ground(0, -0.2, 0.95); P.line(0.95, 0, 0.95, -0.25, { tone: "line", w: 2 });
    P.circle(0.97, 0.03, 8, { tone: "line" });
    const key = part === 6 ? "b.b" : "a.b";
    const s = mm.state(t)[key];
    P.block(s.x, 0.05, { wPx: 44, hPx: 28, label: "m" });
    P.line(s.x + 0.06, 0.05, 0.97, 0.05, { tone: "line", w: 1.5 });
    P.line(0.995, 0.03, 0.995, -0.2, { tone: "line", w: 1.5 });
    P.arrowPx(0.995, -0.2, 0, -30, { tone: "force", label: "F" });
    if (part <= 1) askLabel(P, s.x, 0.05, part === 0 ? "כוחות?" : "a = ?", 0, -40);
    if (part === 6) askLabel(P, s.x, 0.05, "a = ?", 0, -40);
  },
});
