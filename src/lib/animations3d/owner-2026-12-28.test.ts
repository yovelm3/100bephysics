import { describe, expect, it } from "vitest";
import { len } from "./math";
import { SCENES3D } from "./scenes";
import { liveCursor, PLAY_SECONDS, partWindow, playPace, shownLegend } from "./scenes/_kit";
import type { Item } from "./types";

type Arrow = Extract<Item, { kind: "arrow" }>;
const load = async (id: string) => (await SCENES3D[id]()).scene;
const arrows = (items: Item[]) => items.filter((i): i is Arrow => i.kind === "arrow");
const samples = (a: number, b: number, n = 25) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

/** The owner's notes on Bagrut 2016 (2026-12-28), as rules for every scene. */
describe("owner's notes on Bagrut 2016, on every question", () => {
  it("every moving part plays between 5 and 20 seconds, and at least 8 with a marker on a graph", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula();
      sc.base.parts.forEach((_, p) => {
        const [a, b] = partWindow(sc, m, p);
        if (b - a < 1e-9) return;
        const secs = (b - a) * playPace(sc, m, p), g = sc.parts?.[p]?.panel?.graph;
        expect(secs, `${id} ${p}`).toBeGreaterThanOrEqual((g && liveCursor(g) ? PLAY_SECONDS.graph : PLAY_SECONDS.min) - 1e-6);
        expect(secs, `${id} ${p}`).toBeLessThanOrEqual(PLAY_SECONDS.max + 1e-6);
      });
    }
  });

  it("a velocity that is asked grows and shrinks exactly with the model's speed", async () => {
    // [scene, part, the body's key, arrow]
    const cases: [string, number, string, string][] = [
      ["2016-q1", 0, "base.cat", "vCat"], ["2016-q1", 3, "base.toy", "vToy"], ["2016-q3", 0, "arc:b", "v"], ["2016-q3", 3, "floor:b", "v"],
      ["2014-q4", 0, "b", "v"], ["2015-q4", 0, "b", "v"], ["2018-q3", 3, "b", "v"], ["2021-q2", 3, "A", "vA"], ["2021-q4", 4, "b", "v"],
      ["2022-q5", 0, "a.b", "v"], ["2023-q2", 0, "b", "v"], ["2023-q4", 1, "h:b", "v"], ["2024-q5", 3, "b", "v"], ["2025-q2", 4, "b", "v"], ["2026-q4", 1, "e2.b", "v"],
    ];
    for (const [q, p, key, aid] of cases) {
      const sc = await load(`bagrut-${q}`), m = sc.base.formula(), [a, b] = partWindow(sc, m, p);
      const ratios: number[] = [];
      for (const t of samples(a, b)) {
        const ar = arrows(sc.frame(m, t, p)).find((x) => x.id === aid), s = m.state(t)[key];
        if (ar) { expect(ar.grows, `${q} ${p}`).toBe(true); ratios.push(len(ar.vec) / Math.hypot(s.vx, s.vy)); }
      }
      expect(ratios.length, `${q} ${p}`).toBeGreaterThan(5);
      expect(Math.max(...ratios) / Math.min(...ratios), `${q} ${p}: one proportion`).toBeCloseTo(1, 6);
    }
  });

  it("a part that asks to compare speeds or name the motion keeps the fixed length (its length would be the answer)", async () => {
    for (const [q, p] of [["2011-q1", 0], ["2015-q4", 1], ["2017-q7", 0], ["2022-q5", 1], ["2023-q4", 6], ["2025-q1", 0], ["2026-q4", 4]] as const) {
      const sc = await load(`bagrut-${q}`), m = sc.base.formula(), [a, b] = partWindow(sc, m, p);
      const ls = samples(a, b).flatMap((t) => arrows(sc.frame(m, t, p)).filter((x) => /^v/.test(x.id)).map((x) => { expect(x.grows, q).toBeUndefined(); return len(x.vec).toFixed(6); }));
      expect(new Set(ls).size, `${q} ${p}`).toBe(1);
    }
  });

  it("a part about friction names it in its caption and, where drawn, shows it in crimson against the motion", async () => {
    for (const id of Object.keys(SCENES3D)) for (const [p, P] of ((await load(id)).parts ?? []).entries()) if (P.stress) expect(P.caption, `${id} ${p}`).toContain(P.stress);
    for (const [q, p, key] of [["2016-q1", 3, "base.toy"], ["2016-q3", 3, "floor:b"], ["2021-q4", 5, "b"], ["2022-q4", 1, "a.b"], ["2023-q5", 2, "a.b"], ["2024-q2", 5, "a.b"], ["2024-q5", 1, "b"]] as const) {
      const sc = await load(`bagrut-${q}`), m = sc.base.formula(), [a, b] = partWindow(sc, m, p);
      let n = 0;
      for (const t of samples(a, b, 80)) for (const f of arrows(sc.frame(m, t, p)).filter((x) => x.id === "f")) { n++; expect(f.tone, q).toBe("force"); const vx = m.state(t)[key].vx; if (Math.abs(vx) > 1e-6) expect(f.vec[0] * vx, q).toBeLessThan(0); }
      expect(n, q).toBeGreaterThan(0);
    }
  });

  it("2016 q1: no names over the cat and the toy; ד shows the friction alone (the force diagram is in the solution)", async () => {
    const sc = await load("bagrut-2016-q1"), m = sc.base.formula();
    for (let p = 0; p < 5; p++) for (const it of sc.frame(m, 1, p)) if (it.id === "cat" || it.id === "toy") expect("label" in it ? it.label : undefined).toBeUndefined();
    expect(arrows(sc.frame(m, 1, 3)).map((x) => x.id).sort()).toEqual(["f", "vToy"]);
  });

  it("2016 q2: no arrows list; ב says what was measured and what was calculated; the graph's marker visits the three machines in turn", async () => {
    const sc = await load("bagrut-2016-q2"), m = sc.base.formula();
    for (const P of sc.parts!) expect(shownLegend(P.panel?.legend)).toEqual([]);
    for (const w of ["h", "t", "a", "בסרגל", "בשעון עצר", "חישבו"]) expect(sc.parts![1].caption).toContain(w);
    const g = sc.parts![4].panel!.graph!, [a, b] = partWindow(sc, m, 4);
    expect([...new Set(samples(a, b, 60).map((t) => g.x.at!(t)))]).toEqual([0.02, 0.04, 0.06]);
  });

  it("a graph's live marker always has a place, also a moment before the start and after the end", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula();
      sc.base.parts.forEach((_, p) => {
        const g = sc.parts?.[p]?.panel?.graph, [a, b] = partWindow(sc, m, p);
        if (g?.x.at) for (const t of [a - 0.01, a, b, b + 0.01]) expect(Number.isFinite(g.x.at(t)), `${id} ${p} t = ${t}`).toBe(true);
      });
    }
  });

  it("2016 q3 ג: the tangential acceleration starts at the block's front face, in front of the track", async () => {
    const sc = await load("bagrut-2016-q3"), m = sc.base.formula(), f = sc.frame(m, m.events["arc:B"], 2);
    const a = arrows(f).find((x) => x.id === "aT")!, block = f.find((i) => i.id === "block") as Extract<Item, { kind: "box" }>;
    expect(Math.hypot(a.from[0] - block.at[0], a.from[1] - block.at[1])).toBeCloseTo(block.size[0] / 2, 9);
    expect(a.from[2]).toBeGreaterThan(block.at[2] + block.size[2] / 2);
  });
});
