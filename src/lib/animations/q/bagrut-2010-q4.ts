import { body, simulate, type AnimSpec, type Model, type Painter, type State } from "../engine";
import { askLabel } from "../kits";

/**
 * 2010 q4: 1.5 kg let go at A (H = 3 m), down the smooth track to B (on MN) and up to C (h = 1 m), then the rough
 * level part CD (1 m, μk = 0.3), then a spring at D that it compresses 0.1 m (to F). Back out, back across CD, and up
 * the smooth track until it stops for a moment at 2.4 m.
 * One coordinate s along the whole track: the curve A→C (arc length), then CD and the spring (s − sC = distance from C).
 * Build 1: energy on the curve (time from summing ds / v), constant deceleration on CD, the spring's oscillation
 * (K = 5100 N/m). Build 2: step by step with the tangential part of gravity, friction and the spring's force.
 */
const g = 10, m = 1.5, mu = 0.3, L = 1, k = 5100, H = 3, hC = 1;
export const Ax = -2.6, Bx = -1.0;
// the smooth track, as in the drawing: from A it falls to B on MN (y = 0), then rises to C (horizontal there)
export const trackY = (x: number) => (x <= Bx ? H * (1 - Math.sin((Math.PI / 2) * ((x - Ax) / (Bx - Ax)))) : hC * 0.5 * (1 - Math.cos(Math.PI * ((x - Bx) / (0 - Bx)))));
const N = 1200;
const pts: [number, number][] = Array.from({ length: N + 1 }, (_, i) => { const x = Ax + ((0 - Ax) * i) / N; return [x, trackY(x)] as [number, number]; });
const Ls: number[] = [0];
for (let i = 1; i <= N; i++) Ls.push(Ls[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
const sC = Ls[N], sB = Ls[Math.round(((Bx - Ax) / (0 - Ax)) * N)];
const onCurve = (s: number) => {
  const q = Math.min(Math.max(s, 0), sC);
  let i = 0, hi = N - 1;
  while (hi - i > 1) { const mid = (i + hi) >> 1; if (Ls[mid] <= q) i = mid; else hi = mid; }
  if (Ls[i + 1] < q) i = hi;
  const d = Ls[i + 1] - Ls[i] || 1, f = (q - Ls[i]) / d;
  return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, sin: (pts[i + 1][1] - pts[i][1]) / d, cos: (pts[i + 1][0] - pts[i][0]) / d };
};
/** World position and velocity from the track coordinate and the speed along it. */
const place = (s: number, v: number, extra: Record<string, number> = {}) => {
  if (s < sC) { const p = onCurve(s); return body(p.x, p.y, v * p.cos, v * p.sin, { s, v, ...extra }); }
  return body(s - sC, hC, v, 0, { s, v, ...extra });
};

const a = mu * g, vC = Math.sqrt(2 * g * (H - hC));
const vD = Math.sqrt(vC * vC - 2 * a * L), w = Math.sqrt(k / m);
const vBack = Math.sqrt(vD * vD - 2 * a * L), hTop = hC + (vBack * vBack) / (2 * g);

const formula = (): Model => {
  // the curve, down: speed from energy, time from summing ds / v
  const M = 40000, ts: number[] = [0], ss: number[] = [0];
  const vDown = (s: number) => Math.sqrt(Math.max(0, 2 * g * (H - onCurve(s).y)));
  for (let j = 1; j <= M; j++) { const s1 = (sC * (j - 1)) / M, s2 = (sC * j) / M; ts.push(ts[j - 1] + (s2 - s1) / Math.max((vDown(s1) + vDown(s2)) / 2, 1e-9)); ss.push(s2); }
  const t1 = ts[M];
  const find = (arr: number[], val: number) => { let lo = 0, hi = arr.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (arr[mid] <= val) lo = mid; else hi = mid; } return lo; };
  const sDown = (t: number) => { const i = find(ts, t); return ss[i] + ((t - ts[i]) / (ts[i + 1] - ts[i])) * (ss[i + 1] - ss[i]); };
  const tB = (() => { const i = find(ss, sB); return ts[i] + ((sB - ss[i]) / (ss[i + 1] - ss[i])) * (ts[i + 1] - ts[i]); })();
  // CD, the spring, CD back (closed forms), measured from C
  const tD = t1 + (vC - vD) / a, tF = tD + Math.PI / (2 * w), tOut = tD + Math.PI / w, tBack = tOut + (vD - vBack) / a;
  // the curve, up: from C back toward A, until the speed is zero (at the height from energy)
  const vUp = (s: number) => Math.sqrt(Math.max(0, vBack * vBack - 2 * g * (onCurve(s).y - hC)));
  let lo = 0, hi = sB; // the top is on the first slope (between A and B), where the height is hTop
  for (let j = 0; j < 80; j++) { const mid = (lo + hi) / 2; if (onCurve(mid).y > hTop) lo = mid; else hi = mid; }
  const sTop = (lo + hi) / 2;
  const us: number[] = [sC], tu: number[] = [0];
  for (let j = 1; j <= M; j++) { const s1 = sC - ((sC - sTop) * (j - 1)) / M, s2 = sC - ((sC - sTop) * j) / M; tu.push(tu[j - 1] + (s1 - s2) / Math.max((vUp(s1) + vUp(s2)) / 2, 1e-9)); us.push(s2); }
  const tTop = tBack + tu[M];
  const state = (tq: number): State => {
    const t = Math.min(Math.max(tq, 0), tTop);
    if (t <= t1) { const s = sDown(t); return { b: place(s, vDown(s)) }; }
    if (t <= tD) { const u = t - t1; return { b: place(sC + vC * u - 0.5 * a * u * u, vC - a * u) }; }
    if (t <= tOut) { const u = t - tD; return { b: place(sC + L + (vD / w) * Math.sin(w * u), vD * Math.cos(w * u)) }; }
    if (t <= tBack) { const u = t - tOut; return { b: place(sC + L - vD * u + 0.5 * a * u * u, -vD + a * u) }; }
    const u = t - tBack, i = find(tu, u), f = (u - tu[i]) / (tu[i + 1] - tu[i] || 1), s = us[i] + (us[i + 1] - us[i]) * f;
    return { b: place(s, -vUp(s)) };
  };
  return { state, events: { B: tB, C1: t1, D: tD, F: tF, out: tOut, C: tBack, top: tTop }, values: { vC, vD, DF: vD / w, hUp: onCurve(sTop).y } };
};

