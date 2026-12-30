import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { SCENES3D } from "@/lib/animations3d/scenes";
import { partWindow } from "@/lib/animations3d/scenes/_kit";
import type { Item, Scene3D, V3 } from "@/lib/animations3d/types";
import { SceneGraph, type Palette } from "./primitives";

/**
 * Whatever turns in the picture turns the way the model does (owner, 2026-12-30: in 2019 q3 the drum turned against the
 * person in it). The turning is measured on the drawn objects themselves, not on the scene's numbers.
 */
const palette = new Proxy({}, { get: () => new THREE.Color("#888888") }) as Palette;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Counterclockwise seen from above. */
const azimuth = (v: V3) => Math.atan2(-v[2], v[0]);
const drawn = (items: Item[]) => { const g = new SceneGraph(palette, 1); g.sync(items); g.root.updateMatrixWorld(true); return g; };
/** Where the object's own x axis (or that of a part of it) points in the picture. */
const axisOf = (items: Item[], name?: string): V3 => {
  const g = drawn(items), o = name ? g.root.getObjectByName(name)! : g.root.children[0];
  const d = new THREE.Vector3(1, 0, 0).transformDirection(o.matrixWorld).toArray() as V3;
  g.dispose();
  return d;
};
const moments = (id: string, run: (a: Item[], b: Item[], where: string) => void) => {
  const s = SCENES[id], m = s.base.formula();
  s.base.parts.forEach((_, p) => {
    const [t0, t1] = partWindow(s, m, p);
    for (const u of [0.1, 0.35, 0.6, 0.85]) { const t = t0 + (t1 - t0) * u, dt = (t1 - t0) * 0.004; run(s.frame(m, t, p), s.frame(m, t + dt, p), `${id} part ${p} at ${u}`); }
  });
};
const SCENES: Record<string, Scene3D> = Object.fromEntries(await Promise.all(Object.entries(SCENES3D).map(async ([id, load]) => [id, (await load()).scene])));
const ids = Object.keys(SCENES);

