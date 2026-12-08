import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { verifySpec, type Model } from "../animations/engine";
import { helixPoints, layoutLabels, len, startPlayback, stepPlayback, sub, windowHolds } from "./math";
import { SCENES3D } from "./scenes";
import type { Item, Scene3D, V3 } from "./types";

type Arrow = Extract<Item, { kind: "arrow" }>;
const files = Object.fromEntries(
  readdirSync(join("content", "bagrut")).flatMap((topic) => readdirSync(join("content", "bagrut", topic)).map((f) => join("content", "bagrut", topic, f)))
    .filter((f) => f.endsWith(".json")).map((f) => { const j = JSON.parse(readFileSync(f, "utf8")); return [j.id as string, j]; }),
);
/** The question's own text (stem and part questions): the only numbers a label may show. */
const questionText = (id: string) => { const j = files[id]; return [j.stem, ...j.parts.map((p: { question: string; intro?: string; options?: unknown }) => (p.intro ?? "") + " " + p.question + JSON.stringify(p.options ?? ""))].join(" "); };
const numbersIn = (s: string) => (s.replace(/[_^]\{[^}]*\}|[_^][0-9a-z*]/gi, "").match(/\d+(?:\.\d+)?/g) ?? []);
const window = (sc: Scene3D, m: Model, p: number) => [sc.base.parts[p].from?.(m) ?? 0, sc.base.parts[p].to(m)] as const;
const samples = (a: number, b: number, n = 41) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const arrows = (items: Item[]) => items.filter((i): i is Arrow => i.kind === "arrow");
const byId = (items: Item[], id: string) => items.find((i) => i.id === id);
const close = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(tol);
const load = async (id: string) => (await SCENES3D[id]()).scene;

describe("3D scenes: built on the verified 2D model, same parts, exact arrows, no answers", () => {
  for (const id of Object.keys(SCENES3D)) {
    it(id, async () => {
      const sc = await load(id);
      expect(sc.id).toBe(id);
      expect(sc.base.id).toBe(id);
      const v = verifySpec(sc.base);
      expect(v.problems).toEqual([]);
      const m = v.A;
      const allowed = new Set([...numbersIn(questionText(id)), ...(sc.allowNumbers ?? [])]);
      const setting = sc.setting(m);
      for (let p = 0; p < sc.base.parts.length; p++) {
        const [a, b] = window(sc, m, p);
        let askedSomething = false;
        for (const t of samples(a, b)) {
          const items = [...setting, ...sc.frame(m, t, p)];
          const ids = items.map((i) => i.id);
          expect(new Set(ids).size, `unique ids at part ${p}, t ${t}`).toBe(ids.length);
          for (const it of items) {
            expect(JSON.stringify(it), "finite numbers").not.toMatch(/null|NaN|Infinity/);
            const label = "label" in it && it.label && typeof it.label === "object" ? ("tex" in it.label ? it.label.tex : it.label.heb) : it.kind === "dim" ? it.text : "";
            if (label.includes("?")) askedSomething = true;
            // the animation never shows a computed value: every number in a label is the question's own data
            for (const n of numbersIn(label)) expect(allowed.has(n), `"${label}" shows ${n} (part ${p})`).toBe(true);
          }
          for (const ar of arrows(items)) {
            if (ar.per) {
              // in proportion: length = scale × physical size, exactly
              expect(ar.mag).toBeGreaterThan(0);
              close(len(ar.vec), (sc.scale[ar.per] ?? NaN) * ar.mag!, 1e-9);
            } else {
              // an asked quantity (or a marker): fixed length, never a size in proportion
              expect(ar.mag).toBeUndefined();
            }
            if (ar.tone === "ask") expect(ar.per, `asked arrow ${ar.id} must not be in proportion`).toBeUndefined();
          }
        }
        expect(askedSomething, `part ${p} marks what it asks`).toBe(true);
      }
    });
  }
});