const simulation = (): Model => {
  const res = simulate({
    init: { b: body(0, 0, 0, 0) },
    accel: (st) => {
      const s = st.b.x, v = st.b.vx;
      if (s < sC) return { b: { ax: -g * onCurve(s).sin, ay: 0 } };
      const x = s - sC, fr = x < L ? -Math.sign(v) * a : 0, sp = x > L ? (-k * (x - L)) / m : 0;
      return { b: { ax: fr + sp, ay: 0 } };
    },
    events: [
      { name: "B", when: (st) => st.b.x >= sB },
      { name: "C1", when: (st) => st.b.x >= sC, record: (st) => ({ vC: st.b.vx }) },
      { name: "D", when: (st) => st.b.x >= sC + L, record: (st) => ({ vD: st.b.vx }) },
      { name: "F", when: (st, _t, f) => f.has("D") && st.b.vx <= 0, record: (st) => ({ DF: st.b.x - sC - L }) },
      { name: "out", when: (st, _t, f) => f.has("F") && st.b.x <= sC + L },
      { name: "C", when: (st, _t, f) => f.has("out") && st.b.x <= sC },
      { name: "top", when: (st, _t, f) => f.has("C") && st.b.vx >= 0, stop: true, record: (st) => ({ hUp: onCurve(st.b.x).y }) },
    ],
    tMax: 8,
    dt: 2e-6,
  });
  const md = res.model, raw = md.state;
  md.state = (t) => { const q = raw(t).b; return { b: place(q.x, q.vx) }; };
  return md;
};

// the spring region is drawn three times wider than it is, so D and F are far enough apart to see (DF is labelled)
const X = (x: number) => (x <= L ? x : L + 3 * (x - L));
const wallX = X(1.5);

