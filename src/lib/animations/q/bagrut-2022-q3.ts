import { askLabel, spinMotion } from "../kits";

/**
 * 2022 q3: B (0.3 kg) on a turning table, 0.4 m from the hole; the rope goes down through the hole to the basket A
 * (0.1 kg) at rest under the table. The tension m_A·g is the whole radial force on B: f = √(m_A·g/(4π²·m_B·ℓ)) ≈ 0.46 Hz.
 * The later parts keep the same ℓ and f, so the motion is the same circle; only the forces change.
 */
const g = 10, l = 0.4, mA = 0.1, mB = 0.3, w = Math.sqrt((mA * g) / (mB * l)), tilt = 0.35;
export const spec = spinMotion({
  id: "bagrut-2022-q3",
  r: l,
  period: (2 * Math.PI) / w,
  laps: 2,
  answers: { a: [w * w * l, 1e-6] },
  view: { x0: -0.75, x1: 0.75, y0: -0.6, y1: 0.35 },
  parts: [
    { to: (m) => m.events.lap2, pace: 1, caption: "B נע במעגל על השולחן, והסלסלה A תלויה במנוחה מתחת. אילו כוחות פועלים על כל אחד?" },
    { to: (m) => m.events.lap2, pace: 1, caption: "המתיחות בחבל היא הכוח היחיד שמושך את B אל המרכז. באיזו תדירות הוא מסתובב?" },
    { to: (m) => m.events.lap2, pace: 1, caption: "מוסיפים משקולת לסלסלה, ו-B ממשיך באותו מעגל. מי עוזר עכשיו לחבל, ולאיזה כיוון?" },
    { to: (m) => m.events.lap2, pace: 1, caption: "כמה חזק צריך להיות החיכוך כדי ש-B לא יחליק?" },
    { to: (m) => m.events.lap2, pace: 1, caption: "מניחים על B גוף נוסף באותה מסה. האם עדיין צריך חיכוך?" },
    { to: (m) => m.events.lap2, pace: 1, caption: "ואם הגוף שמוסיפים כבד יותר מ-B? לאן יפנה החיכוך?" },
  ],
  draw: (P, c, _m, _t, part) => {
    const sy = (z: number) => tilt * z;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 60; i++) { const a = (2 * Math.PI * i) / 60; pts.push([0.62 * Math.cos(a), sy(0.62 * Math.sin(a))]); }
    P.poly(pts, { tone: "line", fill: "soft", w: 1.4, close: true });
    for (const x of [-0.5, 0.5]) P.line(x, -0.05, x, -0.55, { tone: "line", w: 3 });
    P.circle(0, 0, 3, { fill: "line" });
    P.line(0, 0, c.x, sy(c.z), { tone: "line", w: 1.4 });
    P.line(0, 0, 0, -0.32, { tone: "line", w: 1.4 });
    P.block(0, -0.36, { wPx: 22, hPx: 20, label: part >= 2 ? "A+" : "A" });
    P.block(c.x, sy(c.z) + 0.03, { wPx: 22, hPx: 16, label: "B" });
    if (part >= 4) P.block(c.x, sy(c.z) + 0.08, { wPx: 18, hPx: 12, tone: "runner", label: "C" });
    P.arrowPx(c.x, sy(c.z) + 0.03, c.vx * 18, -tilt * c.vz * 18, { tone: "vel", label: "v" });
    if (part === 0) askLabel(P, c.x, sy(c.z), "כוחות?", 18, -20);
    if (part === 1) askLabel(P, 0.3, 0.25, "f = ?", 0, 0);
    if (part === 2) askLabel(P, c.x, sy(c.z), "f_s = ?", 18, -20);
    if (part === 3) askLabel(P, c.x, sy(c.z), "μ_s = ?", 18, -20);
    if (part >= 4) askLabel(P, c.x, sy(c.z), "f_s ?", 18, -30);
  },
});
