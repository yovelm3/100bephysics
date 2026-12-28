import { body, scenarios, storyFormula, storySimulation, type AnimSpec, type Model, type State, type Story } from "../engine";
import { askLabel } from "../kits";

/**
 * 2016 q4: m = 0.5 kg at 2 m/s hits M at rest, elastically; the graph (in ms) shows m going back at 1.2 m/s and M going on
 * at 0.8 m/s (M = 2 kg); they touch at 1 ms and part at 3 ms, as in the question's graph. Both lines are straight during
 * the contact, so the force between the boxes is constant (F = 800 N), and the speeds here are exactly the graph's.
 * Bodies `a` (m) and `b` (M): the question's collision. Bodies `swap.a` (m) and `swap.b` (M′): part ו, where another box
 * stands in M's place. A box lighter than the greatest mass is shown (0.2 kg, never written on the screen), so m goes on
 * forward, more slowly. Its contact also lasts 2 ms.
 * Build 1: closed formulas with the speeds of an elastic collision. Build 2: step by step from the force alone; the
 * contact and the parting are seen from the places of the boxes.
 * Time is in seconds here (the clock shows thousandths).
 */
const W = 0.002, TAU = 0.002, V = 2, m1 = 0.5;
export const M_SWAP = 0.2;
const after = (mb: number) => ({ va: ((m1 - mb) / (m1 + mb)) * V, vb: ((2 * m1) / (m1 + mb)) * V });

function story(mb: number, x0: number, tail: number): Story {
  const u = after(mb), aA = (u.va - V) / TAU, aB = u.vb / TAU;
  const F = (2 * ((m1 * mb) / (m1 + mb)) * V) / TAU; // the constant force that gives the elastic push in TAU
  const gap = (s: State) => s.b.x - s.a.x - W;
  const push = (s: State) => (gap(s) <= 1e-12 ? F : 0);
  return {
    init: { a: body(x0, 0, V, 0), b: body(0, 0, 0, 0) },
    phases: [
      { end: "hit", acc: {}, dur: (s) => (s.b.x - s.a.x - W) / V, force: () => ({}), until: (s) => gap(s) <= 0 },
      { end: "sep", acc: { a: [aA, 0], b: [aB, 0] }, dur: () => TAU, force: (s) => ({ a: [-push(s) / m1, 0], b: [push(s) / mb, 0] }), until: (s) => s.b.vx > s.a.vx && gap(s) >= 0 },
      { end: "end", acc: {}, dur: () => tail, force: () => ({}), until: (_s, t, t0) => t >= t0 + tail - 1e-12 },
    ],
    record: { va: ["sep", (s) => s.a.vx], vb: ["sep", (s) => s.b.vx] },
    ...(u.va < 0 ? { marks: { stop: [(f: Model) => f.events.hit + V / -aA, (s: State) => s.a.vx <= 0] as [(f: Model) => number, (s: State, t: number) => boolean] } } : {}),
    dt: TAU / 4000,
  };
}
const main = story(2, -0.004, 0.001), swap = story(M_SWAP, -0.0056, 0.0004);
const both = (build: (s: Story) => Model) => (): Model => {
  const A = build(main), B = build(swap);
  const pre = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`swap.${k}`, v]));
  return { state: (t) => ({ ...A.state(t), ...pre(B.state(t)) }), events: { ...A.events, ...pre(B.events) }, values: { ...A.values, ...pre(B.values) } };
};
/** The graph of the question ends here (3.5 ms). */
const GRAPH_END = 0.0035;
const whole = { to: () => GRAPH_END, pace: 2000, hideClock: true };
export const spec: AnimSpec = {
  id: "bagrut-2016-q4",
  formula: both(storyFormula),
  simulation: both(storySimulation),
  order: scenarios(["hit", "stop", "sep", "end"], ["swap.hit", "swap.sep", "swap.end"]),
  scale: 0.008,
  relTol: 3e-3,
  tolTime: TAU / 200,
  answers: { va: [-1.2, 1e-9], vb: [0.8, 1e-9], hit: [0.001, 1e-9], sep: [0.003, 1e-9] },
  view: { x0: -0.0056, x1: 0.004, y0: -0.0012, y1: 0.0028 },
  parts: [
    { ...whole, caption: "איך נעה התיבה m בזמן שבגרף?" },
    { ...whole, caption: "מה המסה של התיבה M?" },
    { ...whole, from: (m) => m.events.hit - 0.0002, to: (m) => m.events.sep + 0.0002, caption: "מה הכוח השקול הממוצע על M בזמן ההתנגשות?" },
    { ...whole, caption: "למה השיפועים של שתי העקומות שונים בגודל ובסימן בזמן ההתנגשות?" },
    { ...whole, caption: "הוכיחו שההתנגשות אלסטית." },
    { ...whole, to: (m) => m.events["swap.end"], caption: "מה המסה המרבית של M′, כך ש-m לא תשנה את כיוון התנועה שלה?" },
  ],
  draw: (P, m, t, part) => {
    P.line(-0.0039, 0, 0.0039, 0, { tone: "line", w: 2 });
    const s = m.state(t), a = part === 5 ? s["swap.a"] : s.a, b = part === 5 ? s["swap.b"] : s.b;
    P.block(a.x, 0, { wPx: 40, hPx: 30, label: "m" });
    P.block(b.x, 0, { wPx: 60, hPx: 44, label: part === 5 ? "M′" : "M", tone: "b2" });
    P.arrowPx(a.x, 0.0012, a.vx * 30, 0, { tone: "vel" }); P.arrowPx(b.x, 0.0017, b.vx * 30, 0, { tone: "vel" });
    const done = t >= m.events[part === 5 ? "swap.sep" : "sep"] - 1e-9;
    const asks = ["?", "M = ?", "F avg = ?", "?", "K = const ?", "M′ max = ?"];
    if (part === 0 || done) askLabel(P, part === 0 ? a.x : 0, 0.0023, asks[part], 0, 0);
  },
};