/** Energy bars (no numbers): kinetic, gravitational, elastic, and what friction took, as parts of the start energy. */
function bars(P: Painter, s: number, v: number, lost: number) {
  const x = s - sC, E0 = m * g * H;
  const Ek = 0.5 * m * v * v, Ug = m * g * (s < sC ? onCurve(s).y : hC), Usp = x > L ? 0.5 * k * (x - L) ** 2 : 0;
  const items: [string, number, "vel" | "data" | "b2" | "force"][] = [["Ek", Ek, "vel"], ["UG", Ug, "data"], ["Usp", Usp, "b2"], ["חום", lost, "force"]];
  const x0 = 560, base = 120, hMax = 80;
  P.textPx(x0 + 60, base - hMax - 14, "אנרגיה", { tone: "text", size: 12, heb: true, weight: 700 });
  items.forEach(([lab, val, tone], i) => {
    const bx = x0 + i * 32, h = Math.max(0, Math.min(1, val / E0)) * hMax;
    P.path([[bx, base], [bx + 20, base], [bx + 20, base - h], [bx, base - h], [bx, base]], { tone, w: 2 });
    if (h > 2) for (let yy = base - 3; yy > base - h; yy -= 4) P.path([[bx + 2, yy], [bx + 18, yy]], { tone, w: 2 });
    P.textPx(bx + 10, base + 14, lab, { tone, size: 11, heb: lab === "חום" });
  });
  P.path([[x0 - 4, base], [x0 + 4 * 32, base]], { tone: "line", w: 1.2 });
}

