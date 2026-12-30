import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCENES3D } from "./scenes";
import { fitPoints, partWindow } from "./scenes/_kit";
import { pickAxisColor, roomLift } from "./math";
import type { Item, V3 } from "./types";

const load = async (id: string) => (await SCENES3D[id]()).scene;
const yearOf = (id: string) => Number(id.match(/^bagrut-(\d{4})/)?.[1] ?? 0);

/** The realistic look (2026-12-28): a pilot on Bagrut 2016, then approved by the owner for 2016 to 2026, and on 2026-12-29 for 2006 to 2015. */
describe("the realistic look", () => {
  it("every scene of 2006 to 2026 has it, and no older one (approved for these years only)", async () => {
    for (const id of Object.keys(SCENES3D)) expect(!!(await load(id)).fx, id).toBe(yearOf(id) >= 2006);
  });

  it("a room only where the world is one, and always on a floor", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id);
      if (yearOf(id) < 2006 || yearOf(id) === 2016) continue;
      const indoors = sc.world === "lab" || sc.world === "workshop";
      expect(!!sc.fx!.room, id).toBe(indoors);
      if (indoors) expect(sc.setting(sc.base.formula()).some((i) => i.kind === "ground"), id).toBe(true);
    }
  });

  it("a track looks rough exactly where the question has friction, and polished where it has none", async () => {
    // question → the parts whose track is rough ("all", or their indices); every other track of 2006 to 2026 (2016 has its own tests) is polished
    const ROUGH: Record<string, "all" | number[]> = { "bagrut-2010-q4": "all", "bagrut-2011-q4": "all", "bagrut-2012-q2": "all", "bagrut-2015-q2": "all", "bagrut-2020-q2": "all", "bagrut-2017-q2": "all", "bagrut-2017-q3": [3], "bagrut-2023-q1": [4], "bagrut-2024-q2": "all", "bagrut-2025-q2": "all", "bagrut-2026-q4": [1, 2, 3, 4] };
    for (const id of Object.keys(SCENES3D)) {
      if (yearOf(id) < 2006 || yearOf(id) === 2016) continue;
      const sc = await load(id), m = sc.base.formula();
      sc.base.parts.forEach((_, p) => {
        const all = [...sc.setting(m), ...sc.frame(m, partWindow(sc, m, p)[0], p)].filter((i): i is Extract<Item, { kind: "track" }> => i.kind === "track");
        const want = ROUGH[id] === "all" || (ROUGH[id] as number[] | undefined)?.includes(p) === true;
        expect(all.some((t) => !t.smooth), `${id} part ${p}`).toBe(want);
      });
    }
  });

  it("nobody stands under the ground: the fixed picture keeps no empty height below it", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula(), g = sc.setting(m).find((i) => i.kind === "ground");
      if (!sc.fx || !g || g.kind !== "ground") continue;
      expect(Math.min(...fitPoints(sc, m, 0).map((q) => q[1])), id).toBeGreaterThanOrEqual(g.y);
    }
  });

  it("no environment map (its shaders fail on Windows with the logarithmic depth buffer), no post-processing passes", () => {
    const code = ["realism", "primitives", "Viewport3D"].map((f) => readFileSync(`src/components/animation3d/${f}.ts${f === "Viewport3D" ? "x" : ""}`, "utf8")).join("\n");
    expect(code).not.toMatch(/new THREE\.PMREMGenerator|new RoomEnvironment|\.environment\s*=|envMap\s*[:=]|EffectComposer/);
  });

  it("2016 q3: dust only on the rough stretch, behind the block, from the model's own past, none after it stops", async () => {
    const sc = await load("bagrut-2016-q3"), m = sc.base.formula();
    type Dust = Extract<Item, { kind: "dust" }>;
    sc.base.parts.forEach((_, p) => {
      const [a, b] = partWindow(sc, m, p), rough = p === 3 || p === 5;
      for (let i = 0; i <= 20; i++) {
        const t = a + ((b - a) * i) / 20, f = sc.frame(m, t, p), d = f.find((x): x is Dust => x.kind === "dust");
        if (!rough) { expect(d).toBeUndefined(); continue; }
        const x = m.state(t)["floor:b"].x;
        expect(d!.puffs.length).toBeLessThanOrEqual(10);
        for (const q of d!.puffs) { expect(q.at[0]).toBeLessThan(x); expect(q.a).toBeLessThanOrEqual(0.5); expect(q.r).toBeLessThan(0.07); }
      }
    });
    const late = sc.frame(m, m.events["floor:stop"] ?? partWindow(sc, m, 3)[1], 3).find((x): x is Dust => x.kind === "dust")!;
    expect(Math.max(0, ...late.puffs.map((q) => q.a))).toBeLessThan(0.15);
  });

  it("2016 q1: the cat stands square at A and at B (whole cycles of its legs)", async () => {
    const sc = await load("bagrut-2016-q1"), m = sc.base.formula();
    const cat = sc.frame(m, m.events["base.catStop"], 1).find((i) => i.id === "cat") as Extract<Item, { kind: "vehicle" }>;
    expect(Math.abs(Math.sin((2 * Math.PI * cat.at[0]) / cat.stride!))).toBeLessThan(1e-6);
  });

  it("a low, wide case stands in the lower part of a room's picture, and a tall one stays where it is", () => {
    const f = { target: [0, 1, 0] as V3, dist: 60 }, half = 60 * Math.tan((7 * Math.PI) / 180);
    const lift = roomLift([[-7, 0, 0], [7, 2, 0]], f, 14);
    expect(lift).toBeGreaterThan(0);
    // still inside the picture, with room under it for the names of the places
    expect((f.target[1] + lift - 0) / half).toBeLessThan(0.7);
    expect(roomLift([[0, -7, 0], [0, 9, 0]], f, 14)).toBe(0);
  });

  it("the positive direction keeps one color over a room's wall and over its window", () => {
    expect(new Set([[222, 238, 228], [160, 186, 156], [245, 240, 220]].map((c) => pickAxisColor(c as [number, number, number], 1.6))).size).toBe(1);
  });

  it("2016 q5: the shuttle and the rover never touch", async () => {
    const sc = await load("bagrut-2016-q5"), m = sc.base.formula();
    sc.base.parts.forEach((_, p) => {
      const [a, b] = partWindow(sc, m, p);
      for (let i = 0; i <= 100; i++) {
        const f = sc.frame(m, a + ((b - a) * i) / 100, p), s = f.find((x) => x.id === "shuttle") as Extract<Item, { kind: "sphere" }>, r = f.find((x) => x.id === "rover") as Extract<Item, { kind: "box" }>;
        expect(Math.hypot(s.at[0] - r.at[0], s.at[2] - r.at[2])).toBeGreaterThan(s.r * 0.88 + r.size[0] / 2);
      }
    });
  });
});