describe("3D scenes: the physics of each pilot, checked against the question's data", () => {
  it("2009 q1: positions are the model's; the balls meet at 120 m; V in proportion to the speed; A at rest at its top", async () => {
    const sc = await load("bagrut-2009-q1"), m = sc.base.formula();
    const f = sc.frame(m, m.events.pass, 0);
    close((byId(f, "A") as { at: V3 }).at[1], 120 * sc.k);
    close((byId(f, "B") as { at: V3 }).at[1], 120 * sc.k);
    for (const t of samples(0.1, 4.6, 12)) {
      const s = m.state(t), it = sc.frame(m, t, 0);
      close((byId(it, "A") as { at: V3 }).at[1], s.a.y * sc.k);
      const va = byId(it, "VA") as Arrow | undefined;
      if (va) { close(va.mag!, Math.abs(40 - 10 * t), 1e-6); close(va.vec[0], 0); }
    }
    expect(byId(sc.frame(m, m.events.topA, 1), "VA")).toBeUndefined();
    close(m.events.topA, 4); close(m.events.pass, 3); close(m.events.sameSpeed, 4.75);
  });

  it("1999 q2: weights, push and tensions in newtons; the string keeps its length; the pulley rolls with it", async () => {
    const sc = await load("bagrut-1999-q2"), m = sc.base.formula();
    const L = (t: number) => { const f = sc.frame(m, t, 4); const sa = byId(f, "strA") as { pts: V3[] }, sb = byId(f, "strB") as { pts: V3[] }; return len(sub(sa.pts[0], sa.pts[1])) + len(sub(sb.pts[0], sb.pts[1])); };
    for (const t of samples(0, m.events.lowest, 15)) close(L(t), L(0), 1e-9);
    const p = byId(sc.frame(m, 3, 3), "pulley") as { angle: number };
    close(p.angle, (m.state(3).A.y - 3.5) / 0.5);
    const after = sc.frame(m, 4.5, 3), during = sc.frame(m, 3, 3);
    close((byId(after, "TA") as Arrow).mag!, 24); // 2·m₁·m₂·g/(m₁+m₂), not asked
    close((byId(during, "TA") as Arrow).mag!, 33); // known from ב2 by then
    close((byId(during, "F") as Arrow).mag!, 15);
    close((byId(during, "WA") as Arrow).mag!, 30); close((byId(during, "WB") as Arrow).mag!, 20);
    close((byId(sc.frame(m, 3, 2), "aA") as Arrow).mag!, 1);
    // what is asked is never in proportion
    expect((byId(sc.frame(m, 1, 0), "TA") as Arrow).mag).toBeUndefined();
    expect((byId(sc.frame(m, 3, 2), "TA") as Arrow).mag).toBeUndefined();
    expect((byId(sc.frame(m, 4.5, 3), "aA") as Arrow).mag).toBeUndefined();
    // the asked distance: B's lowest point, 0.5 m above the floor
    close(m.state(m.events.lowest).B.y, 0.5);
  });

  it("2007 q4: the body rides on the track; a_c = v²/r inside the loop; weight 2 N; N always asked (fixed)", async () => {
    const sc = await load("bagrut-2007-q4"), m = sc.base.formula();
    for (const t of samples(m.events["A:C"] + 1e-3, m.events["A:F"], 25)) {
      const f = sc.frame(m, t, 0), c = (byId(f, "body") as { at: V3 }).at;
      // one body-radius inside the loop's circle
      close(Math.hypot(c[0], c[1] - 0.4 * sc.k), (0.4 - 0.06) * sc.k, 2e-3);
      const s = m.state(t)["A:b"], ac = byId(f, "ac") as Arrow;
      close(ac.mag!, (s.vx ** 2 + s.vy ** 2) / 0.4, 1e-6);
    }
    const atE = sc.frame(m, m.events["A:E"], 0);
    close((byId(atE, "W") as Arrow).mag!, 2);
    close((byId(atE, "ac") as Arrow).mag!, 20, 1e-3); // v² = 8 at E
    expect((byId(atE, "N") as Arrow).mag).toBeUndefined();
  });

  it("2005 q5: part ה is exactly half a period (2.43 s) and ends at the highest point; the spring follows the man", async () => {
    const sc = await load("bagrut-2005-q5"), m = sc.base.formula();
    const [a, b] = window(sc, m, 4);
    close(b - a, Math.PI * Math.sqrt(60 / 100), 1e-9);
    close(b - a, 2.4334672055841673, 1e-9);
    close(m.state(a).b.y, 2, 1e-9);
    close(m.state(b).b.y, 50, 1e-6); // the center 26 m, amplitude 24 m
    expect(byId(sc.frame(m, b, 4), "V")).toBeUndefined(); // at rest for a moment
    for (const t of samples(0, b, 30)) {
      const f = sc.frame(m, t, 2), sp = byId(f, "spring") as Extract<Item, { kind: "spring" }>;
      close(sp.from[1], 77 * sc.k); close(sp.to[1], m.state(t).b.y * sc.k);
      expect(sp.coils).toBe(18);
      if (t >= m.events.taut) { expect(sp.slack ?? 0).toBe(0); close((byId(f, "Fe") as Arrow | undefined)?.mag ?? 0, Math.abs(100 * (32 - m.state(t).b.y)) > 1 ? Math.abs(100 * (32 - m.state(t).b.y)) : 0, 1e-6); }
    }
    // the center of the oscillation is the answer of ד: it is marked only in ה
    for (let p = 0; p < 4; p++) expect(byId(sc.frame(m, m.events.low, p), "eqLine")).toBeUndefined();
    close((byId(sc.frame(m, b, 4), "eqLine") as { pts: V3[] }).pts[0][1], 26 * sc.k);
  });

  it("2015 q5: Earth and orbit to scale; the station stays on the orbit; one lap is 2π√(r³/GM)", async () => {
    const sc = await load("bagrut-2015-q5"), m = sc.base.formula();
    const T = 2 * Math.PI * Math.sqrt(6.77e6 ** 3 / (6.67e-11 * 5.98e24));
    close(m.events.lap1, T, 1e-6);
    for (const t of samples(0, T, 20)) close(len((byId(sc.frame(m, t, 0), "station") as { at: V3 }).at), 6.77, 1e-9);
    expect((byId(sc.setting(m), "earth") as { r: number }).r).toBeCloseTo(6.37, 12);
    expect((byId(sc.frame(m, 100, 0), "a") as Arrow).tone).toBe("ask");
  });
});

