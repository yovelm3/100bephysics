import { nameText } from "@/components/animation3d/primitives";
import { describe, expect, it } from "vitest";
import { M_SWAP } from "../animations/q/bagrut-2016-q4";
import { scene as sc, swapFade } from "./scenes/bagrut-2016-q4";
import { liveCursor, partWindow } from "./scenes/_kit";
import type { Item } from "./types";

type Arrow = Extract<Item, { kind: "arrow" }>;
type Box = Extract<Item, { kind: "box" }>;
const m = sc.base.formula();
const at = (p: number, t: number) => sc.frame(m, t, p);
const arrows = (p: number, t: number) => at(p, t).filter((i): i is Arrow => i.kind === "arrow");
const box = (p: number, t: number, id: string) => at(p, t).find((i) => i.id === id) as Box;

/** 2016 q4, each part with its own story (the owner's design of 2026-12-28). */
describe("2016 q4: six parts, six stories", () => {
  it("the speeds are exactly the question's graph at every moment, also during the contact", () => {
    const on = (pts: [number, number][], x: number) => { const i = pts.findIndex((q) => q[0] >= x), [a, b] = [pts[Math.max(0, i - 1)], pts[i]]; return a === b || b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
    const [gm, gM] = sc.parts![0].panel!.graph!.lines;
    for (let i = 0; i <= 70; i++) { const ms = i * 0.05, s = m.state(ms / 1000); expect(s.a.vx).toBeCloseTo(on(gm.pts, ms), 9); expect(s.b.vx).toBeCloseTo(on(gM.pts, ms), 9); }
  });
  it("א: only m matters: M is faded with no arrow, and a point rides on m's line", () => {
    expect(box(0, 0.002, "M").opacity).toBeLessThan(0.5);
    expect(box(0, 0.002, "m").opacity).toBeUndefined();
    expect(arrows(0, 0.0032).map((a) => a.id)).toEqual(["vm"]);
    expect(sc.parts![0].panel!.graph!.lines.map((l) => [!!l.mark, !!l.faint])).toEqual([[true, false], [false, true]]);
    expect(m.state(m.events.stop).a.vx).toBeCloseTo(0, 9);
  });
  it("ב: a stop at the hit and one at the parting", () => expect(sc.parts![1].holds!(m).map((h) => h.at)).toEqual([m.events.hit, m.events.sep]));
  it("ג: the contact alone; blue forward on M, crimson back on m, equal fixed lengths, no velocities", () => {
    const [a, b] = partWindow(sc, m, 2);
    expect(a).toBeGreaterThan(0.0007); expect(b).toBeLessThan(0.0033);
    expect(arrows(2, a)).toEqual([]); expect(arrows(2, b)).toEqual([]);
    const f = Object.fromEntries(arrows(2, 0.002).map((x) => [x.id, x]));
    expect(Object.keys(f).sort()).toEqual(["FM", "Fm"]);
    expect([f.FM.tone, f.Fm.tone]).toEqual(["vel", "force"]);
    expect(f.FM.vec[0]).toBeGreaterThan(0); expect(f.Fm.vec[0]).toBeCloseTo(-f.FM.vec[0], 12);
    expect(f.FM.fixed && f.Fm.fixed).toBe(true);
  });
  it("ד: the contact time is marked on the graph, and no force is drawn", () => {
    expect(sc.parts![3].panel!.graph!.band).toMatchObject({ from: 1, to: 3 });
    expect(arrows(3, 0.002).every((a) => a.per === "vel")).toBe(true);
  });
  it("ה: before and after side by side at the same pace, never touching each other, no marker on the graph", () => {
    expect(liveCursor(sc.parts![4].panel!.graph!)).toBe(false);
    const [a, b] = partWindow(sc, m, 4);
    for (const t of [a, (a + b) / 2, b]) expect(box(4, t, "m2").at[0] - box(4, t, "M").at[0]).toBeGreaterThan(box(4, t, "M").size[0]);
    const v = Object.fromEntries(arrows(4, 0.0005).map((x) => [x.id, x.mag! * Math.sign(x.vec[0])]));
    expect(v.vm).toBeCloseTo(2, 9); expect(v.vM).toBeUndefined(); expect(v.vm2).toBeCloseTo(-1.2, 9); expect(v.vM2).toBeCloseTo(0.8, 9);
  });
  it("ו: M is gone before M′ comes in, both before the hit; m goes on forward, slower; the mass is never written", () => {
    const hit = m.events["swap.hit"];
    for (let i = 0; i <= 50; i++) { const [out, into] = swapFade((hit * i) / 50, hit); expect(Math.min(out, into)).toBe(0); }
    expect(swapFade(hit, hit)).toEqual([0, 1]);
    const v = m.state(m.events["swap.end"])["swap.a"].vx;
    expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(2);
    expect(M_SWAP).toBeLessThan(0.5);
    expect(JSON.stringify([sc.parts![5], at(5, 0), at(5, 0.004).filter((i) => i.kind === "label")])).not.toContain(String(M_SWAP));
    expect(sc.parts![5].panel!.graph).toBeUndefined();
  });
  it("ו: the name painted on the new body is M′, not M", () => {
    expect(nameText({ tex: "M'", tone: "text", onBody: true })).toBe("M\u2032");
    expect(nameText({ tex: "M", tone: "text", onBody: true })).toBe("M");
    expect(nameText({ tex: "m_1", tone: "text", onBody: true })).toBe("m1");
  });
});
