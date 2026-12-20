import { body } from "../engine";
import { askLabel, fallPhase, storySpec } from "../kits";

/**
 * 2025 q1: a javelin followed from the top of its path (t = 0) until it lands. Throw 1: horizontal speed 74 km/h at
 * the top, lands at 42°, so the drop H follows from vy = vx·tan 42° (H = vy²/2g). Throw 2: the top is 1 m lower and it
 * lands at the same x = L, so vx2 = L / √(2(H − 1)/g). The model starts at the top of each throw; x from the origin.
 */
const g = 10, vx = 74 / 3.6, vy = vx * Math.tan((42 * Math.PI) / 180), H = vy * vy / (2 * g);
const L = vx * vy / g, H2 = H - 1, vx2 = L / Math.sqrt((2 * H2) / g);
const throwStory = (h: number, v: number) => ({
  init: { b: body(0, h, v, 0) },
  phases: [fallPhase({ end: "land", body: "b", toY: 0 })],
  record: { vImp: ["land", (s) => Math.hypot(s.b.vx, s.b.vy)], L: ["land", (s) => s.b.x], vx: ["land", (s) => s.b.vx] } as Record<string, [string, (s: import("../engine").State) => number]>,
});
const end = (m: import("../engine").Model) => Math.max(m.events["a.land"], m.events["b.land"] ?? 0);
export const spec = storySpec({
  id: "bagrut-2025-q1",
  view: { x0: -4, x1: 44, y0: -2, y1: 21 },
  scale: 40,
  scenarios: { a: throwStory(H, vx), b: throwStory(H2, vx2) },
  order: { a: ["land"], b: ["land"] },
  answers: { "a.vImp": [27.66022833079773, 0.01], "a.L": [L, 1e-3], "b.L": [L, 0.01], "b.vx": [21.183240269950574, 0.01] },
  parts: [
    { to: (m) => m.events["a.land"], pace: 1.5, caption: "הכידון יוצא משיא הגובה ועף עד הקרקע. מה קורה לתנועה שלו בכל ציר בנפרד?" },
    { to: (m) => m.events["a.land"], pace: 1.5, caption: "הכידון ננעץ בקרקע בזווית של 42°. מה גודל המהירות שלו ברגע הפגיעה?" },
    { to: (m) => m.events["a.land"], pace: 1.5, caption: "מאיזה גובה התחיל הכידון את המעקב? מה הגובה H?" },
    { to: end, pace: 1.5, caption: "בהטלה השנייה השיא נמוך במטר, והכידון נוחת באותה נקודה. מה המהירות האופקית בשיא?" },
    { to: end, pace: 1.5, caption: "בלי חישוב: האם הכידון השני פוגע בקרקע בזווית קטנה יותר, גדולה יותר או שווה?" },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -4, 44);
    P.line(0, 0, 0, 20, { tone: "idle", w: 1, dash: "4 4" });
    P.mono(0, 0, "x = 0", { tone: "data", size: 11, dyPx: 16 });
    const both = part >= 3;
    const a = m.state(t)["a.b"];
    P.ball(a.x, a.y, { rPx: 6, label: both ? "1" : undefined });
    P.arrowPx(a.x, a.y, 40, 0, { tone: "vel", label: "vₓ" });
    if (both) { const b = m.state(t)["b.b"]; P.ball(b.x, b.y, { rPx: 6, tone: "b2", label: "2" }); }
    const landed = t >= m.events["a.land"] - 1e-9;
    if (part === 0) askLabel(P, a.x, a.y, "x(t), y(t) ?", 0, -26);
    if (part === 1 && landed) askLabel(P, a.x, 0, "v = ?", 0, -30);
    if (part === 2) askLabel(P, 0, H / 2, "H = ?", -24, 0);
    if (part === 3) { const b = m.state(t)["b.b"]; askLabel(P, b.x, b.y, "vₓ₂ = ?", 0, -26); }
    if (part === 4 && landed) askLabel(P, L, 0, "θ₂ ?", 0, -30);
  },
});
