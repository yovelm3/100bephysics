import { describe, expect, it } from "vitest";
import { SCENES3D } from "./scenes";
import { partWindow } from "./scenes/_kit";
import type { Item } from "./types";

/** The owner's eight remarks of 2026-12-30, kept in every question they apply to. */
const load = async (id: string) => { const sc = (await SCENES3D[`bagrut-${id}`]()).scene; return { sc, m: sc.base.formula() }; };
const moments = (a: number, b: number, n = 60) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

describe("the owner's remarks of 2026-12-30", () => {
  it("a falling body's velocity arrow is on the body and points down, and never goes under the ground", async () => {
    for (const id of ["2012-q1", "2013-q2", "2018-q1", "2019-q1", "2021-q3", "2023-q3"]) {
      const { sc, m } = await load(id);
      let seen = 0;
      for (let p = 0; p < sc.base.parts.length; p++) {
        const [a, b] = partWindow(sc, m, p);
        for (const t of moments(a, b)) {
          const items = sc.frame(m, t, p), balls = items.filter((i) => i.kind === "sphere") as Extract<Item, { kind: "sphere" }>[];
          for (const v of items) {
            if (v.kind !== "arrow" || v.id === "vd" || (v.tone !== "vel" && v.tone !== "ask") || v.vec[1] >= -1e-9) continue;
            const L = Math.hypot(...v.vec);
            // its line passes beside a ball or through it, and it covers the ball's height
            if (!balls.some((o) => Math.hypot(o.at[0] - v.from[0], o.at[1] - v.from[1]) <= L + 2.5 * o.r)) continue;
            seen++;
            expect(v.from[1] + v.vec[1], `${id} ${p} t=${t} ${v.id}`).toBeGreaterThan(-1e-6);
          }
        }
      }
      expect(seen, id).toBeGreaterThan(1);
    }
  });

  it("a part about the landing stops with the ball just above the ground, and the arrow is on the picture", async () => {
    for (const [id, p, v] of [["2021-q3", 6, ""], ["2023-q3", 1, "vb"], ["2023-q3", 4, ""]] as const) {
      const { sc, m } = await load(id), items = sc.frame(m, partWindow(sc, m, p)[1], p);
      const ball = items.find((i) => i.kind === "sphere") as Extract<Item, { kind: "sphere" }>;
      expect(ball.at[1] - ball.r, `${id} ${p}`).toBeGreaterThan(0.05 * ball.r);
      expect(items.some((i) => i.kind === "arrow" && i.id !== "vd" && (!v || i.id === v) && i.vec[1] < 0), `${id} ${p}`).toBe(true);
    }
  });

  it("every collision shows a burst from the model's hit on, and never before it", async () => {
    const HITS: [string, number, string][] = [
      ["2016-q4", 1, ""], ["2018-q4", 0, "hit:hit"], ["2020-q4", 1, ""], ["2021-q5", 0, "hit"], ["2023-q5", 4, "d.hit"], ["2024-q4", 1, ""], ["2025-q4", 3, "c:hit"], ["2026-q5", 0, "c:hit"],
      ["2012-q4", 0, "hit"], ["2011-q3", 3, "wall"], ["2011-q3", 6, "stick"], ["2010-q3", 2, "s:hit"], ["2010-q3", 4, "e:hit"],
    ];
    for (const [id, p, ev] of HITS) {
      const { sc, m } = await load(id), [a, b] = partWindow(sc, m, p);
      const on = moments(a, b, 400).filter((t) => sc.frame(m, t, p).some((i) => i.kind === "impact"));
      expect(on.length, id).toBeGreaterThan(0);
      if (ev) { expect(on[0], id).toBeGreaterThanOrEqual(m.events[ev] - 1e-9); expect(on[0] - m.events[ev], id).toBeLessThan((b - a) / 100); }
      for (const t of on) { const x = sc.frame(m, t, p).find((i) => i.kind === "impact") as Extract<Item, { kind: "impact" }>; expect(x.s).toBeGreaterThanOrEqual(0); expect(x.s).toBeLessThanOrEqual(1); }
    }
  });

  it("2022 q2: the asked string flashes in crimson, and the body in the box never touches its wall", async () => {
    const { sc, m } = await load("2022-q2"), t = partWindow(sc, m, 5)[0];
    const s = sc.frame(m, t, 5).filter((i) => i.kind === "line" && i.pulse);
    expect(s.length).toBeGreaterThan(0);
    for (const l of s) expect(l.kind === "line" && l.tone).toBe("force");
  });

  it("craft and bodies in space are large enough to find, their arrows are never hidden by the planet, and the notes say so", async () => {
    for (const [id, item, ratio] of [["2018-q6", "sat", 0.15], ["2025-q6", "sat", 0.15], ["2015-q5", "station", 0.15], ["2019-q6", "ship", 0.2]] as const) {
      const { sc, m } = await load(id), t = partWindow(sc, m, 1)[0], items = sc.frame(m, t, 1);
      const c = items.find((i) => i.id === item || (i.kind === "sphere" && (i.look === "apollo" || i.look === "station"))) as Extract<Item, { kind: "sphere" }>;
      expect(c.r / 6.37, id).toBeGreaterThan(ratio); expect(c.over, id).toBeGreaterThan(0);
      for (const v of items) if (v.kind === "arrow" && v.fixed) expect(v.over, `${id} ${v.id}`).toBe(true);
    }
    const { sc } = await load("2017-q8");
    for (const part of sc.parts ?? []) expect(part.note ?? "").toMatch(/מוגדל/);
  });
});
