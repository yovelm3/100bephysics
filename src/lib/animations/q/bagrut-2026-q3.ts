import { body, type Model, type Painter } from "../engine";
import { arc, askLabel, fallPhase, joinSpecs, storySpec, trackMotion } from "../kits";

/**
 * 2026 q3: a smooth track: from A (H = 1.1 m, from energy: H = h + V_E²/2g) down to B, around a vertical loop
 * (r = 0.1 m, center O, C on the upper right, D at the top), then up to the end E (h = 0.3 m) leaving at 37°.
 * The shape of the descent and of the exit curve is not given: the descent is an arc of radius 1.2 m, the exit an arc
 * whose end is 0.3 m high and tilted 37° (radius 0.3/(1 − cos 37°)); only heights matter on a smooth track.
 * Part ד2: released from H1 = 2.5r (the least height), the speed at D is √(g·r). Parts ג, ה: the flight after E.
 */
export const g = 10, r = 0.1, h = 0.3, vE = 4, al = (37 * Math.PI) / 180, H = h + vE * vE / (2 * g), H1 = 2.5 * r;
const tail = (p: [number, number][]) => p.slice(1);
const descent = (Hs: number, Rd: number) => { const a0 = Math.acos((Rd - Hs) / Rd); return arc(0, Rd, Rd, -a0, 0, 300); };
const loop = tail(arc(0, r, r, 0, 2 * Math.PI, 600));
export const gap = 0.12, Re = h / (1 - Math.cos(al));
const exit: [number, number][] = [[gap, 0], ...tail(arc(gap, Re, Re, 0, al, 300))];
export const main = [...descent(H, 1.2), ...loop, ...exit];
export const iB = 300, iC = iB + Math.round((600 * (Math.PI / 2 + (40 * Math.PI) / 180)) / (2 * Math.PI)), iD = iB + 300;
export const xE = exit[exit.length - 1][0];
const trackDraw = (P: Painter, Hs: number) => {
  P.ground(0, -1.3, 1.2);
  P.mono(0, r, "O", { tone: "data", size: 10, dxPx: 8 });
  P.circle(0, r, 2, { fill: "line" });
  P.mono(0, 0, "B", { tone: "data", size: 11, dyPx: 14 });
  P.mono(0, 2 * r, "D", { tone: "data", size: 11, dyPx: -8 });
  P.mono(xE, h, "E", { tone: "data", size: 11, dxPx: 10, dyPx: -6 });
  P.mono(-Math.sqrt(1.2 ** 2 - (1.2 - Hs) ** 2), Hs, Hs > 0.5 ? "A" : "", { tone: "data", size: 11, dxPx: -10 });
};
const one = trackMotion({
  id: "bagrut-2026-q3", path: main, points: { B: iB, C: iC, D: iD },
  answers: { vEnd: [vE, 2e-3] },
  view: { x0: -1.3, x1: 1.2, y0: -0.1, y1: 1.25 },
  parts: [
    { to: (m) => m.events.end, pace: 2, caption: "הגוף משתחרר ממנוחה בנקודה A, עובר בלולאה ויוצא ב-E במהירות 4 m/s. מאיזה גובה שוחרר?", ask: (P) => askLabel(P, -1.18, 0.55, "H = ?", -24, 0) },
    { to: (m) => m.events.C, pace: 4, caption: "בנקודה C, בחלק העליון של הלולאה: לאן מכוונת התאוצה של הגוף?", holds: (m) => [{ at: m.events.C, label: "C" }], ask: (P, m, t) => { if (t >= m.events.C - 1e-9) { const b = m.state(t).b; askLabel(P, b.x, b.y, "a ?", 18, -14); } } },
  ],
  extra: (P) => trackDraw(P, H),
});
export const low = [...descent(H1, 0.5), ...loop];
const two = trackMotion({
  id: "bagrut-2026-q3", path: low, points: { D: 300 + 300 },
  answers: { "v@D": [Math.sqrt(g * r), 2e-3] },
  view: { x0: -1.3, x1: 1.2, y0: -0.1, y1: 1.25 },
  parts: [
    // ד1: "in another case" the body is released from H₁ < H, not from A
    { to: (m) => m.events.D, pace: 4, caption: "בראש הלולאה, בנקודה D: אילו כוחות פועלים על הגוף?", holds: (m) => [{ at: m.events.D, label: "D" }], ask: (P, m, t) => { if (t >= m.events.D - 1e-9) askLabel(P, 0, 2 * r, "?", 0, -24); } },
    { to: (m) => m.events.end, pace: 3, caption: "משחררים מגובה נמוך יותר. מה הגובה הקטן ביותר שבו הגוף עוד לא מתנתק בראש הלולאה?", ask: (P) => askLabel(P, -0.43, H1 / 2, "H₁ = ?", -24, 0) }],
  extra: (P) => trackDraw(P, H1),
});
const fly = storySpec({
  id: "bagrut-2026-q3",
  view: { x0: -1.3, x1: 2.6, y0: -0.1, y1: 1.25 },
  scale: 2,
  story: {
    init: { b: body(xE, h, vE * Math.cos(al), vE * Math.sin(al)) },
    phases: [
      { end: "top", acc: { b: [0, -g] }, dur: (s) => s.b.vy / g, force: () => ({ b: [0, -g] }), until: (s) => s.b.vy <= 0 },
      fallPhase({ end: "land", body: "b", toY: 0 }),
    ],
    record: { vImp: ["land", (s) => Math.hypot(s.b.vx, s.b.vy)], ang: ["land", (s) => (Math.atan2(-s.b.vy, s.b.vx) * 180) / Math.PI], yTop: ["top", (s) => s.b.y] },
  },
  order: ["top", "land"],
  answers: { vImp: [4.69041575982343, 1e-3], ang: [47.072009723183136, 0.02] },
  parts: [
    { to: (m) => m.events.land, pace: 2, caption: "אחרי E הגוף עף באוויר עד הקרקע. מה מהירות הפגיעה, בגודל ובכיוון?" },
    { to: (m) => m.events.land, pace: 2, caption: "האם בשיא המעוף הגוף גבוה יותר מ-A, נמוך יותר או באותו גובה?", holds: (m) => [{ at: m.events.top, label: "השיא" }] },
  ],
  draw: (P: Painter, m: Model, t: number, part: number) => {
    P.poly(main.filter((_, i) => i > iD + 200), { close: false, fill: "none", tone: "line", w: 2.4 });
    P.poly(main.slice(0, iB + 1), { close: false, fill: "none", tone: "line", w: 2.4 });
    P.ring(0, r, r, { tone: "line", w: 2.4 });
    trackDraw(P, H);
    P.line(-1.25, H, 2.5, H, { tone: "idle", w: 1, dash: "4 4" });
    const b = m.state(t).b;
    P.ball(b.x, b.y, { rPx: 7 });
    if (part === 0 && t >= m.events.land - 1e-9) askLabel(P, b.x, 0, "v = ?", 0, -30);
    if (part === 1 && t >= m.events.top - 1e-9) askLabel(P, m.state(m.events.top).b.x, m.state(m.events.top).b.y, "y max ?", 0, -24);
  },
});
export const spec = joinSpecs(
  "bagrut-2026-q3",
  [{ key: "t", spec: one, parts: [0, 1] }, { key: "l", spec: two, parts: [0, 1] }, { key: "f", spec: fly, parts: [0, 1] }],
  [["t", 0], ["t", 1], ["f", 0], ["l", 0], ["l", 1], ["f", 1]],
);
