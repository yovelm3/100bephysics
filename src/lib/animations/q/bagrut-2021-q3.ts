import { body } from "../engine";
import { askLabel, storySpec } from "../kits";

/**
 * 2021 q3: horizontal throws at v₀ = 15 m/s (from the trend line, v₀² = slope·g/2). Scenario a: from h = 25 m, the
 * throw of part ה: it lands after √5 s, 33.5 m away, at 26.9 m/s, 56.1° below the horizontal. Scenario b: from the
 * table's five heights at once, to show d growing with h.
 */
const g = 10, v0 = Math.sqrt((44.972 * g) / 2), H = 25, HS = [10, 20, 30, 40, 50];
const tf = (h: number) => Math.sqrt((2 * h) / g);
const fall = { acc: { b: [0, -g] as [number, number] }, force: () => ({ b: [0, -g] as [number, number] }) };
const five = Object.fromEntries(HS.map((h, i) => [`b${i}`, body(0, h, v0, 0)]));
const acc5 = (i: number) => Object.fromEntries(HS.map((_h, j) => [`b${j}`, (j < i ? [0, 0] : [0, -g]) as [number, number]]));
export const spec = storySpec({
  id: "bagrut-2021-q3",
  view: { x0: -4, x1: 56, y0: -3, y1: 54 },
  scale: 55,
  scenarios: {
    a: { init: { b: body(0, H, v0, 0) }, phases: [{ end: "land", ...fall, dur: () => tf(H), until: (s) => s.b.y <= 0 }], record: { v: ["land", (s) => Math.hypot(s.b.vx, s.b.vy)], d: ["land", (s) => s.b.x] } },
    b: { init: five, phases: HS.map((h, i) => ({ end: `l${i}`, acc: acc5(i), dur: () => tf(h) - (i ? tf(HS[i - 1]) : 0), force: () => acc5(i), until: (s) => s[`b${i}`].y <= 0, jump: (s) => { s[`b${i}`].vx = 0; s[`b${i}`].vy = 0; s[`b${i}`].y = 0; } })), record: { d4: ["l4", (s) => s.b4.x] } },
  },
  order: { a: ["land"], b: HS.map((_h, i) => `l${i}`) },
  answers: { "a.v": [Math.hypot(v0, g * tf(H)), 1e-3], "b.d4": [v0 * tf(50), 1e-3] },
  parts: [
    { to: (m) => m.events["a.land"], pace: 0.6, caption: "הכדור נזרק אופקית. האם משהו דוחף אותו הצידה בזמן הנפילה?" },
    { to: (m) => m.events["a.land"], pace: 0.6, caption: "בכיוון האנכי הכדור מתחיל מאפס ונופל. איך המהירות האנכית משתנה?" },
    { to: (m) => m.events["b.l4"], pace: 0.6, caption: "מגובה גבוה יותר הכדור נופל יותר זמן, ולכן מגיע רחוק יותר. איך ריבוע המרחק קשור לגובה?" },
    { to: (m) => m.events["b.l4"], pace: 0.6, caption: "חמש זריקות, חמישה גבהים. איך ייראו הזוגות מהטבלה על מערכת צירים?" },
    { to: (m) => m.events["b.l4"], pace: 0.6, caption: "הנקודות כמעט על קו אחד. איזה קו עובר הכי קרוב לכולן?" },
    { to: (m) => m.events["b.l4"], pace: 0.6, caption: "השיפוע של הקו מספר משהו על המהירות שבה הכדור נזרק. מה?" },
    { to: (m) => m.events["a.land"], pace: 0.6, caption: "מעשרים וחמישה מטרים: כמה מהר הכדור פוגע בקרקע, ובאיזו זווית?" },
  ],
  draw: (P, m, t, part) => {
    const st = m.state(t);
    P.ground(0, -4, 56);
    const many = part >= 2 && part <= 5;
    const hs = many ? HS : [H];
    for (const h of hs) { P.line(-2, h, 0, h, { tone: "line", w: 2 }); P.mono(-2, h, `${h} m`, { tone: "data", size: 10, anchor: "end", dxPx: -3 }); }
    P.line(0, 0, 0, many ? 50 : H, { tone: "line", w: 2 });
    if (many) HS.forEach((_h, i) => { const b = st[`b.b${i}`]; P.ball(b.x, b.y, { rPx: 5 }); });
    else { const b = st["a.b"]; P.ball(b.x, b.y, { rPx: 6 }); if (b.y > 1e-6) { if (part !== 1) P.arrowPx(b.x, b.y, b.vx * 2, 0, { tone: "vel", label: "v_x" }); if (part !== 0) P.arrowPx(b.x, b.y, 0, -b.vy * 2, { tone: "vel", label: "v_y" }); } }
    if (part === 0) askLabel(P, 20, 40, "v_x(t) ?", 0, 0);
    if (part === 1) askLabel(P, 20, 40, "v_y(t) ?", 0, 0);
    if (part === 2) askLabel(P, 30, 50, "d²(h) ?", 0, 0);
    if (part === 3 || part === 4) askLabel(P, 30, 50, "d² – h", 0, 0);
    if (part === 5) askLabel(P, 30, 50, "v₀ = ?", 0, 0);
    if (part === 6 && t >= m.events["a.land"] - 1e-9) askLabel(P, st["a.b"].x, 0, "v = ?", 10, -30);
  },
});