export const spec: AnimSpec = {
  id: "bagrut-2010-q4",
  view: { x0: -3.0, x1: 2.8, y0: -0.3, y1: 3.4 },
  formula,
  simulation,
  order: ["B", "C1", "D", "F", "out", "C", "top"],
  scale: 1,
  tolTime: 3e-3,
  answers: { vC: [Math.sqrt(40), 1e-3], vD: [5.830951894845301, 1e-3], DF: [0.1, 1e-3], hUp: [2.4, 2e-3] },
  parts: [
    { to: (mm) => mm.events.F, pace: 1, caption: "הגוף יוצא מ-A ונע עד F. אילו סוגי אנרגיה יש לו בכל נקודה? שימו לב לגובה, למהירות ולקפיץ בכל אחת.",
      holds: (mm) => [
        { at: mm.events.B, label: "B: הנקודה הנמוכה, על המישור MN", where: [Bx, 0] },
        { at: mm.events.C1, label: "C: בגובה h, ועדיין בתנועה", where: [0, hC] },
        { at: mm.events.D, label: "D: מגיע לקפיץ הרפוי", where: [X(L), hC] },
        { at: mm.events.F, label: "F: עצירה רגעית, הקפיץ מכווץ ביותר", where: [X(L + 0.1), hC] },
      ] },
    { to: (mm) => mm.events.C1, pace: 1, caption: "מ-A ל-C בלי חיכוך: אנרגיית הגובה הופכת לאנרגיה קינטית ובחזרה. מה המהירות ב-C?",
      holds: (mm) => [{ at: mm.events.B, label: "B: כל אנרגיית הגובה הפכה לקינטית", where: [Bx, 0] }, { at: mm.events.C1, label: "הגוף בנקודה C", where: [0, hC] }] },
    { to: (mm) => mm.events.D, pace: 1, caption: "על הקטע CD פועל חיכוך (μ = 0.3) נגד התנועה, ולוקח אנרגיה. מה המהירות בנקודה D?",
      holds: (mm) => [{ at: mm.events.C1, label: "מתחיל הקטע המחוספס", where: [0, hC] }, { at: mm.events.D, label: "סוף הקטע המחוספס", where: [X(L), hC] }] },
    { from: (mm) => mm.events.D - 0.05, to: (mm) => mm.events.F + 0.05, pace: 6, caption: "הקפיץ דוחף יותר ויותר ככל שהוא מתכווץ, עד שהגוף נעצר ב-F. מה קבוע הקפיץ?",
      holds: (mm) => [{ at: mm.events.F, label: "עצירה רגעית: המהירות אפס", where: [X(L + 0.1), hC] }] },
    { from: (mm) => mm.events.F, to: (mm) => mm.events.top + 0.05, pace: 1, caption: "הגוף חוזר: החיכוך על CD שוב נגד התנועה. אחר כך הוא עולה במסילה החלקה. לאיזה גובה הוא מגיע?",
      holds: (mm) => [
        { at: mm.events.out, label: "עוזב את הקפיץ", where: [X(L), hC] },
        { at: mm.events.C, label: "חוזר לחלק החלק", where: [0, hC] },
        { at: mm.events.top, label: "עצירה רגעית: הגובה המרבי", where: [mm.state(mm.events.top).b.x, mm.state(mm.events.top).b.y] },
      ] },
    { from: (mm) => mm.events.D - 0.05, to: (mm) => mm.events.F + 0.05, pace: 6, caption: "קפיץ קשה יותר, באותו אורך. מה משתנה בכיווץ, ומה קורה לגובה שאליו הגוף יעלה?",
      holds: (mm) => [{ at: mm.events.F, label: "הכיווץ המרבי", where: [X(L + 0.1), hC] }] },
  ],
  draw: (P, mm, t, part) => {
    P.poly(pts.filter((_, i) => i % 10 === 0 || i === N), { close: false, fill: "none", tone: "line", w: 2.4 });
    P.line(0, hC, L, hC, { tone: "line", w: 2.4 }); P.poly([[0, hC], [L, hC], [L, hC - 0.06], [0, hC - 0.06]], { tone: "soft", fill: "soft" });
    P.line(L, hC, wallX, hC, { tone: "line", w: 2.4 });
    P.wall(wallX, hC, hC + 0.55, "right");
    const b = mm.state(t).b, s = b.s as number, v = b.v as number, x = s - sC;
    const bx = s < sC ? b.x : X(x), by = s < sC ? b.y : hC;
    const springStart = Math.max(X(L), bx) + 0.06;
    P.spring(springStart, hC + 0.16, wallX, hC + 0.16, { coils: 9, ampPx: 9 });
    P.block(bx, by, { wPx: 20, hPx: 18 });
    for (const [l, lx, ly, dy] of [["A", Ax, H, -12], ["B", Bx, 0, 16], ["C", 0, hC, 16], ["D", X(L), hC, 16], ["F", X(L + 0.1), hC, 30]] as const) P.mono(lx, ly, l, { tone: "data", size: 12, dyPx: dy });
    P.line(-2.9, 0, wallX, 0, { tone: "idle", w: 1, dash: "4 4" }); P.mono(-2.9, 0, "MN", { tone: "data", size: 10, dyPx: 14, anchor: "start" });
    // data where it acts
    if (part <= 1) { P.dim(Ax - 0.25, 0, Ax - 0.25, H, "H = 3 m", { offPx: 0 }); P.dim(-0.15, 0, -0.15, hC, "h = 1 m", { offPx: 0 }); }
    if (part === 2 || part === 4) { P.mono(L / 2, hC, "μ = 0.3", { tone: "data", size: 11, dyPx: 18 }); P.mono(L / 2, hC, "1 m", { tone: "data", size: 10, dyPx: 32 }); }
    if (part === 3 || part === 5) { P.dim(X(L), hC - 0.5, X(L + 0.1), hC - 0.5, "DF = 0.1 m", { offPx: 0 }); P.mono(1.6, hC, "1.5 kg", { tone: "data", size: 10, dyPx: -40 }); }
    if (Math.abs(v) > 0.05) { const sp = Math.hypot(b.vx, b.vy) || 1; P.arrowPx(bx, by + 0.35, (b.vx / sp) * Math.abs(v) * 6, (-b.vy / sp) * Math.abs(v) * 6, { tone: "vel", label: "V" }); }
    // friction against the motion on CD, and the spring's push beyond D
    if ((part === 2 || part === 4) && x >= 0 && x < L && Math.abs(v) > 0.05) P.arrowPx(bx, hC + 0.12, -Math.sign(v) * 26, 0, { tone: "force", label: "fk" });
    if ((part === 3 || part === 5) && x > L) P.arrowPx(bx + 0.08, hC + 0.12, -(10 + 400 * (x - L)), 0, { tone: "force", label: "F" });
    // where the energy goes (parts ב and ד): bars, no numbers
    if (part === 1 || part === 2 || part === 4) {
      const ev = mm.events;
      const lost = t <= ev.C1 ? 0 : t <= ev.D ? m * a * Math.min(x, L) : t <= ev.out ? m * a * L : t <= ev.C ? m * a * (L + (L - Math.min(L, Math.max(0, x)))) : 2 * m * a * L;
      bars(P, s, v, lost);
    }
    if (part === 0) askLabel(P, -1.2, 3.0, "Ek, UG, Usp ?", 0, 0);
    if (part === 1 && t >= mm.events.C1 - 1e-9) askLabel(P, 0, hC, "VC = ?", 0, -40);
    if (part === 2 && t >= mm.events.D - 1e-9) askLabel(P, X(L), hC, "VD = ?", 0, -40);
    if (part === 3 && t >= mm.events.F - 1e-9) askLabel(P, X(L + 0.1), hC, "K = ?", 0, -50);
    if (part === 4 && t >= mm.events.top - 1e-9) askLabel(P, bx, by, "h max = ?", -40, -30);
    if (part === 5) askLabel(P, X(1.3), hC + 0.16, "K ↑ : h ?", 0, -40);
  },
};
