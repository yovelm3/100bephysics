import { body } from "../engine";
import { askLabel, askWidth, fallPhase, storySpec } from "../kits";

/** 1990 q1: a ball thrown horizontally from a 5 m roof at 5 m/s; then with an extra horizontal force of 0.2 N (m = 0.1 kg); then dropped with that force. */
const h = 5, v0 = 5, aF = 0.2 / 0.1;
const roof = () => ({ b: body(0, h, v0, 0) });
export const spec = storySpec({
  id: "bagrut-1990-q1",
  view: { x0: -2.5, x1: 9, y0: -1.9, y1: 7.4 },
  scale: 8,
  scenarios: {
    plain: { init: roof(), phases: [fallPhase({ end: "hit", body: "b", toY: 0 })], record: { xHit: ["hit", (s) => s.b.x], vHit: ["hit", (s) => Math.hypot(s.b.vx, s.b.vy)] } },
    force: { init: roof(), phases: [fallPhase({ end: "hit", body: "b", toY: 0, ax: aF })], record: { xHit: ["hit", (s) => s.b.x] } },
    drop: { init: { b: body(0, h, 0, 0) }, phases: [fallPhase({ end: "hit", body: "b", toY: 0, ax: aF })], record: { xHit: ["hit", (s) => s.b.x] } },
  },
  order: { plain: ["hit"], force: ["hit"], drop: ["hit"] },
  answers: { "plain.xHit": [5, 1e-9], "plain.vHit": [11.18, 0.01], "force.xHit": [6, 1e-9] },
  parts: [
    { to: (m) => m.events["plain.hit"], pace: 2.5, caption: "הכדור נזרק אופקית מהגג. באיזה מרחק מבסיס הבניין הוא פוגע בקרקע?",
      holds: (m) => [{ at: 0.01, label: "רגע הזריקה: המהירות אופקית בלבד" }, { at: m.events["plain.hit"], label: "פוגע בקרקע" }] },
    { to: (m) => m.events["plain.hit"], pace: 2.5, caption: "המהירות האופקית נשארת, והמהירות האנכית גדלה. מה גודל המהירות ברגע הפגיעה?",
      holds: (m) => [{ at: 0.6, label: "הרכיב האופקי לא משתנה, והרכיב האנכי גדל" }, { at: m.events["plain.hit"], label: "רגע הפגיעה: מאילו רכיבים מורכבת המהירות?" }] },
    { to: (m) => m.events["force.hit"], pace: 2.5, caption: "עכשיו פועל על הכדור גם כוח אופקי קבוע בכיוון הזריקה. איפה הוא פוגע בקרקע?",
      holds: (m) => [{ at: 0.01, label: "החוק השני של ניוטון: שני כוחות קבועים, ויש תאוצה בשני הצירים" }, { at: m.events["force.hit"], label: "פוגע בקרקע" }] },
    { to: (m) => m.events["drop.hit"], pace: 2.5, caption: "הכדור משוחרר ממנוחה, ופועל עליו אותו כוח אופקי. מה צורת המסלול שלו?",
      holds: () => [{ at: 0.01, label: "יוצא ממנוחה: אותם שני כוחות, בלי מהירות התחלתית" }, { at: 0.6, label: "הכוחות לא משתנים לאורך כל התנועה" }] },
  ],
  draw: (P, m, t, part) => {
    P.ground(0, -2.4, 8.4);
    P.poly([[-1.6, 0], [0, 0], [0, h], [-1.6, h]]);
    P.dim(-1.6, 0, -1.6, h, "5 m", { offPx: 10 });
    // the positive directions: up (owner's rule for every throw), and along the throw
    P.arrow(7.9, 1.2, 7.9, 2.6, { tone: "text", w: 2 });
    P.arrow(7.9, 1.2, 9.3, 1.2, { tone: "text", w: 2 });
    P.mono(7.9, 2.6, "+y", { tone: "text", size: 12, dyPx: -8 });
    P.mono(9.3, 1.2, "+x", { tone: "text", size: 12, dxPx: 16, dyPx: 4 });
    const key = ["plain", "plain", "force", "drop"][part];
    const end = m.events[`${key}.hit`];
    const s = m.state(Math.min(t, end))[`${key}.b`];
    // the path so far (dots every 0.1 s), as the ball moves
    // no trail in part ד: the shape of the path is what is asked
    if (part < 3) for (let u = 0; u < Math.min(t, end); u += 0.1) { const p = m.state(u)[`${key}.b`]; P.circle(p.x, p.y, 2, { fill: "idle" }); }
    P.ball(s.x, s.y, { rPx: 7 });
    const done = t >= end - 1e-9;
    // the ball's center, in screen pixels: every arrow starts there
    const cx = P.sx(s.x), cy = P.sy(s.y) - 7;
    const vec = (dx: number, dy: number, tone: "vel" | "ask" | "force", w = 3) => P.arrowScreen(cx, cy, cx + dx, cy + dy, { tone, w });
    const tag = (x: number, y: number, text: string, tone: "vel" | "ask" | "force", anchor: "start" | "middle" | "end" = "middle") => P.textPx(x, y, text, { tone, size: 13, anchor, weight: 700 });
    // data in one free spot on the right, and what is asked under it
    const data = (text: string, row = 0) => P.textPx(P.sx(5.9), P.sy(5.2) + row * 22, text, { tone: "data", size: 12, anchor: "start" });
    const ask = (text: string) => askLabel(P, 5.9, 3.5, text, 0, 0);
    if (t < 0.25 && part < 2) data("V0 = 5 m/s");
    if (part >= 2) { data("F = 0.2 N"); data("m = 0.1 kg", 1); }
    if (part < 2) {
      // the two parts of the velocity: horizontal stays, vertical grows. Each label appears once its arrow stands apart.
      const dx = s.vx * 6, dy = -s.vy * 6;
      vec(dx, 0, "vel");
      tag(cx + dx + 5, cy + 5, "Vx", "vel", "start");
      if (dy > 4) vec(0, dy, "vel");
      if (dy > 22) tag(cx - 7, cy + dy, "Vy", "vel", "end");
      if (part === 1 && dy > 30) {
        P.path([[cx + dx, cy], [cx + dx, cy + dy], [cx, cy + dy]], { tone: "idle", w: 1, dash: "3 3" });
        vec(dx, dy, "ask", 3.5);
        tag(cx + dx + 7, cy + dy + 6, "V", "ask", "start");
      }
    } else {
      // the force diagram on the moving ball: the constant horizontal force, shorter than the weight (not to exact scale)
      vec(18, 0, "force");
      tag(cx + 24, cy + 5, "F", "force", "start");
      vec(0, 40, "force");
      tag(cx - 7, cy + 40, "mg", "force", "end");
    }
    if ((part === 0 || part === 2) && done) { askWidth(P, 0, s.x, 0, "d = ?", 62); P.path([[P.sx(0), P.sy(0)], [P.sx(0), P.sy(0) + 66]], { tone: "idle", w: 1, dash: "3 3" }); }
    if (part === 1 && done) ask("V = ?");
    if (part === 3 && done) P.heb(5.9, 3.5, "מה צורת המסלול?", { tone: "ask", anchor: "end", dxPx: 0 });
  },
});