describe("3D helpers", () => {
  it("a spring keeps its radius and coil count; only the pitch changes; it starts and ends at its two points", () => {
    for (const L of [27, 45, 75]) {
      const pts = helixPoints([0, 0, 0], [0, -L, 0], { coils: 18, radius: 1.3 });
      expect(pts[0]).toEqual([0, 0, 0]); expect(pts[pts.length - 1]).toEqual([0, -L, 0]);
      for (const p of pts.slice(1, -1)) close(Math.hypot(p[0], p[2]), 1.3, 1e-9);
      expect(pts.length).toBe(18 * 24 + 3);
    }
  });

  it("labels never overlap each other or a body after layout", () => {
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let trial = 0; trial < 60; trial++) {
      const boxes = Array.from({ length: 6 }, (_, i) => ({ id: `l${i}`, ax: 200 + rnd() * 200, ay: 150 + rnd() * 150, w: 30 + rnd() * 50, h: 20, dir: [rnd() - 0.5, rnd() - 0.5] as [number, number] }));
      const obstacles = [{ x: 300, y: 220, r: 14 }];
      const pos = layoutLabels(boxes, obstacles, { w: 800, h: 600 });
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const A = boxes[i], B = boxes[j], pa = pos[A.id], pb = pos[B.id];
          const overlap = Math.abs(pa[0] - pb[0]) < (A.w + B.w) / 2 && Math.abs(pa[1] - pb[1]) < (A.h + B.h) / 2;
          expect(overlap, `trial ${trial}: ${A.id} / ${B.id}`).toBe(false);
        }
        const A = boxes[i], p = pos[A.id], o = obstacles[0];
        const nx = Math.max(p[0] - A.w / 2, Math.min(o.x, p[0] + A.w / 2)), ny = Math.max(p[1] - A.h / 2, Math.min(o.y, p[1] + A.h / 2));
        expect(Math.hypot(nx - o.x, ny - o.y)).toBeGreaterThanOrEqual(o.r - 1e-6);
      }
    }
  });

  it("a label starts just outside the tip of its arrow, in the arrow's direction", () => {
    const pos = layoutLabels([{ id: "a", ax: 100, ay: 100, w: 40, h: 20, dir: [1, 0], gap: 6 }]);
    expect(pos.a).toEqual([126, 100]);
  });

  it("playback stops exactly at every key moment and at the end of the part (like the 2D player)", async () => {
    const sc = await load("bagrut-2005-q5"), m = sc.base.formula();
    const [a, b] = window(sc, m, 4);
    const holds = windowHolds([...(sc.base.parts[4].holds?.(m) ?? []), ...(sc.parts?.[4].holds?.(m) ?? [])], a, b);
    expect(holds.length).toBe(2);
    const w = { start: a, end: b, pace: sc.base.parts[4].pace, holds };
    let p = { ...startPlayback(w), playing: true };
    const stops: number[] = [];
    for (let i = 0; i < 20000 && p.playing; i++) { const q = stepPlayback(p, 1 / 60, w); if (q.holding !== null && p.holding === null) stops.push(q.t); p = q; }
    expect(p.t).toBe(b);
    expect(stops).toEqual(holds.map((h) => h.at));
  });
});