describe("what turns, turns the right way", () => {
  it("a drum turns with the person who stands against its wall", () => {
    let seen = 0;
    for (const id of ids) moments(id, (a, b, where) => {
      const d0 = a.find((i) => i.kind === "drum"), d1 = b.find((i) => i.kind === "drum"), p0 = a.find((i) => i.kind === "actor"), p1 = b.find((i) => i.kind === "actor");
      if (d0?.kind !== "drum" || d1?.kind !== "drum" || p0?.kind !== "actor" || p1?.kind !== "actor") return;
      const person = wrap(azimuth(p1.at) - azimuth(p0.at));
      expect(Math.abs(person), where).toBeGreaterThan(1e-4);
      for (const part of ["turn", "floor"]) expect(wrap(azimuth(axisOf([d1], part)) - azimuth(axisOf([d0], part))), `${where} ${part}`).toBeCloseTo(person, 6);
      seen++;
    });
    expect(seen).toBeGreaterThan(0);
  });

  it("the Earth turns with the tower that stands on it (2021 q6)", () => {
    const s = SCENES["bagrut-2021-q6"], m = s.base.formula();
    for (const p of [2, 3, 4]) {
      const [t0, t1] = partWindow(s, m, p), pick = (t: number, id: string) => s.frame(m, t, p).filter((i) => i.id === id);
      const tower = (t: number) => azimuth(axisOf(pick(t, "tower"))), earth = (t: number) => { const e = pick(t, "earth")[0]; return e.kind === "planet" ? e.spin : NaN; };
      const t = t0 + (t1 - t0) * 0.6, turned = wrap(tower(t) - tower(t0));
      expect(Math.abs(turned)).toBeGreaterThan(0.01);
      expect(wrap(earth(t) - earth(t0))).toBeCloseTo(turned, 6);
    }
  });

  it("a body passing a corner of its track turns bit by bit, and never snaps", () => {
    for (const id of ids) {
      const s = SCENES[id], m = s.base.formula();
      if (Number(id.slice(7, 11)) < 2016) continue;
      s.base.parts.forEach((_, p) => {
        const [t0, t1] = partWindow(s, m, p), N = 800, last = new Map<string, number>();
        for (let n = 0; n <= N; n++) for (const i of s.frame(m, t0 + ((t1 - t0) * n) / N, p)) {
          const a = i.kind === "box" ? i.rotZ ?? 0 : i.kind === "vehicle" ? i.tilt ?? 0 : null;
          if (a === null) continue;
          const was = last.get(i.id);
          if (was !== undefined) expect(Math.abs(wrap(a - was)), `${id} part ${p} ${i.id} at ${n / N}`).toBeLessThan(0.3);
          last.set(i.id, a);
        }
      });
    }
  }, 60000);

  it("a box or a vehicle that turns about the vertical turns with the motion around the center", () => {
    const seen = new Set<string>();
    for (const id of ids) moments(id, (a, b, where) => {
      for (const i of a) {
        const turn = i.kind === "box" ? i.rotY : i.kind === "vehicle" ? i.yaw : undefined, j = b.find((q) => q.id === i.id);
        if (turn === undefined || (i.kind !== "box" && i.kind !== "vehicle") || !j || !("at" in j)) continue;
        // it goes around itself, or it stands on the axis and turns with the first body that goes around it
        const off = (q: Item) => "at" in q && !!q.at && q.kind !== "label" && Math.hypot(q.at[0], q.at[2]) > 0.05;
        const lead = off(i) ? i : a.find((q) => off(q) && q.kind === "box" && q.rotY !== undefined), next = lead && b.find((q) => q.id === lead.id);
        if (!lead || !next || !("at" in lead) || !("at" in next)) continue;
        const around = wrap(azimuth(next.at!) - azimuth(lead.at!));
        expect(wrap(azimuth(axisOf([strip(j)])) - azimuth(axisOf([strip(i)]))), `${where} ${i.id}`).toBeCloseTo(around, 5);
        seen.add(id);
      }
    });
    expect([...seen].sort()).toEqual(expect.arrayContaining(["bagrut-2016-q5", "bagrut-2020-q3", "bagrut-2021-q6", "bagrut-2022-q3", "bagrut-2024-q3"]));
  });

  it("a pulley's rim moves with the string on it", () => {
    const seen = new Set<string>(), all = ids.filter((id) => { const s = SCENES[id]; return s.frame(s.base.formula(), 0.1, 0).some((i) => i.kind === "pulley"); });
    for (const id of all) moments(id, (a, b, where) => {
      for (const w of a) {
        const w1 = b.find((q) => q.id === w.id);
        if (w.kind !== "pulley" || w1?.kind !== "pulley") continue;
        const x = axisOf([w], "wheel"), y = axisOf([w1], "wheel"), rim = wrap(Math.atan2(y[1], y[0]) - Math.atan2(x[1], x[0])) * w.r;
        for (const l of a) {
          const l1 = b.find((q) => q.id === l.id);
          if (l.kind !== "line" || l1?.kind !== "line" || l.dashed) continue;
          for (const [P, Q] of [[l.pts, l1.pts], [[...l.pts].reverse(), [...l1.pts].reverse()]]) {
            // the free end, and the point next to it that lies on the wheel
            const e = P[0], c = P[1], r = Math.hypot(c[0] - w.at[0], c[1] - w.at[1]);
            if (Math.abs(r - w.r) > 0.15 * w.r || Math.hypot(e[0] - w.at[0], e[1] - w.at[1]) < 1.3 * w.r) continue;
            const L = (u: V3, v: V3) => Math.hypot(u[0] - v[0], u[1] - v[1]), grown = L(Q[0], Q[1]) - L(e, c);
            if (Math.abs(grown) < 1e-7) continue;
            // the string leaves the wheel at c toward e: the rim there moves along it by as much as it grew
            const along = (-(c[1] - w.at[1]) * (e[0] - c[0]) + (c[0] - w.at[0]) * (e[1] - c[1])) / (r * L(e, c));
            if (Math.abs(along) < 0.5) continue;
            expect(Math.sign(rim * along), `${where} ${w.id} ${l.id}: rim ${rim}, string ${grown}`).toBe(Math.sign(grown));
            expect(Math.abs(rim) / Math.abs(grown), `${where} ${w.id} ${l.id}`).toBeCloseTo(1, 1);
            seen.add(id);
          }
        }
      }
    });
    expect([...seen].sort()).toEqual(all.sort());
  });
});

/** No painted name and no painted texture: there is no canvas here. */
function strip(i: Item): Item { return (i.kind === "box" ? { ...i, label: undefined, look: undefined } : { ...i, label: undefined }) as Item; }
