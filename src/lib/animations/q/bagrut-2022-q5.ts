import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2022 q5: a 0.4 kg ball thrown up from 1 m reaches 6 m (v₀ = 10 m/s), falls to the ground at √120 ≈ 10.95 m/s and
 * bounces up at the same speed. Scenario e: on the way up it reaches 1 m at 10 m/s and hits ball 2, released from rest
 * at that moment: a head-on elastic collision of equal balls, so ball 1 stops (and falls) and ball 2 goes up at 10 m/s,
 * to 6 m. The two balls are drawn side by side, ball 2 a ball's width higher, so both are seen at the hit.
 */
const g = 10, y0 = 1, H = 6, v0 = Math.sqrt(2 * g * (H - y0)), vG = Math.sqrt(2 * g * H);
const tUp = v0 / g, tDown = Math.sqrt((2 * H) / g), t1 = (vG - v0) / g;
export const spec = storySpec({
  id: "bagrut-2022-q5",
  view: { x0: -4, x1: 4, y0: -0.5, y1: 7.2 },
  scale: 1,
  scenarios: {
    a: { init: { b: body(0, y0, 0, v0) }, phases: [
      { end: "top", acc: { b: [0, -g] }, dur: () => tUp, force: () => ({ b: [0, -g] }), until: (s) => s.b.vy <= 1e-9 },
      { end: "ground", acc: { b: [0, -g] }, dur: () => tDown, force: () => ({ b: [0, -g] }), until: (s) => s.b.y <= 0, jump: (s) => { s.b.vy = -s.b.vy; s.b.y = 0; } },
      { end: "one", acc: { b: [0, -g] }, dur: () => t1, force: () => ({ b: [0, -g] }), until: (s) => s.b.y >= y0 },
    ], record: { vG: ["ground", (s) => s.b.vy], v1: ["one", (s) => s.b.vy] } },
    e: { init: { b: body(0, y0, 0, v0), c: body(0, y0) }, phases: [
      { end: "top", acc: { b: [0, -g], c: [0, 0] }, dur: () => tUp, force: () => ({ b: [0, -g], c: [0, 0] }), until: (s) => s.b.vy <= 1e-9 },
      { end: "ground", acc: { b: [0, -g], c: [0, 0] }, dur: () => tDown, force: () => ({ b: [0, -g], c: [0, 0] }), until: (s) => s.b.y <= 0, jump: (s) => { s.b.vy = -s.b.vy; s.b.y = 0; } },
      { end: "hit", acc: { b: [0, -g], c: [0, 0] }, dur: () => t1, force: () => ({ b: [0, -g], c: [0, 0] }), until: (s) => s.b.y >= y0, jump: (s) => { s.c.vy = s.b.vy; s.b.vy = 0; } },
      { end: "peak2", acc: { b: [0, -g], c: [0, -g] }, dur: () => tUp, force: () => ({ b: [0, -g], c: [0, -g] }), until: (s) => s.c.vy <= 1e-9 },
    ], record: { u1: ["hit", (s) => s.b.vy], h2: ["peak2", (s) => s.c.y] } },
  },
  order: { a: ["top", "ground", "one"], e: ["top", "ground", "hit", "peak2"] },
  answers: { "a.vG": [vG, 1e-3], "a.v1": [v0, 1e-3], "e.u1": [0, 1e-9], "e.h2": [H, 1e-3] },
  parts: [
    { to: (m) => m.events["a.ground"], pace: 0.8, holds: (m) => [{ at: m.events["a.top"], label: "6 m" }], caption: "הכדור עולה עד שישה מטרים ונופל לקרקע. כמה מהר הוא פוגע בה?" },
    { to: (m) => m.events["a.ground"], pace: 0.8, caption: "הכדור יצא מהיד בגובה מטר, ופגע בקרקע נמוך יותר. מתי הוא מהיר יותר?" },
    { to: (m) => m.events["a.one"], pace: 0.8, holds: (m) => [{ at: m.events["a.ground"], label: "פגיעה" }], caption: "בפגיעה הכדור מתהפך מלמטה למעלה באותו גודל מהירות. האם התנע השתנה?" },
    { to: (m) => m.events["a.one"], pace: 0.8, holds: (m) => [{ at: m.events["a.ground"], label: "פגיעה" }], caption: "המהירות לפני ואחרי באותו גודל. מה זה אומר על האנרגיה הקינטית?" },
    { to: (m) => m.events["e.peak2"], pace: 0.8, holds: (m) => [{ at: m.events["e.hit"], label: "התנגשות" }], caption: "כדור 1 חוזר מהקרקע ופוגע בכדור 2 בדיוק כשמשחררים אותו. מה קורה לכל אחד?" },
    { to: (m) => m.events["e.hit"], pace: 0.8, caption: "התנגשות לא מצחית: התנע לפני ההתנגשות כלפי מעלה. איזה תרשים שומר על זה?" },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -4, 4);
    const e = part >= 4, st = m.state(t), b = st[e ? "e.b" : "a.b"];
    P.line(-3.2, y0, 3.2, y0, { tone: "idle", w: 1, dash: "4 4" });
    P.line(-3.2, H, 3.2, H, { tone: "idle", w: 1, dash: "4 4" });
    P.mono(-3.2, y0, "1 m", { tone: "data", size: 11, anchor: "end", dxPx: -4 });
    P.mono(-3.2, H, "6 m", { tone: "data", size: 11, anchor: "end", dxPx: -4 });
    P.ball(-0.15, b.y + 0.15, { rPx: 9, label: e ? "1" : "" });
    if (Math.abs(b.vy) > 1e-6) P.arrowPx(0.6, b.y + 0.15, 0, -b.vy * 4, { tone: "vel", label: "v" });
    if (e) { const c = st["e.c"]; P.ball(0.15, c.y + 0.45, { rPx: 9, tone: "runner", label: "2" }); if (Math.abs(c.vy) > 1e-6) P.arrowPx(1.2, c.y + 0.45, 0, -c.vy * 4, { tone: "vel", label: "v₂" }); }
    if (part === 0 && t >= m.events["a.ground"] - 1e-9) askLabel(P, 0, 0, "v = ?", 40, -20);
    if (part === 1) askLabel(P, 2, 3, "v₀ ? v", 0, 0);
    if (part === 2) askLabel(P, 0, 0, "J = ?", 40, -20);
    if (part === 3) askLabel(P, 0, 0, "W = ?", 40, -20);
    if (part === 4 && t >= m.events["e.hit"] - 1e-9) askLabel(P, 0, y0, "u₁, u₂ = ?", 60, -20);
    if (part === 5) askLabel(P, 0, y0, "?", 60, -20);
  },
});
