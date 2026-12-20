import type { Painter } from "../engine";
import { askLabel, joinSpecs } from "../kits";
import { shmSpec } from "./_shm";

/**
 * 2025 q5: a 0.5 kg body on a smooth table, on a spring to a wall at the right; x is positive to the LEFT. The force
 * constant is the trend line of the students' table (least squares, c ≈ 15.85 N/m). Experiment 1: released from rest at
 * x = 60 cm. Experiment 2: from x = 0 with twice the largest speed of experiment 1, to the left (amplitude 1.2 m).
 * Drawing: the model's x is drawn mirrored (left = positive), the wall at 1.9 m to the right of equilibrium.
 */
const XS = [0.6, 0.4, 0.2, 0, -0.1, -0.3, -0.5], FS = [-9.4, -6.5, -3, 0, 1.7, 5, 7.8];
const mx = XS.reduce((a, b) => a + b) / 7, mf = FS.reduce((a, b) => a + b) / 7;
const c = -XS.reduce((s, x, i) => s + (x - mx) * (FS[i] - mf), 0) / XS.reduce((s, x) => s + (x - mx) ** 2, 0);
const m = 0.5, w = Math.sqrt(c / m), A = 0.6, T = (2 * Math.PI) / w;
const WALL = 1.9;
const scene = (P: Painter, x: number, ask?: string) => {
  const X = -x; // positive x is drawn to the left
  P.ground(-0.1, -1.6, WALL);
  P.wall(WALL, -0.1, 0.5, "right");
  P.spring(X + 0.1, 0.08, WALL, 0.08, { coils: 12, ampPx: 7 });
  P.block(X, 0.08, { wPx: 30, hPx: 28, label: "m" });
  P.line(0, -0.1, 0, -0.18, { tone: "line", w: 1.5 });
  P.mono(0, -0.18, "x = 0", { tone: "data", size: 11, dyPx: 14 });
  P.arrowPx(-1.3, -0.3, -40, 0, { tone: "line", label: "+x" });
  if (ask) askLabel(P, X, 0.08, ask, 0, -36);
};
const base1 = shmSpec({
  id: "bagrut-2025-q5", k: c, m, A, periods: 1.5,
  answers: { T: [(2 * Math.PI) / 5.630614678350042, 1e-4], vmax: [3.3783688070100255, 1e-3] },
  parts: [
    { caption: "תנועה מחזורית חוזרת על עצמה. האם כל תנועה כזו היא תנועה הרמונית פשוטה?", clock: false },
    { caption: "החיישן מודד את הכוח של הקפיץ בכל מקום. איך נראית דיאגרמת הפיזור של F לפי x?", ask: "F(x) ?" },
    { caption: "איזה קו ישר עובר הכי קרוב לכל הנקודות?", ask: "F(x) ?" },
    { caption: "מהשיפוע של קו המגמה: מה המהירות הזוויתית של התנועה?", ask: "ω = ?" },
    { caption: "איפה המהירות של הגוף הכי גדולה, ומה גודלה?", ask: "v max = ?" },
  ],
});
const exp1 = { ...base1, draw: (P: Painter, mm: import("../engine").Model, t: number, part: number) => scene(P, mm.state(t).b.x, ["", "F(x) ?", "F(x) ?", "ω = ?", "v max = ?"][part] || undefined) };
const base2 = shmSpec({
  id: "bagrut-2025-q5", k: c, m, A: 2 * A, fromEq: true, periods: 1.5,
  answers: { T: [T, 1e-4], vmax: [2 * 3.3783688070100255, 2e-3] },
  parts: [{ caption: "ניסוי שני: הגוף יוצא משיווי המשקל שמאלה, פי שניים מהר יותר. מה קורה לתדירות?", ask: "f ?" }],
});
const exp2 = { ...base2, view: { x0: -1.6, x1: 2.1, y0: -0.45, y1: 0.55 }, draw: (P: Painter, mm: import("../engine").Model, t: number) => scene(P, mm.state(t).b.x, "f ?") };
exp1.view = { x0: -1.6, x1: 2.1, y0: -0.45, y1: 0.55 };
export const spec = joinSpecs("bagrut-2025-q5", [{ key: "e1", spec: exp1, parts: [0, 1, 2, 3, 4] }, { key: "e2", spec: exp2, parts: [0] }]);
