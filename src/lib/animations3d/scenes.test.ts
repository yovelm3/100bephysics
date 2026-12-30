import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { verifySpec, type Model } from "../animations/engine";
import { roomLift, followFit, followPoints, helixPoints, layoutLabels, len, preferredCenter, slackFor, startPlayback, stepPlayback, sub, windowHolds } from "./math";
import katex from "katex";
import { SCENES3D } from "./scenes";
import { fitPoints, isVector, partCamera, partHolds, partPace, partScale, partWindow, roadIds } from "./scenes/_kit";
import { ROW_A as ROW_A_OF } from "./scenes/bagrut-2015-q1";
import type { Item, Row3, Scene3D, V3 } from "./types";
import { labelSpecs } from "../../components/animation3d/primitives";

type Arrow = Extract<Item, { kind: "arrow" }>;
const files = Object.fromEntries(
  readdirSync(join("content", "bagrut")).flatMap((topic) => readdirSync(join("content", "bagrut", topic)).map((f) => join("content", "bagrut", topic, f)))
    .filter((f) => f.endsWith(".json")).map((f) => { const j = JSON.parse(readFileSync(f, "utf8")); return [j.id as string, j]; }),
);
/** The question's own text (stem and part questions): the only numbers a label may show. */
const questionText = (id: string) => { const j = files[id]; return [j.stem, ...j.parts.map((p: { question: string; intro?: string; options?: unknown }) => (p.intro ?? "") + " " + p.question + JSON.stringify(p.options ?? ""))].join(" "); };
const numbersIn = (s: string) => (s.replace(/[_^]\{[^}]*\}|[_^][0-9a-z*]/gi, "").match(/\d+(?:\.\d+)?/g) ?? []);
const window = (sc: Scene3D, m: Model, p: number) => partWindow(sc, m, p);
const renders = (tex: string, where: string) => expect(() => katex.renderToString(tex, { throwOnError: true, strict: "ignore" }), where).not.toThrow();
const rowText = (r: Row3) => [r.heb ?? "", r.tex ?? "", r.then ?? "", ...(r.table?.rows.flatMap((x) => [x.head, ...x.cells.map(String)]) ?? [])].join(" ");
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
            const label = "label" in it && it.label && typeof it.label === "object" ? ("tex" in it.label ? it.label.tex : `${it.label.heb} ${it.label.texAfter ?? ""}`) : it.kind === "dim" ? it.text : "";
            if (label.includes("?")) askedSomething = true;
            if ("label" in it && it.label && typeof it.label === "object") {
              if ("tex" in it.label) renders(it.label.tex, `${it.id} part ${p}`);
              else if (it.label.texAfter) renders(it.label.texAfter, `${it.id} part ${p}`);
            }
            // the animation never shows a computed value: every number in a label is the question's own data
            for (const n of numbersIn(label)) expect(allowed.has(n), `"${label}" shows ${n} (part ${p})`).toBe(true);
          }
          for (const ar of arrows(items)) {
            if (ar.per) {
              // in proportion: length = scale × physical size, exactly
              expect(ar.mag).toBeGreaterThan(0);
              close(len(ar.vec), (partScale(sc, p)[ar.per] ?? NaN) * ar.mag!, 1e-9);
            } else {
              // an asked quantity (or a marker): fixed length, never a size in proportion
              expect(ar.mag).toBeUndefined();
            }
            if (ar.tone === "ask") {
              expect(ar.per, `asked arrow ${ar.id} must not be in proportion`).toBeUndefined();
              // drawn segmented, so it never looks like a known size
              expect(ar.fixed, `asked arrow ${ar.id} is segmented`).toBe(true);
            }
          }
          // forces and velocities use their own colors: gravity amber, contact teal, applied crimson, V cobalt, a violet
          for (const ar of arrows(items)) if (ar.per === "vel") expect(ar.tone).toBe("vel");
        }
        // the side panel: the question's data and what this part asks; every number is the question's own
        const P3 = sc.parts?.[p];
        expect(P3?.panel, `part ${p} has a side panel`).toBeTruthy();
        expect(P3!.panel!.asked.length, `part ${p} says what it asks`).toBeGreaterThan(0);
        for (const row of [...P3!.panel!.given, ...P3!.panel!.asked]) if (row.tex) renders(row.tex, `panel part ${p}`);
        for (const row of [...P3!.panel!.given, ...P3!.panel!.asked]) for (const n of numbersIn(rowText(row))) expect(allowed.has(n), `panel "${rowText(row)}" shows ${n} (part ${p})`).toBe(true);
        // a fresh caption above the play button, different in every part
        expect(P3?.caption, `part ${p} has its own caption`).toBeTruthy();
        expect(askedSomething || P3!.panel!.asked.length > 0, `part ${p} marks what it asks`).toBe(true);
      }
      const captions = (sc.parts ?? []).map((x) => x.caption);
      expect(new Set(captions).size).toBe(captions.length);
    });
  }
});

describe("3D scenes: the physics of each pilot, checked against the question's data", () => {
  it("2009 q1: positions are the model's; the balls meet at 120 m; V in proportion; ה shows the data only at the throw", async () => {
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
    expect(byId(sc.frame(m, 0, 4), "d40")).toBeTruthy();
    expect(byId(sc.frame(m, 0.1, 4), "d40")).toBeUndefined();
    expect(byId(sc.frame(m, 0.1, 4), "askVrel")).toBeTruthy();
    expect(byId(sc.frame(m, 0.1, 4), "bRises")).toBeTruthy();
    // ב asks whether such a moment exists: it plays without stopping
    expect(partHolds(sc, m, 1)).toEqual([]);
  });

  it("1999 q2: weights, push and tensions in newtons; the string keeps its length; the pulley rolls with it", async () => {
    const sc = await load("bagrut-1999-q2"), m = sc.base.formula();
    const L = (t: number) => { const f = sc.frame(m, t, 4); const sa = byId(f, "strA") as { pts: V3[] }, sb = byId(f, "strB") as { pts: V3[] }; return len(sub(sa.pts[0], sa.pts[1])) + len(sub(sb.pts[0], sb.pts[1])); };
    for (const t of samples(0, m.events.lowest, 15)) close(L(t), L(0), 1e-9);
    const p = byId(sc.frame(m, 3, 3), "pulley") as { angle: number };
    close(p.angle, (m.state(3).A.y - 3.5) / 0.75);
    const after = sc.frame(m, 4.5, 3), during = sc.frame(m, 3, 3);
    close((byId(after, "TA") as Arrow).mag!, 24); // 2·m₁·m₂·g/(m₁+m₂), asked in no part: in proportion
    close((byId(during, "F") as Arrow).mag!, 15);
    close((byId(during, "WA") as Arrow).mag!, 30); close((byId(during, "WB") as Arrow).mag!, 20);
    expect((byId(during, "WA") as Arrow).tone).toBe("weight");
    expect((byId(during, "F") as Arrow).tone).toBe("force");
    expect((byId(after, "TA") as Arrow).tone).toBe("contact");
    // asked in some part: never in proportion, in any part (T at rest, T and a while pushing, a after letting go)
    expect((byId(sc.frame(m, 1, 0), "TA") as Arrow).mag).toBeUndefined();
    expect((byId(during, "TA") as Arrow).mag).toBeUndefined();
    expect((byId(sc.frame(m, 3, 2), "aA") as Arrow).mag).toBeUndefined();
    expect((byId(sc.frame(m, 4.5, 3), "aA") as Arrow).mag).toBeUndefined();
    // the asked distance: B's lowest point, 0.5 m above the floor
    close(m.state(m.events.lowest).B.y, 0.5);
    // א is a still picture (the bodies are at rest); ב1 and ב2 keep the person pushing through the whole 4 seconds
    expect(window(sc, m, 0)).toEqual([1, 1]);
    for (const part of [1, 2]) {
      const [a, b] = window(sc, m, part);
      close(b, 4);
      for (const t of samples(a, b, 25)) {
        const person = byId(sc.frame(m, t, part), "person") as Extract<Item, { kind: "actor" }>;
        expect(person, `person at t = ${t}`).toBeTruthy();
        if (t >= 2) { expect(person.pose).toBe("reach"); close(person.hands![0][1], (m.state(t).B.y + 0.62 + 0.015) * sc.k, 1e-9); }
      }
      expect(byId(sc.frame(m, 4, part), "F")).toBeTruthy();
    }
    // ג plays on after letting go: B slows down, stops and comes back up (the same verified motion)
    const [, endC] = window(sc, m, 3);
    expect(endC).toBeGreaterThan(m.events.lowest + 1);
    expect(m.state(endC).B.vy).toBeGreaterThan(0);
    expect(byId(sc.frame(m, endC, 3), "person")).toBeTruthy();
  });

  it("2007 q4: the body rides on the track; weight 2 N; N always asked (fixed); B on the track; ה's two outcomes", async () => {
    const sc = await load("bagrut-2007-q4"), m = sc.base.formula();
    for (const t of samples(m.events["A:C"] + 1e-3, m.events["A:F"], 25)) {
      const f = sc.frame(m, t, 1), c = (byId(f, "body") as { at: V3 }).at;
      // one body-radius inside the loop's circle
      close(Math.hypot(c[0], c[1] - 0.4 * sc.k), (0.4 - 0.06) * sc.k, 2e-3);
    }
    const atE = sc.frame(m, m.events["A:E"], 0);
    close((byId(atE, "W") as Arrow).mag!, 2);
    expect((byId(atE, "N") as Arrow).mag).toBeUndefined();
    // at E the weight and N both point down: side by side, not on top of each other
    expect(Math.abs((byId(atE, "W") as Arrow).from[0] - (byId(atE, "N") as Arrow).from[0])).toBeGreaterThan(0.2);
    expect(byId(sc.setting(m), "ptB")).toBeTruthy();
    // א stops only at E; ב and ג play without stopping
    expect(partHolds(sc, m, 0).map((h) => h.at)).toEqual([m.events["A:E"]]);
    expect(partHolds(sc, m, 1)).toEqual([]); expect(partHolds(sc, m, 2)).toEqual([]);
    // ג: the part of the weight along the track is hidden where it would lie on the whole weight (at D)
    expect(byId(sc.frame(m, m.events["A:D"], 2), "Wt")).toBeUndefined();
    expect(sc.parts![3].note).toMatch(/החוק השלישי של ניוטון/);
    const mod = await import("./scenes/bagrut-2007-q4");
    // the track's force becomes zero where v² = −g·r·cos φ, with v² from the energy (released 0.9 m above C)
    const phi = mod.PHI_OFF, y = 0.4 - 0.4 * Math.cos(phi);
    close(2 * 10 * (0.9 - y), -10 * 0.4 * Math.cos(phi), 1e-9);
    // option 1 stays on the loop with the speed of energy conservation; option 2 is a projectile after the split
    const dt = 1e-3;
    for (const tau of samples(0.02, mod.STAY_T - 0.02, 20)) {
      const a = mod.options(tau).stay, b = mod.options(tau + dt).stay;
      close(Math.hypot(a[0], a[1] - 0.4), 0.34, 1e-9);
      const v = (Math.hypot(b[0] - a[0], b[1] - a[1]) / dt) * (0.4 / 0.34);
      const yt = 0.4 + (a[1] - 0.4) * (0.4 / 0.34);
      close(v, Math.sqrt(2 * 10 * (0.9 - yt)), 2e-2);
    }
    for (const tau of samples(0, mod.OFF_T, 10)) expect(mod.options(tau).stay).toEqual(mod.options(tau).leave);
    for (const tau of samples(mod.OFF_T + 0.01, mod.OFF_T + mod.FLY_T - 0.01, 10)) {
      const p0 = mod.options(tau - dt).leave, p1 = mod.options(tau).leave, p2 = mod.options(tau + dt).leave;
      close((p2[1] - 2 * p1[1] + p0[1]) / (dt * dt), -10, 1e-3);
      close((p2[0] - 2 * p1[0] + p0[0]) / (dt * dt), 0, 1e-3);
    }
    // the body waits at D; both copies look the same (no hint which one happens)
    const tEnd = m.events["B:end"], late = sc.frame(m, tEnd + mod.OPTIONS_T - 0.1, 4);
    expect((byId(late, "body") as { at: V3 }).at).toEqual((byId(sc.frame(m, tEnd, 4), "body") as { at: V3 }).at);
    const o1 = byId(late, "opt1") as Extract<Item, { kind: "sphere" }>, o2 = byId(late, "opt2") as Extract<Item, { kind: "sphere" }>;
    expect([o1.opacity, o1.tone, o1.r, o1.look]).toEqual([o2.opacity, o2.tone, o2.r, o2.look]);
  });

  it("2005 q5: ה is exactly half a period and ends at the highest point; the spring follows the man; K's experiment", async () => {
    const sc = await load("bagrut-2005-q5"), m = sc.base.formula();
    const [a, b] = window(sc, m, 4);
    close(b - a, Math.PI * Math.sqrt(60 / 100), 1e-9);
    close(m.state(a).b.y, 2, 1e-9);
    close(m.state(b).b.y, 50, 1e-6); // the center 26 m, amplitude 24 m
    expect(byId(sc.frame(m, b, 4), "V")).toBeUndefined(); // at rest for a moment
    expect(partHolds(sc, m, 4)).toEqual([]);
    for (const t of samples(0, b, 30)) {
      const f = sc.frame(m, t, 1), sp = byId(f, "spring") as Extract<Item, { kind: "spring" }>;
      close(sp.from[1], 77 * sc.k); close(sp.to[1], m.state(t).b.y * sc.k);
      expect(sp.coils).toBe(18);
      // the man's harness ring is the model's point
      close((byId(f, "jumper") as { at: V3 }).at[1], m.state(t).b.y * sc.k);
      if (t >= m.events.taut) { expect(sp.slack ?? 0).toBe(0); close((byId(f, "Fe") as Arrow | undefined)?.mag ?? 0, Math.abs(100 * (32 - m.state(t).b.y)) > 1 ? Math.abs(100 * (32 - m.state(t).b.y)) : 0, 1e-6); }
    }
    // the platform is under his feet at the start, and its edge is behind him once he falls
    const mod = await import("./scenes/bagrut-2005-q5");
    expect(mod.DECK_TOP).toBeLessThan(77);
    expect(mod.DECK_EDGE).toBeLessThan(-0.3);
    // the center of the oscillation is the answer of ד: it is marked only in ה
    for (let p = 0; p < 4; p++) expect(byId(sc.frame(m, m.events.low, p), "eqLine")).toBeUndefined();
    close((byId(sc.frame(m, b, 4), "eqLine") as { pts: V3[] }).pts[0][1], 26 * sc.k);
    // א: equal weights stretch the test spring by equal steps, and its force is K·Δx (in proportion)
    const [, endA] = window(sc, m, 0);
    close(mod.demoStretch(endA), 3, 1e-9);
    for (const t of samples(0.6, endA, 12)) close((byId(sc.frame(m, t, 0), "dFe") as Arrow).mag!, 100 * mod.demoStretch(t), 1e-9);
    expect(partPace(sc, 0)).toBeGreaterThan(1);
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

/** Is every point inside the picture of a camera at `target + dir·dist` looking at `target` (fov 38°, this aspect)? */
function inPicture(pts: V3[], f: { target: V3; dist: number }, dir: V3, aspect: number, where: string) {
  const l = len(dir), u = [dir[0] / l, dir[1] / l, dir[2] / l] as V3;
  const cam: V3 = [f.target[0] + u[0] * f.dist, f.target[1] + u[1] * f.dist, f.target[2] + u[2] * f.dist];
  let right = [u[2], 0, -u[0]] as V3; const rl = len(right) || 1; right = [right[0] / rl, 0, right[2] / rl];
  const up: V3 = [u[1] * right[2] - u[2] * right[1], u[2] * right[0] - u[0] * right[2], u[0] * right[1] - u[1] * right[0]];
  const tan = Math.tan((19 * Math.PI) / 180);
  for (const q of pts) {
    const v = sub(q, cam), depth = -(v[0] * u[0] + v[1] * u[1] + v[2] * u[2]);
    expect(depth, where).toBeGreaterThan(0);
    const x = v[0] * right[0] + v[1] * right[1] + v[2] * right[2], y = v[0] * up[0] + v[1] * up[1] + v[2] * up[2];
    expect(Math.abs(y) / depth, `${where}: out of the picture (height)`).toBeLessThanOrEqual(tan * 1.0001);
    expect(Math.abs(x) / depth, `${where}: out of the picture (width)`).toBeLessThanOrEqual(tan * aspect * 1.0001);
  }
}

describe("3D camera: a fixed picture of the whole case (owner, 2026-12-13)", () => {
  it("each part's camera: fixed whole-case picture by default; following only where the owner approved it", async () => {
    const mode = async (id: string) => { const sc = await load(id); return sc.base.parts.map((_, p) => partCamera(sc, p).mode); };
    expect(await mode("bagrut-2009-q1")).toEqual(["fit", "follow", "fit", "fit", "fit", "fit"]);
    expect(await mode("bagrut-1999-q2")).toEqual(["fit", "fit", "fit", "fit", "fit"]); // א too (owner: every rule in every part)
    expect(await mode("bagrut-2005-q5")).toEqual(["fixed", "fit", "fit", "fit", "fit"]); // א: the experiment's own view
    expect(await mode("bagrut-2007-q4")).not.toContain("fit"); // approved as it is: its following camera and ד's own view
    expect(new Set(await mode("bagrut-2015-q5"))).toEqual(new Set(["fit"])); // the whole orbit, seen from above
    // an authored fixed view (2005 א) is level and from the front too
    const s05 = await load("bagrut-2005-q5"), d = s05.parts![0].views!.persp.dir, l = len(d);
    expect(Math.abs(d[1]) / l).toBeLessThan(0.12);
    expect(d[2] / l).toBeGreaterThan(0.9);
  });

  it("the fixed picture holds every body, arrow and structure at every moment, on a phone and on a computer", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula();
      for (let p = 0; p < sc.base.parts.length; p++) {
        if (partCamera(sc, p).mode !== "fit") continue;
        const fit = fitPoints(sc, m, p);
        const [a, b] = window(sc, m, p);
        const moving = samples(a, b, 25).flatMap((t) => followPoints(sc.frame(m, t, p)));
        // (realistic scenes) nothing is under the ground, and a low case is moved down in the picture (`roomLift`)
        const ground = sc.fx && sc.setting(m).find((i) => i.kind === "ground");
        if (ground) for (const q of moving) q[1] = Math.max(q[1], ground.y);
        for (const dir of [sc.views.flat.dir, sc.views.persp.dir]) for (const aspect of [4 / 5, 4 / 3]) {
          const f = followFit(fit, dir, aspect, 38, 0, 1.1)!;
          if (ground && dir[1] / len(dir) < 0.3) f.target = [f.target[0], f.target[1] + roomLift(fit, f, 38), f.target[2]];
          inPicture([...fit, ...moving], f, dir, aspect, `${id} part ${p} aspect ${aspect.toFixed(2)}`);
        }
        // a level, front-facing camera: it looks almost straight at the side of the case, never from far above;
        // an orbit (it lies in a plane) is seen from above
        const d = sc.views.persp.dir, l = len(d);
        if (sc.world === "space") expect(d[1] / l, `${id}: from above`).toBeGreaterThan(0.9);
        // a floor the question draws from above (2026 q5): from above, tilted a little so the names on the bodies read
        else if (sc.plan) expect(d[1] / l, `${id}: from above`).toBeGreaterThan(0.85);
        else {
          expect(Math.abs(d[1]) / l, `${id}: level`).toBeLessThan(0.12);
          expect(d[2] / l, `${id}: from the front`).toBeGreaterThan(0.9);
        }
      }
    }
  });

  it("2009: the first picture holds both balls' whole paths in the story, A's highest point included (א, ג, ד)", async () => {
    const sc = await load("bagrut-2009-q1"), m = sc.base.formula();
    const last = Math.max(...sc.base.parts.map((_, p) => window(sc, m, p)[1]));
    for (const p of [0, 2, 3]) {
      const fit = fitPoints(sc, m, p), ys = fit.map((q) => q[1] / sc.k);
      expect(Math.max(...ys)).toBeGreaterThanOrEqual(125); // A's highest point: 45 + 40²/20
      expect(Math.min(...ys)).toBeLessThanOrEqual(0);
      // every position of both balls in every part's window is inside this one picture's box
      for (let q = 0; q < sc.base.parts.length; q++) for (const t of samples(0, last, 30)) {
        const s = m.state(t);
        for (const b of [s.a, s.b]) expect(b.y).toBeLessThanOrEqual(Math.max(...ys) + 1e-6);
      }
    }
    const s = sc.base.parts[1] && sc.parts![1];
    expect(s.fine).toContain("להמחשה");
    expect(sc.axis?.dir).toEqual([0, 1, 0]);
    expect(byId(sc.setting(m), "plus")).toBeUndefined(); // the "+" is drawn once, in the margin
  });

  it("2005: the whole tower and the whole jump are in one picture, and Yitzhak is still clearly visible on a phone", async () => {
    const sc = await load("bagrut-2005-q5"), m = sc.base.formula(), mod = await import("./scenes/bagrut-2005-q5");
    for (const p of [1, 2, 3, 4]) {
      const fit = fitPoints(sc, m, p), ys = fit.map((q) => q[1] / sc.k);
      expect(Math.min(...ys)).toBeLessThanOrEqual(2);
      expect(Math.max(...ys)).toBeGreaterThan(77);
      // on a 375 px wide phone (a 4:5 picture, 469 px high), he is at least 15 px tall
      const f = followFit(fit, sc.views.persp.dir, 4 / 5, 38, 0, 1.1)!, tan = Math.tan((19 * Math.PI) / 180);
      expect((mod.PERSON * sc.k) / (2 * f.dist * tan) * 469).toBeGreaterThan(15);
    }
    // his feet stay above the ground at the lowest point (harness ring 2 m high)
    expect(2 - 0.57 * mod.PERSON).toBeGreaterThan(0);
  });
});

describe("3D owner's fixes (2026-12-13)", () => {
  it("1999: ב2 paints the string red with a steady T = ?; ג plays on after B turns back; ד keeps only the motion", async () => {
    const sc = await load("bagrut-1999-q2"), m = sc.base.formula();
    const f = sc.frame(m, 3, 2);
    expect((byId(f, "strA") as { tone: string }).tone).toBe("force");
    const badge = byId(f, "askT") as Extract<Item, { kind: "label" }>;
    expect(badge.label).toEqual({ tex: "T = ?", tone: "ask" }); // steady: no animation of its own
    expect((byId(sc.frame(m, 3, 3), "strA") as { tone: string }).tone).toBe("soft");
    // ג: the window ends 2.2 s after B stops; at the end B moves up, faster and faster
    const [, end] = window(sc, m, 3);
    close(end, m.events.lowest + 2.2, 1e-9);
    expect(m.state(end).B.vy).toBeGreaterThan(m.state(end - 0.5).B.vy);
    expect(m.state(end - 0.5).B.vy).toBeGreaterThan(0);
    expect(m.state(end).A.y).toBeGreaterThan(0); // A never reaches the floor in the window
    // ד: no weights and no tensions, only the motion (velocities and the acceleration)
    const d = sc.frame(m, 4.5, 4);
    for (const id of ["WA", "WB", "TA", "TB"]) expect(byId(d, id)).toBeUndefined();
    // the system's positive direction is drawn once over the pulley (not beside each body), in every part, א too
    for (const [t, p] of [[1, 0], [3, 1], [3, 2], [4.5, 3], [4.5, 4]]) {
      expect(byId(sc.frame(m, t, p), "plusA")).toBeUndefined();
      expect(byId(sc.frame(m, t, p), "plusArcTip")).toBeDefined();
    }
    // the asked bodies have a ring: both crates in ב1 and ג, B in ד
    expect(byId(sc.frame(m, 3, 1), "haloA")).toBeDefined();
    expect(byId(sc.frame(m, 4.5, 4), "haloA")).toBeUndefined();
    expect(byId(sc.frame(m, 4.5, 4), "haloB")).toBeDefined();
  });

  it("2005: ג explains the net force; ד stops where the two forces are equal; ה no longer mentions the hidden clock", async () => {
    const sc = await load("bagrut-2005-q5"), m = sc.base.formula();
    expect(sc.parts![2].caption).toContain("הסכום של כל הכוחות");
    expect(sc.parts![2].caption).toContain("ציר התנועה");
    expect(sc.parts![4].caption).not.toContain("השעון");
    const [, end] = window(sc, m, 3);
    close(end, m.events.eq, 1e-12);
    const f = sc.frame(m, end, 3);
    close((byId(f, "W") as Arrow).mag!, (byId(f, "Fe") as Arrow).mag!, 1e-6);
    close(len((byId(f, "W") as Arrow).vec), len((byId(f, "Fe") as Arrow).vec), 1e-9); // equal arrows
    expect(f.some((it) => it.kind === "halo")).toBe(false); // no ring around him (owner, 2026-12-14)
    expect((byId(sc.frame(m, 1, 1), "spring") as { tone: string }).tone).toBe("ask");
  });

  it("final tweaks: names on the crates in every part, a blinking red string wherever T is asked, big equal forces and a small V in 2005 ד", async () => {
    const s99 = await load("bagrut-1999-q2"), m99 = s99.base.formula();
    for (const id of ["A", "B"]) for (const p of [0, 1, 2, 3, 4]) {
      expect((byId(s99.frame(m99, 3, p), id) as { label: object }).label).toEqual({ tex: id, tone: "text", onBody: true });
      // painted on the crate, not an HTML label beside it
      expect(labelSpecs(s99.frame(m99, 3, p)).map((l) => l.id)).not.toContain(id);
    }
    for (const id of ["strA", "strB"]) {
      for (const p of [0, 2]) expect(byId(s99.frame(m99, p === 0 ? 1 : 3, p), id)).toMatchObject({ tone: "force", pulse: true });
      for (const p of [1, 3, 4]) expect((byId(s99.frame(m99, 3, p), id) as { pulse?: boolean }).pulse).toBe(false);
    }
    // א asks T at rest: the same steady badge, and the arrows keep only their names
    expect((byId(s99.frame(m99, 1, 0), "askT") as Extract<Item, { kind: "label" }>).label).toEqual({ tex: "T = ?", tone: "ask" });
    expect((byId(s99.frame(m99, 1, 0), "TA") as Arrow).label).toMatchObject({ tex: "\\vec T" });
    const s05 = await load("bagrut-2005-q5"), m05 = s05.base.formula(), mod = await import("./scenes/bagrut-2005-q5");
    const eq = m05.events.eq;
    close(Math.abs(m05.state(eq).b.vy), Math.sqrt(960), 1e-6); // the speed the swap is built on
    const d = s05.frame(m05, eq, 3), c = s05.frame(m05, eq, 1); // ב: the usual scales
    const L = (f: Item[], id: string) => len((byId(f, id) as Arrow).vec);
    close(L(d, "W"), L(d, "Fe"), 1e-9); // equal
    close(L(d, "W"), L(c, "V"), 1e-9); // the forces as long as V is elsewhere
    close(L(d, "V"), L(c, "W"), 1e-9); // V as short as the forces are elsewhere
    expect(L(d, "W")).toBeGreaterThan(3 * L(d, "V"));
    expect(partScale(s05, 3)).toEqual(mod.SCALE_D);
    for (const p of [1, 2, 4]) expect(partScale(s05, p)).toEqual(s05.scale);
    // after the balance point ד draws no arrows (its window ends there; the fixed picture is the same as in ב, ג, ה)
    expect(arrows(s05.frame(m05, m05.events.low, 3))).toEqual([]);
  });

  it("the arrows button hides every force, velocity and acceleration, and keeps axes and marks", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula();
      for (let p = 0; p < sc.base.parts.length; p++) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 6)) for (const it of [...sc.setting(m), ...sc.frame(m, t, p)]) {
          if (it.kind !== "arrow") continue;
          // every arrow in proportion or asked is a vector; the others are axes and "+" marks, always shown
          expect(isVector(it), `${id} ${it.id}`).toBe(it.per !== undefined || it.fixed === true);
          if (!isVector(it)) expect(it.tone === "text" || it.tone === "b2" || it.id.startsWith("plus") || it.id === "yStar", `${id} ${it.id} is an axis`).toBe(true);
        }
      }
    }
  });
});

describe("3D helpers", () => {
  it("a loose spring's bent center line is exactly as long as the spring", () => {
    for (const c of [0.9, 10, 30, 44]) {
      const sl = slackFor(c, 45);
      let L = 0, px = 0, py = 0;
      for (let i = 1; i <= 2000; i++) { const u = i / 2000, x = c * u, y = 2 * sl * u * (1 - u); L += Math.hypot(x - px, y - py); px = x; py = y; }
      close(L, 45, 0.02);
    }
    expect(slackFor(45, 45)).toBe(0);
  });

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

  it("a label never lies on another arrow's shaft; its own arrow does not push it", () => {
    // the shaft of arrow "b" crosses where label "a" would start; points along it are obstacles owned by "b"
    const shaft = (owner: string, x: number) => Array.from({ length: 9 }, (_, i) => ({ x, y: 60 + i * 10, r: 5, owner }));
    const pos = layoutLabels([{ id: "a", ax: 100, ay: 100, w: 40, h: 20, dir: [1, 0], gap: 6 }], shaft("b", 126));
    const p = pos.a;
    for (const o of shaft("b", 126)) {
      const nx = Math.max(p[0] - 20, Math.min(o.x, p[0] + 20)), ny = Math.max(p[1] - 10, Math.min(o.y, p[1] + 10));
      expect(Math.hypot(nx - o.x, ny - o.y)).toBeGreaterThanOrEqual(o.r - 1e-6);
    }
    expect(layoutLabels([{ id: "a", ax: 100, ay: 100, w: 40, h: 20, dir: [1, 0], gap: 6 }], shaft("a", 126)).a).toEqual([126, 100]);
  });

  it("playback stops exactly at every key moment and at the end of the part (like the 2D player)", async () => {
    const sc = await load("bagrut-1999-q2"), m = sc.base.formula();
    const [a, b] = window(sc, m, 4);
    const holds = windowHolds(partHolds(sc, m, 4), a, b);
    expect(holds.length).toBe(2);
    const w = { start: a, end: b, pace: partPace(sc, 4), holds };
    let p = { ...startPlayback(w), playing: true };
    const stops: number[] = [];
    for (let i = 0; i < 20000 && p.playing; i++) { const q = stepPlayback(p, 1 / 60, w); if (q.holding !== null && p.holding === null) stops.push(q.t); p = q; }
    expect(p.t).toBe(b);
    expect(stops).toEqual(holds.map((h) => h.at));
});
});

describe("3D retroactive audit: every global rule in every part of every pilot (owner, 2026-12-13)", () => {
  it("rings only where they help (owner, 2026-12-14): none in 2007, 2005 (a person) or 2015 (one body); every part marks what it asks", async () => {
    const s07 = await load("bagrut-2007-q4"), m07 = s07.base.formula();
    for (let p = 0; p < s07.base.parts.length; p++) {
      const [a, b] = window(s07, m07, p);
      for (const t of samples(a, b, 40)) expect(s07.frame(m07, t, p).some((it) => it.kind === "halo"), `2007 part ${p}`).toBe(false);
    }
    // ב keeps its orange normal force with the question mark
    const nB = byId(s07.frame(m07, window(s07, m07, 1)[0] + 0.5, 1), "N") as Arrow;
    expect(nB).toMatchObject({ tone: "ask", label: { tex: "\\vec N\\;?" } });
    // no ring around a person or a single body: 2005 (Yitzhak, where it also covered the 2 m mark) and 2015 (the station)
    for (const id of ["bagrut-2005-q5", "bagrut-2015-q5"]) {
      const sc = await load(id), m = sc.base.formula();
      for (let p = 0; p < sc.base.parts.length; p++) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 40)) expect(sc.frame(m, t, p).some((it) => it.kind === "halo"), `${id} part ${p}`).toBe(false);
      }
    }
    // kept: 2005 א's orange test spring, ג's 2 m mark, 2015 ד's "N = ?"
    const s05 = await load("bagrut-2005-q5"), m05 = s05.base.formula();
    expect((byId(s05.frame(m05, 1, 0), "dSpring") as { tone: string }).tone).toBe("ask");
    expect(byId(s05.frame(m05, m05.events.low, 2), "hLow")).toBeDefined();
    const s15 = await load("bagrut-2015-q5"), m15 = s15.base.formula();
    expect(byId(s15.frame(m15, window(s15, m15, 3)[0], 3), "askN")).toMatchObject({ label: { tex: "N = ?", tone: "ask" } });
    // every part still says what it asks: in the side panel, and in the picture where there are several bodies
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula();
      for (let p = 0; p < sc.base.parts.length; p++) {
        expect(sc.parts?.[p]?.panel?.asked.length, `${id} part ${p}: the panel`).toBeGreaterThan(0);
        if (!["bagrut-2009-q1", "bagrut-1999-q2"].includes(id)) continue;
        const [a, b] = window(sc, m, p);
        const marked = samples(a, b, 40).some((t) => sc.frame(m, t, p).some((it) =>
          it.kind === "halo" || (it.kind === "line" && it.pulse) || (it.kind === "spring" && it.tone === "ask")));
        expect(marked, `${id} part ${p}`).toBe(true);
      }
    }
  });

  it("the positive direction is drawn once: never a "+" beside each body", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula();
      for (let p = 0; p < sc.base.parts.length; p++) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 12)) {
          const plus = [...sc.setting(m), ...sc.frame(m, t, p)].filter((it) => "label" in it && it.label && "tex" in it.label && it.label.tex === "+");
          expect(plus.length, `${id} part ${p}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("an asked badge never animates (no pop), and the engine stays free of the browser", async () => {
    for (const id of Object.keys(SCENES3D)) {
      const sc = await load(id), m = sc.base.formula();
      for (let p = 0; p < sc.base.parts.length; p++) for (const it of sc.frame(m, window(sc, m, p)[1], p)) if ("label" in it && it.label) expect(Object.keys(it.label)).not.toContain("pop");
    }
    const engine = readFileSync(join(__dirname, "../animations/engine.ts"), "utf8");
    // code only (comments may say "window" for a time window)
    const code = engine.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/\b(window|document|requestAnimationFrame|localStorage|navigator)\b/);
  });
});

describe("3D owner's fixes (2026-12-14)", () => {
  it("2005 ג: the whole-tower picture from the jump, forces all the way, his feet stop 2 m above the ground", async () => {
    const sc = await load("bagrut-2005-q5"), m = sc.base.formula(), mod = await import("./scenes/bagrut-2005-q5");
    expect(mod.FEET_PART).toBe(2);
    // the same fixed whole-tower picture as ב, ד, ה (no close view of its own), from the jump itself (t = 0)
    expect(sc.parts![2].views).toBeUndefined();
    expect(partCamera(sc, 2).mode).toBe("fit");
    const [start, end] = window(sc, m, 2);
    expect(start).toBe(0);
    close(end, m.events.low, 1e-12);
    // the stop is the model's lowest point, exactly 2 m (the question's data), never below it
    close(m.state(end).b.y, 2, 1e-6);
    for (const t of samples(0, end, 200)) {
      const f = sc.frame(m, t, 2), y = m.state(t).b.y;
      const j = byId(f, "jumper") as Extract<Item, { kind: "actor" }>;
      // the same enlarged drawing as ב, ד, ה; in ג his feet are the model's point, so they never go below 2 m
      close(j.height, mod.PERSON * sc.k, 1e-12);
      close(mod.feetOf(j), y, 1e-9);
      expect(mod.feetOf(j)).toBeGreaterThanOrEqual(2 - 1e-6);
      // the spring is tied at his harness, above his feet, and keeps the model's length (H − y) once he is upright
      const sp = byId(f, "spring") as Extract<Item, { kind: "spring" }>;
      close(sp.to[1], j.at[1], 1e-12);
      expect(j.at[1]).toBeGreaterThan(y * sc.k + 1.5 * sc.k);
      if (t > 0.3) close((sp.from[1] - sp.to[1]) / sc.k, 77 - y, 1e-9);
      // the forces and the asked net force all the way, every arrow above the ground
      expect(byId(f, "W"), `W at ${t}`).toBeTruthy();
      expect(byId(f, "Fnet"), `Fnet at ${t}`).toMatchObject({ tone: "ask", fixed: true });
      if (t > m.events.taut + 0.01) expect(byId(f, "Fe"), `Fe at ${t}`).toBeTruthy();
      for (const a of arrows(f)) expect(Math.min(a.from[1], a.from[1] + a.vec[1]), a.id).toBeGreaterThan(0);
    }
    // at the start he stands on the platform's edge, raised to 77 m, his feet on it
    const f0 = sc.frame(m, 0, 2), j0 = byId(f0, "jumper") as Extract<Item, { kind: "actor" }>;
    close(mod.feetOf(j0), 77, 1e-9);
    const step = byId(f0, "step") as Extract<Item, { kind: "box" }>;
    close((step.at[1] + step.size[1] / 2) / sc.k, 77, 1e-9);
    // his head stays under the arm that holds the spring
    const arm = byId(f0, "arm") as Extract<Item, { kind: "box" }>;
    expect(j0.at[1] + (1 - 0.57) * j0.height).toBeLessThan(arm.at[1] - arm.size[1] / 2);
    // the stop: the dashed 2 m mark from the ground to his feet, with the given 2 m; the net force points up
    const f = sc.frame(m, end, 2);
    const h = byId(f, "hLow") as Extract<Item, { kind: "line" }>;
    close(h.pts[0][1], 0, 1e-12);
    close(h.pts[1][1], 2 * sc.k, 1e-12);
    expect((byId(f, "hLowL") as Extract<Item, { kind: "label" }>).label).toMatchObject({ tex: "2\\,\\text{m}" });
    expect((byId(f, "Fnet") as Arrow).vec[1]).toBeGreaterThan(0);
    // the other parts keep the drawing that was approved: the harness ring at the model's point
    for (const p of [1, 3, 4]) {
      const t = window(sc, m, p)[1], j = byId(sc.frame(m, t, p), "jumper") as Extract<Item, { kind: "actor" }>;
      close(j.at[1], m.state(t).b.y * sc.k, 1e-12);
      close(j.height, mod.PERSON * sc.k, 1e-12);
    }
  });
});

/** Batch 1 (2026-12-14): the first ten kinematics questions, in the order of the topics. */
/** Scenes held to "text never moves while a part plays" (owner, 2026-12-16); every new batch adds its scenes here. */
/** Batch 2 (2026-12-20): priority 1, the last 20 years of bagrut newest first: 2019 q1–q6, 2018 q1–q4. */
const BATCH2 = ["bagrut-2019-q1", "bagrut-2019-q2", "bagrut-2019-q3", "bagrut-2019-q4", "bagrut-2019-q5", "bagrut-2019-q6",
  "bagrut-2018-q1", "bagrut-2018-q2", "bagrut-2018-q3", "bagrut-2018-q4"];
/** Batch 3 (2026-12-22): priority 1 continues, newest first: 2026 q1–q6, 2025 q1–q4. */
const BATCH3 = ["bagrut-2026-q1", "bagrut-2026-q2", "bagrut-2026-q3", "bagrut-2026-q4", "bagrut-2026-q5", "bagrut-2026-q6",
  "bagrut-2025-q1", "bagrut-2025-q2", "bagrut-2025-q3", "bagrut-2025-q4"];
/** Batch 4 (2026-12-22): 2025 q5–q6, 2018 q5–q6, 2017 q1–q3, q7, q8, 2016 q2. */
const BATCH4 = ["bagrut-2025-q5", "bagrut-2025-q6", "bagrut-2018-q5", "bagrut-2018-q6", "bagrut-2017-q1", "bagrut-2017-q2",
  "bagrut-2017-q3", "bagrut-2017-q7", "bagrut-2017-q8", "bagrut-2016-q2"];
/** Batch 5 (2026-12-24): 2024 q1–q5, 2016 q3–q5, 2015 q2–q3. */
const BATCH5 = ["bagrut-2024-q1", "bagrut-2024-q2", "bagrut-2024-q3", "bagrut-2024-q4", "bagrut-2024-q5",
  "bagrut-2016-q3", "bagrut-2016-q4", "bagrut-2016-q5", "bagrut-2015-q2", "bagrut-2015-q3"];
/** Batch 6 (2026-12-25): 2015 q4, 2014 q1, q2, q4, q5, 2013 q1–q5. */
const BATCH6 = ["bagrut-2015-q4", "bagrut-2014-q1", "bagrut-2014-q2", "bagrut-2014-q4", "bagrut-2014-q5",
  "bagrut-2013-q1", "bagrut-2013-q2", "bagrut-2013-q3", "bagrut-2013-q4", "bagrut-2013-q5"];
/** Batch 7 (2026-12-27): 2024 q6, 2023 q1–q6, 2022 q1–q3. */
const BATCH7 = ["bagrut-2024-q6", "bagrut-2023-q1", "bagrut-2023-q2", "bagrut-2023-q3", "bagrut-2023-q4", "bagrut-2023-q5",
  "bagrut-2023-q6", "bagrut-2022-q1", "bagrut-2022-q2", "bagrut-2022-q3"];
const BATCH8 = ["bagrut-2022-q4", "bagrut-2022-q5", "bagrut-2022-q6", "bagrut-2021-q1", "bagrut-2021-q2", "bagrut-2021-q3",
  "bagrut-2021-q4", "bagrut-2021-q5", "bagrut-2021-q6", "bagrut-2020-q1"];
/** Batch 9 (2026-12-29): 2020 q2–q6. */
const BATCH9 = ["bagrut-2020-q2", "bagrut-2020-q3", "bagrut-2020-q4", "bagrut-2020-q5", "bagrut-2020-q6"];
const BATCH10 = ["bagrut-2012-q1", "bagrut-2012-q2", "bagrut-2012-q3", "bagrut-2012-q4", "bagrut-2012-q5", "bagrut-2011-q2", "bagrut-2011-q3", "bagrut-2011-q4", "bagrut-2011-q5",
  "bagrut-2010-q1", "bagrut-2010-q2", "bagrut-2010-q3", "bagrut-2010-q4", "bagrut-2010-q5"];
const STILL_TEXT = ["bagrut-2011-q1", "bagrut-2015-q5", "bagrut-2015-q1", "bagrut-2002-q1", ...BATCH2, ...BATCH3, ...BATCH4, ...BATCH5, ...BATCH6, ...BATCH7, ...BATCH8, ...BATCH9, ...BATCH10];
const BATCH1 = ["bagrut-2015-q1", "bagrut-2002-q1", "bagrut-2008-q1", "bagrut-2011-q1", "bagrut-2016-q1",
  "bagrut-1980w-q2", "bagrut-1984c-q2", "bagrut-1981-q1", "bagrut-1984-q1", "bagrut-1988-q1"];
type At = { at: V3 };
const at = (items: Item[], id: string) => (byId(items, id) as unknown as At | undefined)?.at;
const allParts = (sc: Scene3D) => sc.base.parts.map((_, p) => p);
/** For each scene: the moving bodies, and where the verified model puts them (scene units). */
const TRACKED: Record<string, (m: Model, t: number, k: number) => [string, number, number][]> = {
  "bagrut-2015-q1": (m, t, k) => { const s = m.state(t); return [["truckA", 0, s.A.x * k], ["truckB", 0, s.B.x * k]]; },
  "bagrut-2002-q1": (m, t, k) => { const s = m.state(t); return [["car", 0, s.c.x * k], ["moto", 0, s.m.x * k]]; },
  "bagrut-2008-q1": (m, t, k) => { const s = m.state(t); return [["car", 0, s.c.x * k], ["moto", 0, s.m.x * k]]; },
  "bagrut-2016-q1": (m, t, k) => { const s = m.state(t); return [["cat", 0, s["base.cat"].x * k], ["toy", 0, s["base.toy"].x * k], ["toy2", 0, s["double.toy"].x * k]]; },
  "bagrut-1980w-q2": (m, t, k) => [["ball", 0, m.state(t).b.x * k]],
  "bagrut-1984c-q2": (m, t, k) => [["cart", 0, m.state(t).b.x * k]],
  "bagrut-1981-q1": (m, t, k) => [["rocket", 1, m.state(t).b.x * k]],
  "bagrut-1984-q1": (m, t, k) => [["rocket", 1, m.state(t).b.x * k]],
  "bagrut-1988-q1": (m, t, k) => [["cart", 0, m.state(t).b.x * k]],
};

describe("3D batch 1: the first ten kinematics questions (2026-12-14)", () => {
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH1) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    for (const [id, where] of Object.entries(TRACKED)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, axis, want] of where(m, t, sc.k)) {
            const got = at(items, body);
            if (got) close(got[axis], want, 1e-9);
          }
        }
      }
    }
  });

  it("the meetings, stops and highest points are the question's numbers", async () => {
    const ev = async (id: string) => { const sc = await load(id); return { sc, m: sc.base.formula() }; };
    // 2002: the motorcycle catches the car at 17.5 s, 612.5 m from the start; both are drawn there
    { const { sc, m } = await ev("bagrut-2002-q1"); close(m.events.catch, 17.5); close(m.values.xCatch, 612.5);
      const f = sc.frame(m, m.events.catch, 3); close(at(f, "car")![0], 612.5 * sc.k); close(at(f, "moto")![0], 612.5 * sc.k); }
    // 2008: at 15 s the car has stopped at 250 m and the motorcycle is at 255 m
    { const { sc, m } = await ev("bagrut-2008-q1"); close(m.events.stop, 15); close(m.values.xc, 250, 1e-9); close(m.values.xm, 255);
      const f = sc.frame(m, 15, 2); close(at(f, "car")![0], 250 * sc.k, 1e-9); close(at(f, "moto")![0], 255 * sc.k);
      expect(byId(f, "vc")).toBeUndefined(); }
    // 2015: the dots of A are where the table puts them, every half hour; 180 km after 3 h
    { const { sc, m } = await ev("bagrut-2015-q1"); const f = sc.frame(m, m.events.dot6, 0);
      [45.5, 90, 133.6, 149.8, 180].forEach((x, i) => close(at(f, `dotA${i + 1}`)![0], x * sc.k, 1e-9));
      expect(byId(f, "dotA6")).toBeUndefined(); close(at(f, "dotB6")![0], m.state(3).B.x * sc.k); }
    // 2011: every 0.02 s a dot; the tape carries each dot with the cart: its distance from the newest dot is the model's
    { const { sc, m } = await ev("bagrut-2011-q1"); close(m.events.P, 0.16); close(m.values["x@P"], 0.096); close(m.values["a@0"], 5);
      const f = sc.frame(m, 0.16, 4), x = (t: number) => m.state(t).b.x;
      for (let i = 1; i <= 8; i++) {
        const d = sub(at(f, `dot${i - 1}`)!, at(f, `dot${i}`)!);
        close(len(d), (x(i * 0.02) - x((i - 1) * 0.02)) * sc.k, 1e-9);
      }
      expect(byId(sc.frame(m, 0.16, 0), "dot8")).toBeUndefined(); }
    // 2016: the cat stops at B, 13 m from A, at 8 s; the toy stops at 13 m at 6.5 s; the rougher toy stops at 3.25 s
    { const { sc, m } = await ev("bagrut-2016-q1"); close(m.events["base.catStop"], 8); close(m.events["base.toyStop"], 6.5); close(m.events["double.toyStop"], 3.25);
      close(m.values["base.xB"], 13); close(m.values["base.xToy"], 13);
      close(at(sc.frame(m, 8, 1), "cat")![0], 13 * sc.k); close(at(sc.frame(m, 6.5, 2), "toy")![0], 13 * sc.k);
      expect(byId(sc.frame(m, 4, 3), "cat"), "ד: the toy alone").toBeUndefined(); }
    // 1980w: 500 m/s, then 0.002 s in the plank, out at 100 m/s; the plank's thickness is 0.6 m
    { const { m } = await ev("bagrut-1980w-q2"); close(m.values["v@brakeStart"], 500); close(m.values["v@brakeEnd"], 100);
      close(m.values["x@brakeEnd"] - m.values["x@brakeStart"], 0.6, 1e-9); }
    // 1984c: from rest, speeds up, steady, slows down to a stop
    { const { m } = await ev("bagrut-1984c-q2"); close(m.values["v@start"], 0); close(m.values["v@end"], 0, 1e-9); expect(m.values["v@a1"]).toBeGreaterThan(0); }
    // 1981: engines out at 10 s, 900 m up; highest point 9000 m at 100 s; the flame only while they work
    { const { sc, m } = await ev("bagrut-1981-q1"); close(m.events.burnout, 10); close(m.values["x@burnout"], 900); close(m.events.turn0, 100); close(m.values["x@turn0"], 9000);
      close(at(sc.frame(m, 100, 4), "rocket")![1], 9000 * sc.k);
      expect((byId(sc.frame(m, 5, 0), "rocket") as { flame?: boolean }).flame).toBe(true);
      expect((byId(sc.frame(m, 50, 0), "rocket") as { flame?: boolean }).flame).toBe(false); }
    // 1984: out of fuel at 10 s, highest 3000 m at 30 s, back on the ground at 376.4 s; the flame with the main and the helper engine
    { const { sc, m } = await ev("bagrut-1984-q1"); close(m.events.burnout, 10); close(m.events.top, 30); close(m.values["x@top"], 3000); close(m.events.land, 376.41, 0.01);
      close(at(sc.frame(m, 30, 2), "rocket")![1], 3000 * sc.k); close(at(sc.frame(m, m.events.land, 3), "rocket")![1], 0, 1e-9);
      const flame = (t: number) => (byId(sc.frame(m, t, 3), "rocket") as { flame?: boolean }).flame;
      expect([flame(5), flame(20), flame(200)]).toEqual([true, false, true]);
      // ה: the body's weight is the data, 5 N, in proportion; the scale's force is asked (fixed)
      const f = sc.frame(m, 5, 4), W = byId(f, "W") as Arrow, T = byId(f, "T") as Arrow;
      close(W.mag!, 5); close(len(W.vec), 5 * sc.scale!.force!); expect(T.fixed).toBe(true); }
    // 1988: farthest right at 7 s (22 m), farthest left at 16 s (5 m left of A)
    { const { sc, m } = await ev("bagrut-1988-q1"); close(m.events.turn0, 7); close(m.values["x@turn0"], 22); close(m.events.turn1, 16); close(m.values["x@turn1"], -5);
      close(at(sc.frame(m, 7, 1), "cart")![0], 22 * sc.k); close(at(sc.frame(m, 16, 3), "cart")![0], -5 * sc.k); }
  });

  it("a known speed is drawn in proportion to the model's; an asked one has a fixed length", async () => {
    const speed: Record<string, Record<string, (m: Model, t: number) => number>> = {
      "bagrut-2002-q1": { vc: (m, t) => m.state(t).c.vx, vm: (m, t) => m.state(t).m.vx },
      "bagrut-2008-q1": { vc: (m, t) => m.state(t).c.vx, vm: (m, t) => m.state(t).m.vx },
      "bagrut-1980w-q2": { v: (m, t) => m.state(t).b.vx },
      "bagrut-1984c-q2": { v: (m, t) => m.state(t).b.vx, a: (m, t) => m.state(t).b.a },
      "bagrut-1984-q1": { v: (m, t) => m.state(t).b.vx, a: (m, t) => m.state(t).b.a },
      "bagrut-1988-q1": { v: (m, t) => m.state(t).b.vx },
    };
    for (const [id, arrowsOf] of Object.entries(speed)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 21)) {
          const items = sc.frame(m, t, p);
          for (const [aid, f] of Object.entries(arrowsOf)) {
            const ar = byId(items, aid) as Arrow | undefined;
            if (!ar || ar.fixed) continue;
            close(ar.mag!, Math.abs(f(m, t)), 1e-9);
            close(Math.sign(ar.vec[0] + ar.vec[1]), Math.sign(f(m, t)));
          }
        }
      }
    }
    // the asked ones: 2015 both trucks, 2016 the cat and the toy, 1981 the rocket, 2011 v and a (2002's motorcycle grows
    // with its acceleration since the owner's 2026-12-16 rule, see the test above)
    const fixedIds: Record<string, string[]> = {
      "bagrut-2015-q1": ["vA", "vB"], "bagrut-2016-q1": ["vCat", "vToy"], "bagrut-1981-q1": ["v"], "bagrut-2011-q1": ["v"],
    };
    for (const [id, ids] of Object.entries(fixedIds)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        const lens = new Set<string>();
        for (const t of samples(a, b, 21)) for (const aid of ids) {
          const ar = byId(sc.frame(m, t, p), aid) as Arrow | undefined;
          if (ar?.grows) continue; // grows with the model's speed (owner, 2026-12-28; its own tests)
          if (ar) { expect(ar.fixed, `${id} ${aid}`).toBe(true); lens.add(len(ar.vec).toFixed(9)); }
        }
        expect(lens.size, `${id} part ${p}: one fixed length`).toBeLessThanOrEqual(ids.length);
      }
    }
  });

  it("every part opens on the fixed whole-case picture (no following camera, no zoom)", async () => {
    for (const id of BATCH1) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(partCamera(sc, p).mode, `${id} part ${p}`).toBe("fit");
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("rings only between several bodies, never around one body; one '+' per scene; every part marks what it asks", async () => {
    const single = ["bagrut-2011-q1", "bagrut-1980w-q2", "bagrut-1984c-q2", "bagrut-1981-q1", "bagrut-1984-q1", "bagrut-1988-q1"];
    for (const id of BATCH1) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 30)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          if (single.includes(id)) expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => i.kind === "label" && /^\+$/.test("tex" in i.label ? i.label.tex : "")).length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
      }
    }
  });

  it("the question's graph in the side panel prints only the question's own numbers", async () => {
    for (const id of BATCH1) {
      const sc = await load(id), nums = new Set([...numbersIn(questionText(id)), ...(sc.allowNumbers ?? [])]);
      for (const part of sc.parts!) {
        const g = part.panel?.graph;
        if (!g) continue;
        for (const v of [...(g.x.ticks ?? []), ...(g.y.ticks ?? [])]) expect(nums.has(String(v)) || nums.has(String(Math.abs(v))), `${id}: ${v}`).toBe(true);
      }
    }
  });
});

describe("3D engine upgrade and batch 1 polish (owner, 2026-12-15)", () => {
  it("roads: the asphalt, its shoulders and markings are lifted in proportion to the road's width, markings on top", async () => {
    const { road: mkRoad, ROAD_LIFT } = await import("./scenes/_kit");
    const items = mkRoad("r", 0, 100, -5, 5), W = 10;
    const top = (id: string) => { const b = byId(items, id) as Extract<Item, { kind: "box" }>; return b.at[1] + b.size[1] / 2; };
    close(top("r"), W * ROAD_LIFT, 1e-12);
    expect(top("rShoulder0")).toBeLessThan(top("r"));
    expect(top("rEdge0")).toBeGreaterThan(top("r"));
    expect(top("rDash0")).toBeGreaterThan(top("r"));
    expect(roadIds(items, "r").sort()).toEqual(items.map((i) => i.id).sort());
  });

  it("labels: a pinned label never moves, a free one is pushed off it; the start is the preferred place", () => {
    const boxes = [
      { id: "fixed", ax: 100, ay: 100, w: 60, h: 20, dir: [0, -1] as [number, number], at: [100, 80] as [number, number] },
      { id: "free", ax: 100, ay: 100, w: 60, h: 20, dir: [0, -1] as [number, number] },
    ];
    const pos = layoutLabels(boxes);
    expect(pos.fixed).toEqual([100, 80]);
    const dx = Math.abs(pos.free[0] - 100), dy = Math.abs(pos.free[1] - 80);
    expect(dx >= 60 - 1e-6 || dy >= 20 - 1e-6).toBe(true);
    const lone = { id: "a", ax: 10, ay: 10, w: 20, h: 10, dir: [1, 0] as [number, number], gap: 4 };
    expect(layoutLabels([lone]).a).toEqual(preferredCenter(lone));
  });

  it("vehicle names are painted on the vehicles (2015, 2002, 2008), with a plate size for the phone fallback (none in 2015 and 2002)", async () => {
    const want: Record<string, string[]> = { "bagrut-2015-q1": ["truckA", "truckB"], "bagrut-2002-q1": ["car", "moto"], "bagrut-2008-q1": ["car", "moto"] };
    for (const [id, ids] of Object.entries(want)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const items = sc.frame(m, partWindow(sc, m, p)[0], p), specs = labelSpecs(items);
        for (const v of ids) {
          const on = (byId(items, v) as { label?: { onBody?: boolean | "only" } }).label?.onBody;
          // 2015: painted only (the lanes overlap on the screen; the board's colored row names are the legend)
          // 2002: painted only too (owner, 2026-12-16): a name label beside a moving vehicle would ride along the road
          if (id === "bagrut-2015-q1" || id === "bagrut-2002-q1") { expect(on, `${id} ${v}`).toBe("only"); expect(specs.find((s) => s.id === v), `${id} ${v}`).toBeUndefined(); continue; }
          expect(on, `${id} ${v}`).toBe(true);
          expect(specs.find((s) => s.id === v)?.plate, `${id} ${v}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("2015: M, P and N are pins on the road with their names in a lane under the foot; every GPS record is a pin on its row", async () => {
    const sc = await load("bagrut-2015-q1"), m = sc.base.formula(), set = sc.setting(m);
    for (const [n, x] of [["M", 0], ["P", 90], ["N", 180]] as const) {
      const pin = byId(set, `pin${n}`) as Extract<Item, { kind: "pin" }>;
      expect(pin.kind).toBe("pin"); close(pin.at[0], x * sc.k, 1e-12); close(pin.at[1], 0, 1e-12);
      expect(labelSpecs([pin])[0].offsetPx).toEqual([0, 16]);
    }
    expect(set.some((i) => i.kind === "line" && i.dashed)).toBe(false);
    const f = sc.frame(m, m.events.dot6, 1);
    for (let i = 0; i <= 5; i++) { const d = byId(f, `dotA${i}`) as Extract<Item, { kind: "pin" }>; expect(d.kind).toBe("pin"); close(d.at[1], ROW_A_OF * sc.k, 1e-12); }
  });

  it("2015 ג: the displacement M→P on the road and A's elapsed time to P, in orange, with the asked speed, never the numbers", async () => {
    const sc = await load("bagrut-2015-q1"), m = sc.base.formula();
    const before = sc.frame(m, m.events.dot2 - 0.01, 2);
    expect(byId(before, "dxMP")).toBeUndefined();
    const f = sc.frame(m, m.events.dot2, 2);
    const dx = byId(f, "dxMP") as Extract<Item, { kind: "dim" }>, dt = byId(f, "dtMP") as Extract<Item, { kind: "line" }>;
    close(dx.from[0], 0, 1e-12); close(dx.to[0], 90 * sc.k, 1e-12); expect(dx.text).toBe("\\Delta x"); expect(dx.tone).toBe("ask");
    close(dt.pts[1][0], m.state(m.events.dot2).A.x * sc.k, 1e-12); close(m.state(m.events.dot2).A.x, 90, 1e-9);
    expect(byId(f, "askMPL")).toBeDefined();
    // the pins of A up to P are orange in ג only
    expect((byId(f, "dotA2") as { tone: string }).tone).toBe("ask");
    expect((byId(sc.frame(m, m.events.dot2, 3), "dotA2") as { tone: string }).tone).toBe("paint"); // truck A's paint
  });

  it("2002 (owner, 2026-12-16): each velocity vector starts at its vehicle, points along the motion and grows with the acceleration; א reads the speed at each whole second in a fixed place", async () => {
    const { Y_VC, Y_VM } = await import("./scenes/bagrut-2002-q1");
    const sc = await load("bagrut-2002-q1"), m = sc.base.formula();
    expect(sc.growing).toEqual(expect.arrayContaining(["vm", "vc"]));
    for (const p of allParts(sc)) {
      const [a, b] = window(sc, m, p);
      let last = -1;
      for (const t of samples(a, b, 41)) {
        const f = sc.frame(m, t, p), s = m.state(t), vm = byId(f, "vm") as Arrow | undefined, vc = byId(f, "vc") as Arrow;
        // the car's: at the car, its exact speed (always 30 m/s); the motorcycle's: at the motorcycle, growing
        close(vc.from[0], s.c.x * sc.k, 1e-9); close(vc.from[1], Y_VC * sc.k, 1e-9); close(vc.mag!, 30, 1e-9);
        expect(vc.vec[1]).toBe(0); expect(vc.label).toBeUndefined();
        if (s.m.vx <= 1e-6) { expect(vm).toBeUndefined(); continue; }
        close(vm!.from[0], s.m.x * sc.k, 1e-9); close(vm!.from[1], Y_VM * sc.k, 1e-9);
        expect(vm!.vec[1]).toBe(0); expect(vm!.vec[0]).toBeGreaterThan(0); expect(vm!.fixed).toBeUndefined(); expect(vm!.label).toBeUndefined();
        close(vm!.mag!, s.m.vx, 1e-9); close(len(vm!.vec), s.m.vx * sc.scale.vel!, 1e-12);
        expect(vm!.mag!).toBeGreaterThan(last); last = vm!.mag!;
      }
    }
    // א: the reading steps by 4 m/s every whole second, in one fixed place; holds after 1, 2 and 3 s
    expect(partWindow(sc, m, 0)).toEqual([0, 5]);
    let at: number[] | null = null;
    for (const t of [0, 0.5, 1, 1.7, 2, 3.2, 4.99, 5]) {
      const n = Math.floor(t + 1e-9), r = byId(sc.frame(m, t, 0), "read") as Extract<Item, { kind: "label" }>;
      close(m.state(n).m.vx, 4 * n, 1e-9);
      expect((r.label as { tex: string }).tex).toBe(`t = ${n}\\,\\text{s}:\\;\\; v_M = ${4 * n}${n ? "\\,\\text{m/s}" : ""}`);
      if (at) expect(r.at).toEqual(at); at = r.at;
    }
    expect(partHolds(sc, m, 0).map((h) => h.at)).toEqual(expect.arrayContaining([1, 2, 3]));
  });

  it("text never moves while a part plays (owner, 2026-12-16): 2015 and 2002, and every scene from batch 2 on", async () => {
    // every label (a badge, a name, an arrow's name, a measure's text, a pin's name) keeps one place for the whole part;
    // its text may change (2002 א's reading), and it may appear or disappear
    for (const id of STILL_TEXT) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p), first = new Map<string, number[]>();
        for (const t of samples(a, b, 61)) for (const s of labelSpecs(sc.frame(m, t, p))) {
          // 2011 q1: the dots, their names and the distances between them are printed on the tape that the cart pulls
          if (id === "bagrut-2011-q1" && /^(dot\d|mMN|mNP)/.test(s.id)) continue;
          const f = first.get(s.id);
          if (!f) first.set(s.id, s.anchor);
          else expect(Math.hypot(...s.anchor.map((v, j) => v - f[j])), `${id} part ${p}: ${s.id} moves at t = ${t}`).toBeLessThan(1e-9);
        }
      }
    }
  });

  it("meetings: the equality of the places at the catch (2002 ד) and at each passing (2008 ד, for a moment only), with the note", async () => {
    const { meetNote } = await import("./scenes/_kit");
    const s2 = await load("bagrut-2002-q1"), m2 = s2.base.formula();
    expect(byId(s2.frame(m2, m2.events.catch - 0.5, 3), "meet")).toBeUndefined();
    const meet = byId(s2.frame(m2, m2.events.catch, 3), "meet") as Extract<Item, { kind: "label" }>;
    expect((meet.label as { tex: string }).tex).toBe("x_M = x_c"); close(meet.at[0], m2.values.xCatch * s2.k, 1e-9);
    expect(s2.parts![3].note).toBe(meetNote("השוטר", "המכונית"));
    const s8 = await load("bagrut-2008-q1"), m8 = s8.base.formula();
    for (const e of ["pass1", "pass2"]) {
      const te = m8.events[e], st = m8.state(te);
      close(st.c.x, st.m.x, 1e-6);
      const l = byId(s8.frame(m8, te, 3), `meet${e}`) as Extract<Item, { kind: "label" }>;
      close(l.at[0], st.c.x * s8.k, 1e-9);
      expect(byId(s8.frame(m8, te + 0.5, 3), `meet${e}`)).toBeUndefined();
      expect(partHolds(s8, m8, 3).map((h) => h.at)).toContain(te);
    }
    // the part's last frame (15 s) shows no equality, so the count never stays on the screen
    const last = s8.frame(m8, partWindow(s8, m8, 3)[1], 3);
    expect(last.some((i) => i.id.startsWith("meet"))).toBe(false);
    expect(s8.parts![3].note).toBe(meetNote("השוטר", "המכונית"));
  });

  it("graph sketches: every part that asks to sketch a graph has the note to mark the critical times and values", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const [id, p] of [["bagrut-2002-q1", 4], ["bagrut-2016-q1", 0], ["bagrut-1988-q1", 0]] as const) {
      expect(files[id].parts[p].question, id).toMatch(/שרטטו גרף/);
      expect((await load(id)).parts![p].note, `${id} ${p}`).toBe(SKETCH_NOTE);
    }
    // and only there, in batch 1
    for (const id of BATCH1) {
      const sc = await load(id);
      // both ways: the note exactly on the parts that ask to sketch a graph
      sc.parts!.forEach((q, p) => expect(q.note === SKETCH_NOTE, `${id} ${p}`).toBe(/שרטטו גרף/.test(files[id].parts[p].question)));
    }
  });
});

describe("vehicles and roads from the owner's inspiration photos (owner, 2026-12-17)", () => {
  const ARROW_TONES = ["force", "weight", "contact", "vel", "acc", "ask"];
  it("2002: a sports car and a police motorcycle in a strong paint that is never an arrow's color", async () => {
    const sc = await load("bagrut-2002-q1"), m = sc.base.formula();
    for (let p = 0; p < sc.parts!.length; p++) {
      const f = sc.frame(m, 1, p), car = byId(f, "car") as Extract<Item, { kind: "vehicle" }>, moto = byId(f, "moto") as Extract<Item, { kind: "vehicle" }>;
      expect([car.look, moto.look]).toEqual(["sportscar", "policebike"]);
      for (const v of [car, moto]) expect(ARROW_TONES, `${v.id} paint`).not.toContain(v.tone);
    }
  });

  it("approved for every scene (owner, 2026-12-20): 2008, 2015 and 2016 in the new look, each paint never an arrow's color", async () => {
    const want: Record<string, Record<string, string>> = {
      "bagrut-2008-q1": { car: "sportscar", moto: "policebike" },
      "bagrut-2015-q1": { truckA: "truck", truckB: "truck" },
      "bagrut-2016-q1": { toy: "sportscar", toy2: "sportscar" },
    };
    for (const [id, looks] of Object.entries(want)) {
      const sc = await load(id), m = sc.base.formula(), seen = new Set<string>();
      for (let p = 0; p < sc.parts!.length; p++) for (const t of [0.5, 2]) for (const it of sc.frame(m, t, p)) {
        if (it.kind !== "vehicle" || !(it.id in looks)) continue;
        expect(it.look, `${id} ${it.id}`).toBe(looks[it.id]);
        expect(["paint", "paint2"], `${id} ${it.id}`).toContain(it.tone);
        expect(ARROW_TONES).not.toContain(it.tone);
        seen.add(it.id);
      }
      expect([...seen].sort(), id).toEqual(Object.keys(looks).sort());
    }
    // two vehicles that must be told apart get two different paints, and 2015's board legend uses the same ones
    const s15 = await load("bagrut-2015-q1"), m15 = s15.base.formula(), f15 = s15.frame(m15, 1, 0);
    const tA = (byId(f15, "truckA") as { tone: string }).tone, tB = (byId(f15, "truckB") as { tone: string }).tone;
    expect(tA).not.toBe(tB);
    const set15 = s15.setting(m15);
    expect((byId(set15, "rowAL") as Extract<Item, { kind: "label" }>).label.tone).toBe(tA);
    expect((byId(set15, "rowBL") as Extract<Item, { kind: "label" }>).label.tone).toBe(tB);
    // the road scenes are on the forest road, and its scenery is never framed
    const { sceneryIds } = await import("./scenes/_kit");
    for (const id of ["bagrut-2002-q1", "bagrut-2008-q1", "bagrut-2015-q1"]) {
      const sc = await load(id), setting = sc.setting(sc.base.formula());
      expect((byId(setting, "road") as Extract<Item, { kind: "box" }>).look, id).toBe("asphalt");
      expect(sceneryIds(setting).length, id).toBe(3);
      for (const sid of sceneryIds(setting)) expect(sc.unframed, `${id} ${sid}`).toContain(sid);
    }
  });

  it("forest road: medium grey asphalt, scenery only behind the road and never framed", async () => {
    const { forestRoad, sceneryIds } = await import("./scenes/_kit");
    const items = forestRoad("r", 0, 100, -5, 5, 1);
    expect((byId(items, "r") as Extract<Item, { kind: "box" }>).look).toBe("asphalt");
    for (const s of items.filter((i) => i.kind === "scenery") as Extract<Item, { kind: "scenery" }>[]) {
      // the far edge of the road is z = -5: everything stands behind it, nothing between the camera and the bodies
      const near = s.type === "pines" ? s.z1 : s.z;
      expect(near, s.id).toBeLessThan(-5);
    }
    const sc = await load("bagrut-2002-q1"), setting = sc.setting(sc.base.formula());
    for (const id of sceneryIds(setting)) expect(sc.unframed, id).toContain(id);
    expect(sceneryIds(setting).length).toBe(3);
  });
});

describe("3D batch 2: priority 1, 2019 and 2018 (2026-12-20)", () => {
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH2) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const q1 = await import("./scenes/bagrut-2019-q1"), q2 = await import("./scenes/bagrut-2019-q2"), q3 = await import("./scenes/bagrut-2019-q3");
    const q4 = await import("./scenes/bagrut-2019-q4"), q5 = await import("./scenes/bagrut-2019-q5");
    const r1 = await import("./scenes/bagrut-2018-q1"), r2 = await import("./scenes/bagrut-2018-q2"), r4 = await import("./scenes/bagrut-2018-q4");
    const RUN = ["f0", "f0", "f0", "f2", "F0"];
    const WHERE: Record<string, (m: Model, t: number, p: number, k: number) => [string, V3][]> = {
      "bagrut-2019-q1": (m, t, _p, k) => [["ball", [q1.X_BALL * k, (m.state(t).b.x + q1.R_BALL) * k, 0]]],
      "bagrut-2019-q2": (m, t) => [["m1", q2.m1Center(m.state(t).b.x)], ["m2", q2.m2Center(m.state(t).h.y)]],
      "bagrut-2019-q3": (m, t) => { const b = m.state(t).b; return [["person", q3.place(b.x, b.y, 2.84, q3.FLOOR_Y)]]; },
      "bagrut-2019-q4": (m, t) => [["box", q4.boxCenter(m.state(t).b.x)]],
      "bagrut-2019-q5": (m, t) => [["B", [0, q5.EQ_Y + m.state(t).b.x + q5.SB / 2, 0]]],
      "bagrut-2018-q1": (m, t, _p, k) => { const s = m.state(t); return (["a", "b", "c"] as const).map((key) => [`ball${key.toUpperCase()}`, [s[key].x * k, (s[key].y + r1.R_BALL) * k, 0]]); },
      "bagrut-2018-q2": (m, t, p) => { const s = m.state(t); return [["m1", r2.m1Center(s[`${RUN[p]}.b`].x)], ["m2", r2.m2Center(s[`${RUN[p]}.h`].y)]]; },
      "bagrut-2018-q3": (m, t, _p, k) => { const b = m.state(t).b; return [["skier", [b.x * k, b.y * k, 0]]]; },
      "bagrut-2018-q4": (m, t, p) => { const s = m.state(t); return p === 0 ? [["block", [s["hit:b"].x, r4.YP - 0.6, 0]]] : [["block", [s["swing:b"].x, r4.YP - 0.6 + s["swing:b"].y, 0]]]; },
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, want] of where(m, t, p, sc.k)) {
            const got = at(items, body);
            expect(got, `${id} part ${p}: ${body}`).toBeDefined();
            want.forEach((v, j) => close(got![j], v, 1e-9));
          }
        }
      }
    }
  });

  it("the stops, tops, landings and turning points are the question's numbers", async () => {
    const ev = async (id: string) => { const sc = await load(id); return { sc, m: sc.base.formula() }; };
    // 2019 q1: the top (B) 45 m at 1 s, C at 3 s (25 m), the ground at 4 s
    { const { m } = await ev("bagrut-2019-q1"); close(m.events.turn0, 1, 1e-6); close(m.state(1).b.x, 45, 1e-6); close(m.state(3).b.x, 25, 1e-6); close(m.events.D, 4, 1e-6); close(m.state(4).b.x, 0, 1e-6); }
    // 2019 q4: the wind stops the box 3 m past B, and it comes back to A at 5 m/s
    { const { m } = await ev("bagrut-2019-q4"); close(m.values.BC, 3, 1e-9); close(m.values.vA, 5, 1e-6); }
    // 2018 q1: A lands at 4 s, C at √20 s, B at 5 s, every one exactly on the ground
    { const { sc, m } = await ev("bagrut-2018-q1"); close(m.events.landA, 4, 1e-6); close(m.events.landC, Math.sqrt(20), 1e-6); close(m.events.landB, 5, 1e-6);
      const r1 = await import("./scenes/bagrut-2018-q1");
      const f = sc.frame(m, 5, 0); for (const L of ["A", "B", "C"]) close(at(f, `ball${L}`)![1], r1.R_BALL * sc.k, 1e-6); }
    // 2018 q3: E is the lowest point, 32 m high, at 23.66 m/s; the skier's feet are there
    { const { sc, m } = await ev("bagrut-2018-q3"); close(m.state(m.events.E).b.y, 32, 1e-3); close(m.values["v@E"], Math.sqrt(2 * 10 * 28), 1e-3);
      close(at(sc.frame(m, m.events.E, 4), "skier")![1], 32 * sc.k, 1e-3); }
    // 2018 q4: the block with the bullet leaves A at 0.512 m/s and swings up to (almost) 12° at B
    { const { m } = await ev("bagrut-2018-q4"); const V = Math.sqrt(2 * 10 * 0.6 * (1 - Math.cos((12 * Math.PI) / 180))); close(m.values["hit:vb"], V, 1e-9);
      const b = m.state(m.events["swing:end"])["swing:b"]; close(Math.atan2(b.x, 0.6 - b.y), 0.995 * (12 * Math.PI) / 180, 1e-4); }
  });

  it("parts that ask to draw the force diagram show no force; parts that ask a size keep its arrow at a fixed length", async () => {
    // 2019 q3 א and 2018 q2 א ask for the force diagram; 2018 q3 א asks which diagram is right: no force arrow there
    for (const [id, p] of [["bagrut-2019-q3", 0], ["bagrut-2018-q2", 0], ["bagrut-2018-q3", 0]] as const) {
      const sc = await load(id), m = sc.base.formula(), [a, b] = window(sc, m, p);
      for (const t of samples(a, b, 20)) expect(arrows(sc.frame(m, t, p)).filter((x) => x.per === "force" || ["weight", "contact", "force"].includes(x.tone)).map((x) => x.id), `${id} ${p}`).toEqual([]);
    }
    // the asked speeds (2018 q3 at E, 2018 q4 the bullet, 2019 q6 in the orbit): never in proportion
    for (const [id, ids] of [["bagrut-2018-q3", ["v"]], ["bagrut-2018-q4", ["v", "vb"]], ["bagrut-2019-q6", ["V"]]] as const) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if ((ids as readonly string[]).includes(x.id)) { expect(x.fixed, `${id} ${p} ${x.id}`).toBe(true); expect(x.per).toBeUndefined(); }
      }
    }
  });

  it("every part opens on the fixed whole-case picture (2019 q6 ד–ה: the question's own Earth–Moon sketch, from above)", async () => {
    for (const id of BATCH2) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(partCamera(sc, p).mode, `${id} part ${p}`).toBe(id === "bagrut-2019-q6" && p >= 4 ? "fixed" : "fit");
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("every part marks what it asks in orange; one '+' per scene; no ring around a single body", async () => {
    for (const id of BATCH2) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 20)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => (i.kind === "label" || i.kind === "arrow") && i.label && "tex" in i.label && i.label.tex === "+").length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
      }
    }
  });

  it("graph sketches: the note exactly on the parts that ask to sketch a graph; side graphs print only the question's numbers", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const id of BATCH2) {
      const sc = await load(id), nums = new Set([...numbersIn(questionText(id)), ...(sc.allowNumbers ?? [])]);
      sc.parts!.forEach((q, p) => expect(q.note === SKETCH_NOTE, `${id} ${p}`).toBe(/שרטטו.*גרף/.test(files[id].parts[p].question)));
      for (const part of sc.parts!) {
        const g = part.panel?.graph;
        if (!g) continue;
        for (const v of [...(g.x.ticks ?? []), ...(g.y.ticks ?? [])]) expect(nums.has(String(v)) || nums.has(String(Math.abs(v))), `${id}: ${v}`).toBe(true);
      }
    }
  });
});

describe("owner's rules of 2026-12-21 (every scene from batch 2 on)", () => {
  it("only the arrows a part is about: dropped velocities never appear in those parts", async () => {
    const DROPPED: Record<string, Record<number, string[]>> = {
      "bagrut-2019-q1": { 2: ["v"] },
      "bagrut-2019-q3": { 0: ["v"], 1: ["v"], 2: ["v"], 3: ["v"], 4: ["v"] },
      "bagrut-2019-q5": { 4: ["v"], 5: ["v"], 6: ["v"], 7: ["v"] },
      "bagrut-2018-q2": { 0: ["v1", "v2"], 1: ["v1", "v2"] },
      "bagrut-2018-q3": { 0: ["v"], 1: ["v"], 2: ["v"], 4: ["v"] },
    };
    for (const [id, drop] of Object.entries(DROPPED)) {
      const sc = await load(id), m = sc.base.formula();
      for (const [p, ids] of Object.entries(drop)) {
        const [a, b] = partWindow(sc, m, Number(p));
        for (let i = 0; i <= 20; i++) {
          const items = sc.frame(m, a + ((b - a) * i) / 20, Number(p));
          for (const x of ids) expect(byId(items, x), `${id} ${p} ${x}`).toBeUndefined();
        }
        // and the legend does not name a velocity there
        expect((sc.parts![Number(p)].panel?.legend ?? []).some((l) => l.tone === "vel"), `${id} ${p} legend`).toBe(false);
      }
    }
  });

  it("2018 q3: the ice skater on an ice track, and a faint circle only around the dip's circle in ב1 and ב2", async () => {
    const sc = await load("bagrut-2018-q3"), m = sc.base.formula();
    const run = sc.setting!(m).find((x) => x.id === "run") as unknown as { look?: string };
    expect(run.look).toBe("ice");
    const skier = byId(sc.frame(m, 0.5, 3), "skier") as unknown as { character?: string };
    expect(skier.character).toBe("skater");
    sc.parts!.forEach((q, p) => expect(!!q.circle, `part ${p}`).toBe(p === 1 || p === 2));
    const c = sc.parts![1].circle!;
    expect(c.r).toBeCloseTo(60 * sc.k, 9);
  });

  it("a graph after a correct answer only where it helps (2018 q2 ג–ה, 2019 q2 א–ב, 2019 q6 ה), through the table's points", async () => {
    const WITH: Record<string, number[]> = { "bagrut-2018-q2": [2, 3, 4], "bagrut-2019-q2": [0, 1], "bagrut-2019-q6": [5] };
    for (const id of BATCH2) {
      const sc = await load(id);
      sc.parts!.forEach((q, p) => expect(!!q.afterGraph, `${id} ${p}`).toBe((WITH[id] ?? []).includes(p)));
    }
    const g = (await load("bagrut-2018-q2")).parts![4].afterGraph!;
    const trend = g.lines.find((l) => !l.dots)!;
    expect(trend.pts[0][1]).toBeCloseTo(0, 9); // the line meets the F axis: the force of ה
  });

  it("data tables sit in one table row set (never wrapped text); the axis color is picked against the background", async () => {
    for (const id of ["bagrut-2018-q2", "bagrut-2019-q2"]) {
      const sc = await load(id);
      expect(sc.parts![0].panel!.given.some((r) => r.table && r.table.rows.length === 2), id).toBe(true);
    }
    const { pickAxisColor, contrast } = await import("./math");
    const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
    for (const bg of ["#ffffff", "#000000", "#7d8f6a", "#2f5d4a", "#eef6f1", "#87b8de"]) {
      const c = pickAxisColor(rgb(bg));
      expect(contrast(rgb(c), rgb(bg)), bg).toBeGreaterThanOrEqual(2.5);
    }
  });
});

describe("3D batch 3: priority 1, 2026 and 2025 (2026-12-22)", () => {
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH3) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const q1 = await import("./scenes/bagrut-2026-q1"), q2 = await import("./scenes/bagrut-2026-q2"), q3 = await import("./scenes/bagrut-2026-q3");
    const q4 = await import("./scenes/bagrut-2026-q4"), q5 = await import("./scenes/bagrut-2026-q5");
    const r1 = await import("./scenes/bagrut-2025-q1"), r2 = await import("./scenes/bagrut-2025-q2"), r3 = await import("./scenes/bagrut-2025-q3"), r4 = await import("./scenes/bagrut-2025-q4");
    const RUN3 = ["t", "t", "f", "l", "l", "f"], RUN4 = ["e1", "e2", "e2", "e3", "e4"], SHOWS = [["a"], ["a"], ["a"], ["b"], ["a", "b"]];
    type SB = { x: number; y: number; vx: number; vy: number; s?: number };
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2026-q1": (m, t) => [["ball", [0, m.state(t).b.y + q1.R_BALL, 0]]],
      "bagrut-2026-q2": (m, t) => [["m1", q2.m1Center(m.state(t).b1.y)], ["m2", q2.m2Center(m.state(t).b2.y)]],
      "bagrut-2026-q3": (m, t, p) => { const b = m.state(t)[`${RUN3[p]}:b`] as SB; return [["body", RUN3[p] === "f" ? q3.inFlight(b.x, b.y) : q3.onTrack(b.x, b.y, b.s!, RUN3[p] === "l" ? "low" : "main")]]; },
      "bagrut-2026-q4": (m, t, p) => [["block", q4.blockCenter(m.state(t)[`${RUN4[p]}.b`].x)]],
      "bagrut-2026-q5": (m, t, p) => (p >= 2 ? [["M", q5.circleAt(m.state(t)["s:b"].x, m.state(t)["s:b"].y)]] : []),
      "bagrut-2025-q1": (m, t, p) => SHOWS[p].map((key) => { const b = m.state(t)[`${key}.b`]; return [`jav${key}`, r1.javelinCenter(b.x, b.y, b.vx, b.vy)] as [string, V3]; }),
      "bagrut-2025-q2": (m, t, p) => (p >= 4 ? [["block", r2.blockCenter(m.state(t).b.x)]] : []),
      "bagrut-2025-q3": (m, t) => [["ball", r3.ballAt(m.state(t).b.x, m.state(t).b.y)]],
      "bagrut-2025-q4": (m, t, p) => { const s = m.state(t), Y = r4.HGT / 2;
        return p <= 2 ? [["A", [s["s:A"].x, Y, 0]], ["B", [s["s:B"].x, Y, 0]]] : [["B", [s["c:a"].x, Y, 0]], ["C", [s["c:b"].x + r4.BUMP / 2, Y, 0]]]; },
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, want] of where(m, t, p)) {
            const got = at(items, body);
            expect(got, `${id} part ${p}: ${body}`).toBeDefined();
            want.forEach((v, j) => close(got![j], v, 1e-9));
          }
        }
      }
    }
  });

  it("the tops, stops, landings and distances are the question's numbers", async () => {
    const ev = async (id: string) => { const sc = await load(id); return { sc, m: sc.base.formula() }; };
    // 2026 q1: the ball leaves the table at the trend line's speed, and the peak is between the table's 0.45 readings
    { const { m } = await ev("bagrut-2026-q1"); close(m.state(0).b.y, 0, 1e-9); expect(m.values.yTop).toBeGreaterThan(0.45); expect(m.values.yTop).toBeLessThan(0.47); }
    // 2026 q2: m1 goes down 1 m in the first second; the masses are 1.5 : 1
    { const { m } = await ev("bagrut-2026-q2"); close(m.state(0).b1.y - m.state(1).b1.y, 1, 1e-9); close(m.values.ratio, 1.5, 1e-9); }
    // 2026 q3: released from H = 1.1 m, it leaves E at 4 m/s, and lands at 4.69 m/s, 47° below the horizon
    { const { m } = await ev("bagrut-2026-q3"); close(m.state(0)["t:b"].y, 1.1, 1e-6); close(m.values["t:vEnd"], 4, 1e-6); close(m.values["f:vImp"], Math.sqrt(22), 1e-6); close(m.state(m.events["f:land"])["f:b"].y, 0, 1e-6); }
    // 2026 q4: the block stops at h = 0.8 m (first test) and at h1 = 0.64 m (second test)
    { const { m } = await ev("bagrut-2026-q4"); close(m.values["e1.h"], 0.8, 1e-9); close(m.values["e2.h1"], 0.64, 1e-9); close(m.values["e3.vA1"], 4, 1e-9); }
    // 2025 q1: the javelin lands at 42° below the horizon, L away, at 74 km/h horizontally
    { const { m } = await ev("bagrut-2025-q1"); const b = m.state(m.events["a.land"])["a.b"]; close(Math.atan2(-b.vy, b.vx), (42 * Math.PI) / 180, 1e-6); close(b.vx, 74 / 3.6, 1e-9); close(b.y, 0, 1e-6); close(m.values["b.L"], m.values["a.L"], 1e-9); }
    // 2025 q2: h = 0.3 m at 22°: the block reaches the floor at the bottom
    { const { sc, m } = await ev("bagrut-2025-q2"); const r2 = await import("./scenes/bagrut-2025-q2"); const c = at(sc.frame(m, m.events.bottom, 4), "block")!; close(c[1] - (r2.SIZE / 2) * Math.cos((22 * Math.PI) / 180), 0, 1e-6); }
    // 2025 q3: the ball goes around at the height of string B, 0.3 m under A, on a radius 0.3·tan 37°
    { const { sc, m } = await ev("bagrut-2025-q3"); const r3 = await import("./scenes/bagrut-2025-q3"); const c = at(sc.frame(m, 0.2, 1), "ball")!; close(c[1], r3.TOP - 0.3, 1e-9); close(Math.hypot(c[0], c[2]), 0.3 * Math.tan((37 * Math.PI) / 180), 1e-6); }
    // 2025 q4: A stops; B leaves at 0.9 m/s; after the hit B comes back at half that, and C leaves
    { const { m } = await ev("bagrut-2025-q4"); close(m.state(m.events["s:apart"])["s:A"].vx, 0, 1e-9); close(m.values["s:uB"], 0.9, 1e-9); close(m.values["c:va"], -0.45, 1e-6); }
  });

  it("parts that ask to draw the forces show no force; asked speeds and forces keep a fixed length in every part", async () => {
    // 2026 q2 א, 2026 q3 ד1, 2025 q2 א and 2025 q3 א ask for the force diagram
    for (const [id, p] of [["bagrut-2026-q2", 0], ["bagrut-2026-q3", 3], ["bagrut-2025-q2", 0], ["bagrut-2025-q3", 0]] as const) {
      const sc = await load(id), m = sc.base.formula(), [a, b] = window(sc, m, p);
      for (const t of samples(a, b, 20)) expect(arrows(sc.frame(m, t, p)).filter((x) => x.per === "force" || ["weight", "contact", "force"].includes(x.tone)).map((x) => x.id), `${id} ${p}`).toEqual([]);
    }
    const FIXED: [string, string[]][] = [["bagrut-2026-q1", ["v"]], ["bagrut-2026-q3", ["v"]], ["bagrut-2026-q4", ["v", "f", "F"]], ["bagrut-2026-q5", ["u", "T"]],
      ["bagrut-2025-q2", ["v"]], ["bagrut-2025-q3", ["v", "TA"]], ["bagrut-2025-q4", ["vB", "vC"]]];
    for (const [id, ids] of FIXED) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (ids.includes(x.id)) { expect(x.fixed, `${id} ${p} ${x.id}`).toBe(true); expect(x.per).toBeUndefined(); }
      }
    }
  });

  it("every part opens on the fixed whole-case picture, with no follow camera; 2026 q5 from above", async () => {
    for (const id of BATCH3) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(partCamera(sc, p).mode, `${id} part ${p}`).toBe("fit");
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
      expect(!!sc.plan, id).toBe(["bagrut-2026-q5", "bagrut-2020-q3"].includes(id));
    }
  });

  it("every part marks what it asks in orange; one '+' per scene; no ring around a body", async () => {
    for (const id of BATCH3) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 20)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => (i.kind === "label" || i.kind === "arrow") && i.label && "tex" in i.label && i.label.tex === "+").length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
      }
    }
  });

  it("sketch notes exactly on sketch parts; a graph after a correct answer only in 2026 q1 ד2; the faint circle only around a circular path", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    const CIRCLE: Record<string, number[]> = { "bagrut-2026-q3": [1, 3, 4] };
    for (const id of BATCH3) {
      const sc = await load(id);
      sc.parts!.forEach((q, p) => {
        expect(q.note === SKETCH_NOTE, `${id} ${p} sketch`).toBe(/[סש]רטטו.*(גרף|דיאגרמ)/.test(files[id].parts[p].question));
        expect(!!q.afterGraph, `${id} ${p} graph`).toBe(id === "bagrut-2026-q1" && (p === 2 || p === 4));
        expect(!!q.circle, `${id} ${p} circle`).toBe((CIRCLE[id] ?? []).includes(p));
      });
    }
  });

  it("2026 q2: no velocity where the part is about the forces or the expressions", async () => {
    const sc = await load("bagrut-2026-q2"), m = sc.base.formula();
    for (const p of [0, 1, 2]) {
      const [a, b] = window(sc, m, p);
      for (const t of samples(a, b, 15)) for (const x of ["v1", "v2"]) expect(byId(sc.frame(m, t, p), x), `${p} ${x}`).toBeUndefined();
    }
  });
});

describe("owner's notes on 2026 q1 (2026-12-22)", () => {
  it("the ruler reads the ball's center: the highest photograph sits on 0.45 m, clearly under the 0.5 m mark", async () => {
    const sc = await load("bagrut-2026-q1"), { R_BALL } = await import("./scenes/bagrut-2026-q1");
    const m = sc.base.formula(), set = sc.setting(m), all = sc.frame(m, 0.4, 1);
    const tick = (y: number) => (byId(set, `tick${Math.round(y * 20)}`) as Extract<Item, { kind: "line" }>).pts[0][1];
    const shots = all.filter((i) => i.kind === "sphere" && i.id.startsWith("shot")) as Extract<Item, { kind: "sphere" }>[];
    const top = Math.max(...shots.map((s) => s.at[1]));
    close(top, tick(0.45), 1e-12);
    expect(top + R_BALL).toBeLessThan(tick(0.5));
    close(tick(0), R_BALL, 1e-12);
    // the moving ball's center reads the model's height on the ruler at every moment
    for (const t of [0, 0.1, 0.2, 0.3]) close((byId(sc.frame(m, t, 1), "ball") as Extract<Item, { kind: "sphere" }>).at[1], m.state(t).b.y + tick(0), 1e-12);
  });
  it("the story's students are in the lab, outside the fixed picture's fit", async () => {
    const sc = await load("bagrut-2026-q1"), set = sc.setting(sc.base.formula());
    const actors = set.filter((i) => i.kind === "actor");
    expect(actors.length).toBe(2);
    for (const a of actors) expect(sc.unframed).toContain(a.id);
  });
  it("ג: empty axes to sketch on and the answer only after a correct answer; ה: the question's four graphs, no numbers", async () => {
    const sc = await load("bagrut-2026-q1");
    expect(sc.parts![2].panel!.drawOn!.lines.length).toBe(0);
    expect(sc.parts![2].afterGraph).toBeDefined();
    const g = sc.parts![5].panel!.graphs!;
    expect(g.length).toBe(4);
    for (const x of g) expect([...(x.x.ticks ?? []), ...(x.y.ticks ?? [])].length).toBe(0);
  });
});

describe("owner's notes on 2026 q3 (2026-12-22)", () => {
  it("ב shows the question's four direction pictures; ג draws the flight path dashed, from the model, E to the floor", async () => {
    const sc = await load("bagrut-2026-q3"), m = sc.base.formula();
    expect(sc.parts![1].panel!.picks!.map((p) => p.arrow!.deg)).toEqual([-90, -135, -110, 170]);
    const T = m.events["f:land"], f = sc.frame(m, T, 2), path = byId(f, "flightPath") as Extract<Item, { kind: "line" }>;
    expect(path.dashed).toBe(true);
    const body0 = byId(sc.frame(m, 0, 2), "body") as Extract<Item, { kind: "sphere" }>, body1 = byId(f, "body") as Extract<Item, { kind: "sphere" }>;
    for (const [a, b] of [[path.pts[0], body0.at], [path.pts[path.pts.length - 1], body1.at]]) for (let i = 0; i < 3; i++) close(a[i], b[i], 1e-9);
  });
});

describe("owner's notes on 2026 q3, part ג and א (2026-12-22)", () => {
  it("ג: at the floor the velocity arrow stays, in the model's direction of impact; א plays 3 times slower than 2D", async () => {
    const sc = await load("bagrut-2026-q3"), m = sc.base.formula(), T = m.events["f:land"];
    const arrow = sc.frame(m, T + 0.05, 2).find((i) => i.kind === "arrow") as Extract<Item, { kind: "arrow" }>;
    expect(arrow).toBeDefined();
    const v = m.state(T - 1e-6)["f:b"], sp = Math.hypot(v.vx, v.vy);
    const L = Math.hypot(arrow.vec[0], arrow.vec[1]);
    close(arrow.vec[0] / L, v.vx / sp, 1e-6);
    close(arrow.vec[1] / L, v.vy / sp, 1e-6);
    expect(arrow.fixed).toBe(true);
    expect(v.vy).toBeLessThan(0);
    expect(sc.parts![0].pace).toBe(6);
  });
});

describe("3D batch 4: priority 1, 2025, 2018, 2017 and 2016 (2026-12-22)", () => {
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH4) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const q5 = await import("./scenes/bagrut-2025-q5"), r5 = await import("./scenes/bagrut-2018-q5"), q1 = await import("./scenes/bagrut-2017-q1");
    const q2 = await import("./scenes/bagrut-2017-q2"), q3 = await import("./scenes/bagrut-2017-q3"), q7 = await import("./scenes/bagrut-2017-q7");
    const q8 = await import("./scenes/bagrut-2017-q8"), d2 = await import("./scenes/bagrut-2016-q2");
    const P6 = (x: number, y: number): V3 => [x * 1e-6, 0, -y * 1e-6];
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2025-q5": (m, t, p) => [["body", q5.blockAt(m.state(t)[p <= 4 ? "e1:b" : "e2:b"].x)]],
      "bagrut-2025-q6": (m, t, p) => { const b = m.state(t)[p <= 1 ? "e:b" : "c:b"]; return [["sat", P6(b.x, b.y)]]; },
      "bagrut-2018-q5": (m, t) => [["cart", r5.cartAt(m.state(t).b.x)]],
      "bagrut-2018-q6": (m, t, p) => (p === 0 || p === 5 ? [] : [["sat", P6(m.state(t).b.x, m.state(t).b.y)]]),
      "bagrut-2017-q1": (m, t) => [["ball", q1.ballAt(m.state(t).b.x, m.state(t).b.y)]],
      "bagrut-2017-q2": (m, t, p) => { const b = m.state(t)[p === 2 ? "six.b" : "fill.b"]; return [["box", q2.boxAt(b.x)], ["basket", q2.basketAt(b.x)]]; },
      "bagrut-2017-q3": (m, t) => [["A", q3.crateA(m.state(t).a.x)], ["B", q3.crateB(m.state(t).b.x)]],
      "bagrut-2017-q7": (m, t) => [["cart", q7.cartAt(m.state(t).b.x)]],
      "bagrut-2017-q8": (m, t) => [["ship", q8.shipAt(m.state(t).b.y)]],
      "bagrut-2016-q2": (m, t, p) => (p < 3 ? ["h1", "h2", "h3"] : ["d2", "d4", "d6"]).flatMap((key, i): [string, V3][] => {
        const s = m.state(Math.min(t, m.events[`${key}.floor`]));
        return [[`A${i}`, d2.basketA(i, s[`${key}.A`].y)], [`B${i}`, d2.basketB(i, s[`${key}.B`].y)]];
      }),
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, want] of where(m, t, p)) {
            const got = at(items, body);
            expect(got, `${id} part ${p}: ${body}`).toBeDefined();
            want.forEach((v, j) => close(got![j], v, 1e-9));
          }
        }
      }
    }
  });

  it("the turning points, landings and orbits are the question's numbers", async () => {
    const ev = async (id: string) => { const sc = await load(id); return { sc, m: sc.base.formula() }; };
    // 2018 q5: let go at B1 (ruler 0 cm), stops at B2 (40 cm) after 1 s, passes C (36.1 cm) at 0.8 s
    { const { m } = await ev("bagrut-2018-q5"); const r5 = await import("./scenes/bagrut-2018-q5"); const cm = (t: number) => (r5.cartAt(m.state(t).b.x)[0] - 0.4) * 100;
      close(cm(0), 0, 1e-9); close(cm(1), 40, 1e-6); close(cm(0.8), 36.1, 0.1); }
    // 2017 q7: let go 10 cm from O at A; first passes O after a quarter period (0.314 s)
    { const { m } = await ev("bagrut-2017-q7"); close(m.state(0).b.x, 0.1, 1e-12); close(m.events.eq1, (Math.PI / 2) * Math.sqrt(1.2 / 30), 1e-9); }
    // 2025 q5: released at 60 cm (to the left); experiment 2 from x = 0
    { const { m } = await ev("bagrut-2025-q5"); close(m.state(0)["e1:b"].x, 0.6, 1e-12); close(m.state(0)["e2:b"].x, 0, 1e-12); }
    // 2025 q6: A is 2,515 km and B 354 km above the 6.37·10⁶ m Earth
    { const { m } = await ev("bagrut-2025-q6"); const b = m.state(m.events["e:apo"])["e:b"]; close(Math.hypot(b.x, b.y), 6.37e6 + 2.515e6, 2e3); const q = m.state(m.events["e:peri"])["e:b"]; close(Math.hypot(q.x, q.y), 6.37e6 + 0.354e6, 2e3); }
    // 2017 q1: the ball crosses the goal line 11 m away under the 2.44 m crossbar
    { const { m } = await ev("bagrut-2017-q1"); const b = m.state(m.events.goalLine).b; close(b.x, 11, 1e-6); expect(b.y).toBeLessThan(2.44); }
    // 2017 q3: after the push A moves at 2 m/s to the left and B at 6 m/s to the right
    { const { m } = await ev("bagrut-2017-q3"); close(m.state(0.2).a.vx, -2, 1e-6); close(m.state(0.2).b.vx, 6, 1e-6); }
    // 2017 q2: the box starts to slide at W = 4 N (μs·M·g)
    { const { m } = await ev("bagrut-2017-q2"); close(m.state(m.events["fill.slip"])["fill.w"].x, 4, 1e-6); }
    // 2016 q2: basket A starts at 0.5, 1 and 1.5 m and lands on the floor
    { const { m } = await ev("bagrut-2016-q2"); [0.5, 1, 1.5].forEach((h, i) => { close(m.state(0)[`h${i + 1}.A`].y, h, 1e-12); close(m.state(m.events[`h${i + 1}.floor`])[`h${i + 1}.A`].y, 0, 1e-6); }); }
  });

  it("parts that ask to draw the forces, or about a direction or a net force, show none; asked speeds keep a fixed length", async () => {
    const NONE: [string, number][] = [["bagrut-2018-q5", 3], ["bagrut-2018-q5", 4], ["bagrut-2018-q5", 5], ["bagrut-2016-q2", 3], ["bagrut-2017-q7", 2], ["bagrut-2017-q1", 1], ["bagrut-2017-q1", 2]];
    for (const [id, p] of NONE) {
      const sc = await load(id), m = sc.base.formula(), [a, b] = window(sc, m, p);
      for (const t of samples(a, b, 20)) expect(arrows(sc.frame(m, t, p)).map((x) => x.id), `${id} ${p}`).toEqual([]);
    }
    const FIXED: [string, string[]][] = [["bagrut-2025-q5", ["v"]], ["bagrut-2025-q6", ["v"]], ["bagrut-2018-q5", ["v"]], ["bagrut-2018-q6", ["v", "a"]],
      ["bagrut-2017-q3", ["uA", "uB"]], ["bagrut-2017-q7", ["v"]], ["bagrut-2017-q8", ["v", "F1", "F2"]]];
    for (const [id, ids] of FIXED) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (ids.includes(x.id) && !(id === "bagrut-2025-q6" && p >= 2)) { expect(x.fixed, `${id} ${p} ${x.id}`).toBe(true); expect(x.per).toBeUndefined(); }
      }
    }
    // 2017 q8 א asks where O is: O is marked only after it
    { const sc = await load("bagrut-2017-q8"), m = sc.base.formula(); expect(byId(sc.frame(m, 0.5, 0), "O")).toBeUndefined(); expect(byId(sc.frame(m, 0.5, 1), "O")).toBeDefined(); }
  });

  it("every part opens on the fixed whole-case picture, with no follow camera", async () => {
    for (const id of BATCH4) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(partCamera(sc, p).mode, `${id} part ${p}`).toBe("fit");
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("every part marks what it asks in orange; one '+' per scene; no ring around a body; sketch notes exactly on sketch parts", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const id of BATCH4) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 20)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => (i.kind === "label" || i.kind === "arrow") && i.label && "tex" in i.label && i.label.tex === "+").length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
        expect(sc.parts![p].note === SKETCH_NOTE, `${id} ${p} sketch`).toBe(/[סש]רטטו.*(גרף|דיאגרמ)/.test(files[id].parts[p].question));
      }
    }
  });
});


describe("3D batch 5: priority 1, 2024, 2016 and 2015 (2026-12-24)", () => {
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH5) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const q1 = await import("./scenes/bagrut-2024-q1"), q2 = await import("./scenes/bagrut-2024-q2"), q3 = await import("./scenes/bagrut-2024-q3");
    const q4 = await import("./scenes/bagrut-2024-q4"), q5 = await import("./scenes/bagrut-2024-q5"), d3 = await import("./scenes/bagrut-2016-q3");
    const d4 = await import("./scenes/bagrut-2016-q4"), d5 = await import("./scenes/bagrut-2016-q5"), f2 = await import("./scenes/bagrut-2015-q2");
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2024-q1": (m, t) => [["carA", q1.carA(m.state(t).a.x)], ["carB", q1.carB(m.state(t).b.x)]],
      "bagrut-2024-q2": (m, t, p) => [["crate", q2.crateAt(m.state(t)[p === 6 ? "b.b" : "a.b"].x)]],
      "bagrut-2024-q3": (m, t) => [["ball", q3.ballAt(m.state(t).b.x, m.state(t).b.y)]],
      "bagrut-2024-q4": (m, t) => [["A", q4.boxA(m.state(t).a.x)], ["B", q4.boxB(m.state(t).b.x)]],
      "bagrut-2024-q5": (m, t) => [["crate", q5.crateAt(m.state(t).b.x)]],
      "bagrut-2016-q3": (m, t, p) => { const arc = p <= 2 || p === 4, b = m.state(t)[arc ? "arc:b" : "floor:b"]; return [["block", d3.blockAt(b.x, b.y, arc).at]]; },
      "bagrut-2016-q4": (m, t, p) => {
        const s = m.state(t), dx = p === 4 ? -d4.APART : 0, aside = (v: V3, d: number): V3 => [v[0] + d, v[1], v[2]];
        if (p === 5) return [["m", d4.boxM(s["swap.a"].x)], ["oldM", d4.boxBig(s["swap.b"].x)], ["M", d4.boxBig(s["swap.b"].x)]];
        const z = m.state(d4.afterTime(m.events.sep, t));
        return [["m", aside(d4.boxM(s.a.x), dx)], ["M", aside(d4.boxBig(s.b.x), dx)], ...(p === 4 ? [["m2", aside(d4.boxM(z.a.x), d4.APART)], ["M2", aside(d4.boxBig(z.b.x), d4.APART)]] as [string, V3][] : [])];
      },
      "bagrut-2016-q5": (m, t) => [["shuttle", [m.state(t).b.x * 1e-6, 0, -m.state(t).b.y * 1e-6]]],
      "bagrut-2015-q2": (m, t) => [0, 1, 2, 3, 4].map((i): [string, V3] => [`b${i}`, f2.blockAt(m.state(t)[`m${i}.b`].x, i)]),
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, want] of where(m, t, p)) {
            const got = at(items, body);
            expect(got, `${id} part ${p}: ${body}`).toBeDefined();
            want.forEach((v, j) => close(got![j], v, 1e-9));
          }
        }
      }
    }
  });

  it("the stops, contacts, circles and readings are the question's numbers", async () => {
    const ev = async (id: string) => { const sc = await load(id); return { sc, m: sc.base.formula() }; };
    // 2024 q1: at 10 s A is at 100 m and B at 40 m, both at 8 m/s; both stop at the bus stop (180 m), A at 30 s, B at 45 s
    { const { m } = await ev("bagrut-2024-q1"); const s = m.state(10); close(s.a.x, 100, 1e-6); close(s.b.x, 40, 1e-6); close(s.a.vx, 8, 1e-6); close(s.b.vx, 8, 1e-6);
      close(m.state(m.events.stopA).a.x, 180, 1e-6); close(m.events.stopA, 30, 1e-6); close(m.state(m.events.stopB).b.x, 180, 1e-6); close(m.events.stopB, 45, 1e-6); }
    // 2024 q2: the string's end goes down exactly as far as the crate moves; F = 1.5 N leaves the crate at rest
    { const { sc, m } = await ev("bagrut-2024-q2"); const q2 = await import("./scenes/bagrut-2024-q2"); const T = window(sc, m, 1)[1], x = m.state(T)["a.b"].x;
      close(q2.endAt(0)[1] - q2.endAt(x)[1], x, 1e-12); close(x, 0.3, 1e-6); close(m.state(1)["b.b"].x, 0, 1e-12); }
    // 2024 q3: the circle is 3.5 m around the axis, the string 1 m from A at 30° to the vertical
    { const { sc, m } = await ev("bagrut-2024-q3"); for (const t of [0, 1, 2.5]) { const b = m.state(t).b; close(Math.hypot(b.x, b.y), 3.5, 1e-9);
        const f = sc.frame(m, t, 1), s = byId(f, "string") as Extract<Item, { kind: "line" }>, [A, C] = s.pts;
        close(Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]), 1, 1e-9); close(Math.atan2(Math.hypot(A[0] - C[0], A[2] - C[2]), A[1] - C[1]), Math.PI / 6, 1e-9); } }
    // 2024 q4: they touch at 5 ms and part at 10 ms; A at 1 m/s and B at 5.5 m/s after
    { const { m } = await ev("bagrut-2024-q4"); close(m.events.touch, 5e-3, 1e-7); close(m.events.apart, 10e-3, 1e-7); close(m.state(0.012).a.vx, 1, 1e-6); close(m.state(0.012).b.vx, 5.5, 1e-6); }
    // 2024 q5: F stops at A (5 m), the crate stops at B (8.75 m)
    { const { m } = await ev("bagrut-2024-q5"); close(m.state(m.events.A).b.x, 5, 1e-6); close(m.state(m.events.B).b.x, 8.75, 1e-6); }
    // 2016 q3: released at A (level with the center), stops at D, 2R after C
    { const { m } = await ev("bagrut-2016-q3"); close(m.state(0)["arc:b"].y, 1, 1e-9); close(m.state(m.events["floor:stop"])["floor:b"].x, 2, 1e-9); }
    // 2016 q4: they touch at 1 ms and part at 3 ms, as in the question's graph; m back at 1.2 m/s, M on at 0.8 m/s
    { const { m } = await ev("bagrut-2016-q4"); close(m.events.hit, 1e-3, 1e-9); close(m.events.sep, 3e-3, 1e-9); close(m.state(3.4e-3).a.vx, -1.2, 1e-9); close(m.state(3.4e-3).b.vx, 0.8, 1e-9); }
    // 2016 q5: the rover drives at V = 1.25·10⁴ m/s on the rim (the planet's radius), and stands still in א
    { const d5 = await import("./scenes/bagrut-2016-q5"); const R = 1.5318627450980391e7; close((d5.roverAngle(10, true) - d5.roverAngle(0, true)) * R / 10, 1.25e4, 1e-6); close(d5.roverAngle(10, false), Math.PI / 2, 1e-12); }
    // 2015 q2: every run starts 4 m up the slope, from rest, at the table's accelerations
    { const { m } = await ev("bagrut-2015-q2"); [2.5, 2.0, 1.6, 1.1, 0.6].forEach((a, i) => { close(m.state(0)[`m${i}.b`].x, 4, 1e-12); expect(Math.abs(-m.state(1.2)[`m${i}.b`].vx / 1.2 - a)).toBeLessThan(0.15); }); }
    // 2015 q3: the display reads the question's graph: 50, 47.5, 50, 52.5, 50 kg
    { const f3 = await import("./scenes/bagrut-2015-q3"); expect([1, 4, 7, 10, 12].map(f3.reading)).toEqual([50, 47.5, 50, 52.5, 50]);
      const sc = await load("bagrut-2015-q3"), m = sc.base.formula(), d = byId(sc.frame(m, 4, 0), "display") as Extract<Item, { kind: "label" }>;
      expect((d.label as { tex: string }).tex).toBe("47.5\\,\\text{kg}"); }
  });

  it("force-diagram parts and parts about a direction or a pair of forces show no force; asked speeds keep a fixed length", async () => {
    const NONE: [string, number, string[]][] = [["bagrut-2024-q2", 0, ["F", "a"]], ["bagrut-2024-q3", 0, ["T", "mg"]], ["bagrut-2024-q4", 4, ["F"]],
      ["bagrut-2016-q4", 3, ["FM", "Fm"]], ["bagrut-2015-q2", 0, []], ["bagrut-2015-q3", 0, []], ["bagrut-2015-q3", 2, []]];
    for (const [id, p, ids] of NONE) {
      const sc = await load(id), m = sc.base.formula(), [a, b] = window(sc, m, p);
      for (const t of samples(a, b, 20)) {
        const xs = arrows(sc.frame(m, t, p));
        if (ids.length) for (const x of xs) expect(ids.includes(x.id), `${id} ${p}: ${x.id}`).toBe(false);
        else expect(xs.filter((x) => x.per === "force" || x.per === "acc" || x.tone === "ask").map((x) => x.id), `${id} ${p}`).toEqual([]);
      }
    }
    const FIXED: [string, string[]][] = [["bagrut-2024-q3", ["v", "T"]], ["bagrut-2024-q5", ["v"]], ["bagrut-2016-q3", ["v"]], ["bagrut-2016-q5", ["vS", "vR"]]];
    for (const [id, ids] of FIXED) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (ids.includes(x.id)) { expect(x.fixed, `${id} ${p} ${x.id}`).toBe(true); expect(x.per).toBeUndefined(); }
      }
    }
    // 2024 q1 ה: the drops never stay as a trace (the trace is the answer): at most one, under the car, for a moment
    { const sc = await load("bagrut-2024-q1"), m = sc.base.formula();
      for (const t of samples(0, 45, 181)) expect(sc.frame(m, t, 6).filter((i) => i.id === "drop").length).toBeLessThanOrEqual(1);
      expect(byId(sc.frame(m, 4.5, 6), "drop")).toBeUndefined(); }
    // the parts outside the model (2024 q2 ה at rest, 2024 q5 ה slanted pull) are still pictures
    for (const [id, p] of [["bagrut-2024-q2", 6], ["bagrut-2024-q5", 4]] as const) expect((await load(id)).parts![p].still, `${id} ${p}`).toBe(0);
  });

  it("every part opens on the fixed whole-case picture, with no follow camera", async () => {
    for (const id of BATCH5) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(partCamera(sc, p).mode, `${id} part ${p}`).toBe("fit");
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("every part marks what it asks in orange; one '+' per scene; no ring around a body; sketch notes exactly on sketch parts", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const id of BATCH5) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 20)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => (i.kind === "label" || i.kind === "arrow") && i.label && "tex" in i.label && i.label.tex === "+").length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
        expect(sc.parts![p].note === SKETCH_NOTE, `${id} ${p} sketch`).toBe(/[סש]רטטו.*(גרף|דיאגרמ)/.test(files[id].parts[p].question));
      }
    }
  });

  it("the people are Rocketbox characters with their feet on the floor or the scale", async () => {
    for (const [id, look] of [["bagrut-2024-q2", "filmer"], ["bagrut-2015-q3", "filmer"]] as const) {
      const sc = await load(id), m = sc.base.formula(), [t0] = window(sc, m, 0);
      const actors = [...sc.setting(m), ...sc.frame(m, t0, 0)].filter((i) => i.kind === "actor") as Extract<Item, { kind: "actor" }>[];
      expect(actors.map((a) => a.character), id).toEqual([look]);
    }
  });
});


describe("3D batch 6: priority 1, 2015, 2014 and 2013 (2026-12-25)", () => {
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH6) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const p4 = await import("./scenes/bagrut-2015-q4"), j1 = await import("./scenes/bagrut-2014-q1"), c2 = await import("./scenes/bagrut-2014-q2");
    const s4 = await import("./scenes/bagrut-2014-q4"), b1 = await import("./scenes/bagrut-2013-q1"), f2 = await import("./scenes/bagrut-2013-q2");
    const c3 = await import("./scenes/bagrut-2013-q3"), t4 = await import("./scenes/bagrut-2013-q4"), r5 = await import("./scenes/bagrut-2013-q5");
    const sc4 = await load("bagrut-2015-q4"), BREAK = sc4.parts![4].still as number;
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2015-q4": (m, t, p) => { const b = m.state(p >= 4 ? BREAK : t).b; return [["ball", p4.ballAt(b.x, b.y)]]; },
      "bagrut-2014-q1": (m, t) => [["jumper", j1.feetAt(m.state(t).b.x)]],
      "bagrut-2014-q2": (m, t, p) => p === 2 || p === 3
        ? [["carI", c2.iceAt(m.state(t)["ice.c"].x)], ["carD", c2.dryAt(m.state(Math.min(t, m.events["dry.stop"]))["dry.c"].x)]]
        : [["car", (p === 1 ? c2.iceAt : c2.dryAt)(m.state(t)["go.c"].x)]],
      "bagrut-2014-q4": (m, t, p) => { const b = m.state(p === 4 ? m.events.E : t).b; return [["sled", s4.sledAt(b.x, b.y, b.vx, b.vy).at]]; },
      "bagrut-2013-q1": (m, t) => [["boatA", b1.boatA(m.state(t).a.x)], ["boatB", b1.boatB(m.state(t).b.x)]],
      "bagrut-2013-q2": (m, t) => [["ball", f2.ballAt(m.state(t).b.y)]],
      "bagrut-2013-q3": (m, t) => [["car1", c3.carAt(m.state(Math.min(t, m.events["base.stop"]))["base.c"].x, 1)]],
      "bagrut-2013-q4": (m, t, p) => p < 3 ? [["ball", t4.ballAt(m.state(t).b.x, m.state(t).b.y)]] : [],
      "bagrut-2013-q5": (m, t, p) => p < 4 ? [["rocket", r5.rocketAt(m.state(t).r.y)]] : [],
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, want] of where(m, t, p)) {
            const got = at(items, body);
            expect(got, `${id} part ${p}: ${body}`).toBeDefined();
            want.forEach((v, j) => close(got![j], v, 1e-9));
          }
        }
      }
    }
    // 2014 q5: Phobos follows the model on its orbit, and Deimos's orbit follows from Kepler's third law
    { const sc = await load("bagrut-2014-q5"), m = sc.base.formula(), q5 = await import("./scenes/bagrut-2014-q5");
      for (const t of [0, 5000, 20000]) { const b = m.state(t).b, ph = at(sc.frame(m, t, 0), "phobos")!; close(ph[0], b.x * 1e-6, 1e-9); close(ph[2], -b.y * 1e-6, 1e-9);
        const d = q5.deimosAt(t); close(Math.hypot(d[0], d[2]), q5.rD * 1e-6, 1e-9); close(at(sc.frame(m, t, 0), "deimos")![0], d[0], 1e-12); } }
  });

  it("the stops, landings and hits are the question's numbers", async () => {
    const ev = async (id: string) => { const sc = await load(id); return { sc, m: sc.base.formula() }; };
    // 2014 q1: the parachute opens at 20 s, and he lands at 55 s
    { const { m } = await ev("bagrut-2014-q1"); const j1 = await import("./scenes/bagrut-2014-q1"); expect(j1.openAt(19.99)).toBe(0); expect(j1.openAt(25)).toBe(1); close(m.state(55).b.x, 0, 1e-3); }
    // 2014 q2: from 90 km/h the dry car stops before the icy one, in the ratio of the frictions (8 : 1)
    { const { m } = await ev("bagrut-2014-q2"); const dD = m.state(m.events["dry.stop"])["dry.c"].x, dI = m.state(m.events["ice.stop"])["ice.c"].x;
      close(m.state(0)["ice.c"].vx, 25, 1e-9); close(dI / dD, 8, 1e-6); close(m.events["ice.stop"], 25, 1e-6); close(m.events["dry.stop"], 3.125, 1e-6); }
    // 2013 q1: both boats are at 4 km at 230 s; ב is at 3 km at 150 s
    { const { m } = await ev("bagrut-2013-q1"); close(m.state(230).a.x, 4000, 1e-3); close(m.state(230).b.x, 4000, 1e-3); close(m.state(150).b.x, 3000, 1e-3); }
    // 2013 q2: the ball falls from 100 m and hits the ground
    { const { m } = await ev("bagrut-2013-q2"); close(m.state(0).b.y, 100, 1e-9); close(m.state(m.events.hit).b.y, 0, 1e-3); }
    // 2013 q3: the faster car stops at four times the distance, the new tyres at two thirds
    { const { m } = await ev("bagrut-2013-q3"); const d = (k: string) => m.state(m.events[`${k}.stop`])[`${k}.c`].x;
      close(d("fast") / d("base"), 4, 1e-6); close(d("tires") / d("base"), 2 / 3, 1e-6); }
    // 2013 q4: the ball rises at 5 m/s before the hit and keeps that vertical speed just after it
    { const { m } = await ev("bagrut-2013-q4"); const h = m.events.hit; close(m.state(h - 1e-6).b.vy, 5 - 10 * (h - 1e-6) + 10 * (h - 1e-6), 0.01 + Math.abs(m.state(0).b.vy - 5)); expect(m.state(h + 1e-6).b.vx).toBeGreaterThan(30); }
    // 2013 q5: the rocket leaves the pad at rest at t = 0 and climbs
    { const { m } = await ev("bagrut-2013-q5"); close(m.state(0).r.y, 0, 1e-9); close(m.state(0).r.vy, 0, 1e-9); expect(m.state(3).r.y).toBeGreaterThan(0); }
  });

  it("force-diagram parts show no force; asked speeds keep a fixed length; parts outside the model are still", async () => {
    const NONE: [string, number][] = [["bagrut-2014-q1", 4], ["bagrut-2014-q2", 0], ["bagrut-2014-q2", 5], ["bagrut-2013-q2", 2], ["bagrut-2013-q5", 0], ["bagrut-2013-q5", 3]];
    for (const [id, p] of NONE) {
      const sc = await load(id), m = sc.base.formula(), [a, b] = window(sc, m, p);
      for (const t of samples(a, b, 20)) expect(arrows(sc.frame(m, t, p)).filter((x) => x.per === "force" || x.per === "acc").map((x) => x.id), `${id} ${p}`).toEqual([]);
    }
    const FIXED: [string, string[]][] = [["bagrut-2015-q4", ["v"]], ["bagrut-2014-q4", ["v"]], ["bagrut-2013-q1", ["vA", "vB"]], ["bagrut-2013-q2", ["v"]], ["bagrut-2013-q4", ["v"]]];
    for (const [id, ids] of FIXED) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (ids.includes(x.id)) { expect(x.fixed, `${id} ${p} ${x.id}`).toBe(true); expect(x.per).toBeUndefined(); }
      }
    }
    const STILL: [string, number[]][] = [["bagrut-2015-q4", [4, 5]], ["bagrut-2014-q2", [1]], ["bagrut-2014-q4", [4]], ["bagrut-2014-q5", [3, 4]], ["bagrut-2013-q4", [3, 4, 5]], ["bagrut-2013-q5", [4, 5, 6, 7]]];
    for (const [id, ps] of STILL) { const sc = await load(id); for (const p of ps) expect(sc.parts![p].still, `${id} ${p}`).toBeTypeOf("number"); }
    // 2013 q5 ד1 to ה: the orbit is the question's schematic drawing, with no vector on it (every one is asked)
    { const sc = await load("bagrut-2013-q5"), m = sc.base.formula(); for (const p of [4, 5, 6, 7]) expect(arrows(sc.frame(m, 0, p)).filter((x) => x.per || x.fixed).map((x) => x.id), `${p}`).toEqual([]); }
  });

  it("2013 q5: the orbit parts are in space, without the pad, the grass or the launch's direction", async () => {
    const { sceneOf } = await import("./math"), sc = await load("bagrut-2013-q5"), m = sc.base.formula();
    for (const p of allParts(sc)) {
      const s = sceneOf(sc, p), space = p >= 4;
      expect(s.world, `${p}`).toBe(space ? "space" : "outdoor"); expect(s.setting(m).length === 0).toBe(space); expect(!s.axis).toBe(space);
    }
  });

  it("every part opens on a fixed picture, with no follow camera", async () => {
    for (const id of BATCH6) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(["fit", "fixed"], `${id} part ${p}`).toContain(partCamera(sc, p).mode);
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("every part marks what it asks in orange; one '+' per scene; no ring around a body; sketch notes exactly on sketch parts", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const id of BATCH6) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 20)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => (i.kind === "label" || i.kind === "arrow") && i.label && "tex" in i.label && i.label.tex === "+").length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask") || (i.kind === "ring" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
        expect(sc.parts![p].note === SKETCH_NOTE, `${id} ${p} sketch`).toBe(/[סש]רטטו.*(גרף|דיאגרמ)/.test(files[id].parts[p].question));
      }
    }
  });

  it("the skydiver is the Rocketbox jumper, under a parachute only from 20 s", async () => {
    const sc = await load("bagrut-2014-q1"), m = sc.base.formula();
    for (const t of [5, 19, 21, 40]) {
      const f = sc.frame(m, t, 0), a = f.find((i) => i.kind === "actor") as Extract<Item, { kind: "actor" }>;
      expect(a.character).toBe("jumper");
      expect(f.some((i) => i.kind === "canopy"), `t = ${t}`).toBe(t > 20);
    }
  });
});


describe("3D batch 7: priority 1, 2024, 2023 and 2022 (2026-12-27)", () => {
  const ids = BATCH7.filter((id) => SCENES3D[id]);
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH7) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const q1 = await import("./scenes/bagrut-2023-q1"), q2 = await import("./scenes/bagrut-2023-q2"), q3 = await import("./scenes/bagrut-2023-q3");
    const q4 = await import("./scenes/bagrut-2023-q4"), q5 = await import("./scenes/bagrut-2023-q5"), r1 = await import("./scenes/bagrut-2022-q1");
    const r2 = await import("./scenes/bagrut-2022-q2"), r3 = await import("./scenes/bagrut-2022-q3"), u6 = await import("./scenes/bagrut-2024-q6");
    const s5 = await load("bagrut-2023-q2"), STILL2 = (p: number) => s5.parts![p].still;
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2024-q6": (m, t) => { const b = m.state(t).b; return [["miranda", [b.x * 1e-7, 0, -b.y * 1e-7]], ["ariel", u6.arielAt(t)]]; },
      "bagrut-2023-q1": (m, t, p) => { const b = m.state(p === 4 ? 0 : t)[`${p === 3 ? "b" : "a"}.b`]; return [["body", q1.bodyAt(b.x, b.y)]]; },
      "bagrut-2023-q2": (m, t, p) => { const tt = STILL2(p) ?? t, s = m.state(p === 5 ? 0 : tt); return p === 5 ? [["A", q2.aAt(s.a.y)]] : [["A", q2.aAt(s.a.y)], ["B", q2.bAt(s.b.y)]]; },
      "bagrut-2023-q3": (m, t, p) => { if (p === 3) return []; const sc = p === 4 ? "c" : "a", d = m.state(t)[`${sc}.d`], b = m.state(t)[`${sc}.${p === 4 ? "b" : "b1"}`]; return [["drone", q3.droneAt(d.x, d.y)], [p === 4 ? "b" : "b1", q3.ballAt(b.x, b.y)]]; },
      "bagrut-2023-q4": (m, t, p) => { const key = p === 6 ? "l" : "h", s = m.state(t)[`${key}:b`] as unknown as { x: number; y: number; s: number }; return [["ball", q4.onTrack(s.x, s.y, s.s, p === 6)]]; },
      "bagrut-2023-q5": (m, t, p) => {
        if (p === 3) return [];
        if (p === 4) { const s = m.state(t); return [["A", q5.hitA(s["d.A"].x)], ["B", q5.hitB(s["d.B"].x)]]; }
        if (p === 5) return [];
        return [["A", q5.aAt(m.state(t)["a.b"]).at]];
      },
      "bagrut-2022-q1": (m, t, p) => [["car", r1.carAt(m.state(t)[p >= 3 ? "b.c" : "a.c"].x)]],
      "bagrut-2022-q2": (m, t, p) => { const s = m.state(t); return p <= 2 ? [["M", r2.boxLevel(s["a.M"].x)], ["m1", r2.weightAt(s["a.m"].y)]] : [["M", r2.boxTilted(s[p === 5 ? "f.M" : "d.M"].x, s[p === 5 ? "f.M" : "d.M"].y)]]; },
      "bagrut-2022-q3": (m, t) => { const b = m.state(t).b; return [["B", r3.bAt(b.x, b.y)]]; },
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, want] of where(m, t, p)) {
            const got = at(items, body);
            expect(got, `${id} part ${p}: ${body}`).toBeDefined();
            want.forEach((v, j) => close(got![j], v, 1e-9));
          }
        }
      }
    }
    // 2023 q5 ה: both bodies on their inclines, at the model's points
    { const sc = await load("bagrut-2023-q5"), m = sc.base.formula(); for (const t of [0, 0.2, 0.4]) { const s = m.state(t), f = sc.frame(m, t, 5);
      const P = q5.onPath(s["e.p"].x, s["e.p"].y, 0.2, (25 * Math.PI) / 180).at, Q = q5.onPath(s["e.q"].x, s["e.q"].y, 0.2, (50 * Math.PI) / 180).at;
      P.forEach((v, j) => close(at(f, "A1")![j], v, 1e-9)); Q.forEach((v, j) => close(at(f, "A2")![j], v, 1e-9)); } }
    // 2023 q6: planet b follows the model on its orbit
    { const sc = await load("bagrut-2023-q6"), m = sc.base.formula(); for (const t of [0, 3e4, 9e4]) { const b = m.state(t).b, got = at(sc.frame(m, t, 0), "pb")!; close(got[0], b.x * 1e-8, 1e-9); close(got[2], -b.y * 1e-8, 1e-9); } }
    // 2024 q6: Ariel's orbit radius is r_A, Miranda's r_M
    { const sc = await load("bagrut-2024-q6"), m = sc.base.formula(); for (const t of [0, 1e5]) { const mi = at(sc.frame(m, t, 1), "miranda")!, ar = at(sc.frame(m, t, 1), "ariel")!;
      close(Math.hypot(mi[0], mi[2]), u6.rM * 1e-7, 1e-6); close(Math.hypot(ar[0], ar[2]), u6.rA * 1e-7, 1e-6); } }
  });

  it("the stops, peaks and hits are the question's numbers", async () => {
    const ev = async (id: string) => { const sc = await load(id); return sc.base.formula(); };
    // 2023 q1: the first body reaches K at 0.5 s, the second at 0.62 s; the top is 0.1 m above A
    { const m = await ev("bagrut-2023-q1"); close(m.events["a.K"], 0.5, 2e-3); close(m.events["b.K"], 0.62, 2e-3); close(m.values["a.up"], 0.1, 1e-3); }
    // 2023 q2: at rest up to 0.3 s, then 2 m/s² up to 0.8 s (1 m/s)
    { const m = await ev("bagrut-2023-q2"); close(m.state(0.3).b.vy, 0, 1e-6); close(m.state(0.8).b.vy, 1, 1e-3); }
    // 2023 q3: released at 6 m, each ball lands √1.2 s later, and the hits are 1.5 m apart
    { const m = await ev("bagrut-2023-q3"); close(m.state(0)["a.b1"].y, 6, 1e-9); close(m.events["a.h1"], Math.sqrt(1.2), 2e-3); close(m.values["a.gap"], 1.5, 1e-3); }
    // 2023 q5: A stops 1.5 m after the foot of the incline; B hits A at 4 m/s
    { const m = await ev("bagrut-2023-q5"); close(m.values["a.x"], 1.5, 1e-3); close(m.state(m.events["d.hit"] - 1e-6)["d.B"].vx, 4, 1e-3); }
    // 2022 q1: 14 m/s after 10 s; the braking takes 4 s and the whole stop 38.5 m
    { const m = await ev("bagrut-2022-q1"); close(m.state(10)["a.c"].vx, 14, 1e-6); close(m.events["b.stop"] - m.events["b.brake"], 4, 1e-3); close(m.values["b.d"], 38.5, 1e-3); }
    // 2022 q2: the system speeds up at g/4 on the level track; the body in the box keeps its place (gap 0)
    { const m = await ev("bagrut-2022-q2"); close(m.values["a.a"], 2.5, 1e-6); close(m.values["f.gap"], 0, 1e-9); }
    // 2022 q3: B moves on a circle of 0.4 m
    { const m = await ev("bagrut-2022-q3"); for (const t of [0, 0.7, 1.9]) close(Math.hypot(m.state(t).b.x, m.state(t).b.y), 0.4, 1e-9); }
  });

  it("force-diagram parts show no force; asked quantities keep a fixed length; parts outside the model are still", async () => {
    const NONE: [string, number][] = [["bagrut-2023-q2", 0], ["bagrut-2023-q4", 0], ["bagrut-2022-q2", 0], ["bagrut-2022-q3", 0], ["bagrut-2022-q2", 4]];
    for (const [id, p] of NONE) {
      const sc = await load(id), m = sc.base.formula(), [a, b] = window(sc, m, p);
      for (const t of samples(a, b, 20)) {
        const bad = arrows(sc.frame(m, t, p)).filter((x) => x.tone === "force" || x.tone === "weight" || x.tone === "contact" || x.per === "acc" || x.tone === "ask" && x.id !== "aR");
        expect(bad.map((x) => x.id), `${id} ${p}`).toEqual([]);
      }
    }
    // 2022 q3 ג and ו ask about the friction: no friction arrow there (only ד shows the friction of ג)
    { const sc = await load("bagrut-2022-q3"), m = sc.base.formula(); for (const p of [0, 1, 2, 4, 5]) expect(arrows(sc.frame(m, 0.5, p)).some((x) => x.id === "f"), `${p}`).toBe(false); expect(arrows(sc.frame(m, 0.5, 3)).some((x) => x.id === "f")).toBe(true); }
    const FIXED: [string, string[]][] = [["bagrut-2024-q6", ["v", "aR"]], ["bagrut-2023-q2", ["F1", "wB", "v", "F2"]], ["bagrut-2023-q3", ["vb"]], ["bagrut-2023-q4", ["v", "w", "N"]],
      ["bagrut-2023-q5", ["vA", "vB", "vp", "vq"]], ["bagrut-2023-q6", ["v"]], ["bagrut-2022-q3", ["v"]], ["bagrut-2022-q2", ["wM", "N", "T1", "T2", "wm"]]];
    for (const [id, list] of FIXED) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (list.includes(x.id)) { expect(x.fixed, `${id} ${p} ${x.id}`).toBe(true); expect(x.per).toBeUndefined(); }
      }
    }
    const STILL: [string, number[]][] = [["bagrut-2023-q1", [4]], ["bagrut-2023-q2", [2, 4, 5]], ["bagrut-2023-q3", [3]], ["bagrut-2023-q5", [3]], ["bagrut-2024-q6", [4]]];
    for (const [id, ps] of STILL) { const sc = await load(id); for (const p of ps) expect(sc.parts![p].still, `${id} ${p}`).toBeTypeOf("number"); }
    // 2023 q1 א asks the positive direction: no "+" there, and one from ב on
    { const sc = await load("bagrut-2023-q1"), m = sc.base.formula(); expect(at(sc.frame(m, 0.1, 0), "plus")).toBeUndefined(); for (const p of [1, 2, 3, 4]) expect(at(sc.frame(m, 0.1, p), "plus" as never) ?? byId(sc.frame(m, 0.1, p), "plus"), `${p}`).toBeDefined(); expect(sc.axis).toBeUndefined(); }
    // 2023 q4: the lamp lights at C from 1.0 m, never from h₁
    { const sc = await load("bagrut-2023-q4"), m = sc.base.formula(); const lamp = (p: number, t: number) => (byId(sc.frame(m, t, p), "lamp") as Extract<Item, { kind: "sphere" }>).tone;
      expect(lamp(0, 0)).toBe("soft"); expect(lamp(0, m.events["h:C"])).toBe("paint"); expect(lamp(6, m.events["l:C"])).toBe("soft"); }
  });

  it("every part opens on a fixed picture, with no follow camera", async () => {
    for (const id of ids) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(["fit", "fixed"], `${id} part ${p}`).toContain(partCamera(sc, p).mode);
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("every part marks what it asks in orange; one '+' per scene; no ring around a body; sketch notes exactly on sketch parts", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const id of ids) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 20)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => (i.kind === "label" || i.kind === "arrow") && i.label && "tex" in i.label && i.label.tex === "+").length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask") || (i.kind === "ring" && i.tone === "ask") || (i.kind === "line" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
        expect(sc.parts![p].note === SKETCH_NOTE, `${id} ${p} sketch`).toBe(/[סש]רטטו.*(גרף|דיאגרמ)/.test(files[id].parts[p].question));
      }
    }
  });

  it("the drone is the toy quadcopter, and the balls appear only from their release on", async () => {
    const sc = await load("bagrut-2023-q3"), m = sc.base.formula();
    const f = (t: number) => sc.frame(m, t, 2);
    expect((byId(f(0.2), "drone") as Extract<Item, { kind: "vehicle" }>).look).toBe("drone");
    expect(byId(f(0.2), "b2")).toBeUndefined(); expect(byId(f(0.6), "b2")).toBeDefined(); expect(byId(f(0.9), "b3")).toBeUndefined(); expect(byId(f(1.1), "b3")).toBeDefined();
  });
});

describe("3D batch 8: priority 1, 2022, 2021 and 2020 (2026-12-27)", () => {
  const ids = BATCH8.filter((id) => SCENES3D[id]);
  it("every batch question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH8) {
      expect(SCENES3D[id], id).toBeDefined();
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const q4 = await import("./scenes/bagrut-2022-q4"), q5 = await import("./scenes/bagrut-2022-q5"), q6 = await import("./scenes/bagrut-2022-q6");
    const r1 = await import("./scenes/bagrut-2021-q1"), r2 = await import("./scenes/bagrut-2021-q2"), r3 = await import("./scenes/bagrut-2021-q3");
    const r4 = await import("./scenes/bagrut-2021-q4"), r5 = await import("./scenes/bagrut-2021-q5"), r6 = await import("./scenes/bagrut-2021-q6");
    const s0 = await import("./scenes/bagrut-2020-q1");
    const sq4 = await load("bagrut-2022-q4"), sq5 = await load("bagrut-2022-q5");
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2022-q4": (m, t, p) => [["body", q4.bodyAt(m.state(p === 7 ? sq4.parts![7].still! : t)["a.b"]).at]],
      "bagrut-2022-q5": (m, t, p) => {
        if (p < 4) return [["ball1", q5.ball1At(m.state(t)["a.b"].y)]];
        const s = m.state(p === 5 ? sq5.parts![5].still! : t);
        return [["ball1", q5.ball1At(s["e.b"].y)], ["ball2", q5.ball2At(s["e.c"].y)]];
      },
      "bagrut-2022-q6": (m, t, p) => { if (p === 0 || p === 4) return []; const b = m.state(t).b; return [["lander2", [b.x * 1e-6, 0, -b.y * 1e-6]], ["lander1", q6.lander1At(t)]]; },
      "bagrut-2021-q1": (m, t) => { const s = m.state(t); return [["carA", r1.carAt(s.A.x, r1.ZA)], ["carB", r1.carAt(s.B.x, r1.ZB)]]; },
      "bagrut-2021-q2": (m, t) => { const s = m.state(t); return [["A", r2.aAt(s.A.y)], ["B", r2.bAt(s.B.y)]]; },
      "bagrut-2021-q3": (m, t, p) => {
        const s = m.state(t);
        if (p >= 2 && p <= 5) return [0, 1, 2, 3, 4].map((i) => [`b${i}`, r3.ballAt(s[`b.b${i}`].x, s[`b.b${i}`].y)] as [string, V3]);
        return [["ball", r3.ballAt(s["a.b"].x, s["a.b"].y)]];
      },
      "bagrut-2021-q4": (m, t) => [["body", r4.bodyAt(m.state(t).b).at]],
      "bagrut-2021-q5": (m, t) => { const s = m.state(t); return [["cart1", r5.cart1At(s.c1.x).at], ["cart2", r5.cart2At(s.c2.x, s.c2.y).at]]; },
      "bagrut-2021-q6": (m, t, p) => {
        const out: [string, V3][] = [["jacob", r6.jacobAt(t, p)]];
        if (p === 3) { const b = m.state(t).b; out.push(["ball", [b.x * 1e-6, 0, -b.y * 1e-6]]); }
        return out;
      },
      "bagrut-2020-q1": (m, t) => [["lander", s0.landerAt(m.state(t).L.y)]],
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) {
          const items = sc.frame(m, t, p);
          for (const [body, want] of where(m, t, p)) {
            const got = at(items, body);
            expect(got, `${id} part ${p}: ${body}`).toBeDefined();
            want.forEach((v, j) => close(got![j], v, 1e-9));
          }
        }
      }
    }
    // 2021 q5: the two carts touch exactly at the hit (cart 1's front face on cart 2's back face)
    { const sc = await load("bagrut-2021-q5"), m = sc.base.formula(), s = m.state(m.events.hit); close(r5.cart1At(s.c1.x).at[0] + 0.08, r5.cart2At(s.c2.x, s.c2.y).at[0] - 0.1, 1e-6); }
    // 2022 q5: at the hit ball 2 sits right on ball 1
    { const sc = await load("bagrut-2022-q5"), m = sc.base.formula(), s = m.state(m.events["e.hit"]); close(q5.ball2At(s["e.c"].y)[1] - q5.ball1At(s["e.b"].y)[1], 0.24, 1e-6); }
    // 2022 q6: lander 2 on r₂, lander 1 on r₁; 2021 q6: Jacob 3200 km up, the tower still in א and ב, one turn a day after
    { for (const t of [0, 3000, 9000]) { close(Math.hypot(...[q6.lander1At(t)[0], q6.lander1At(t)[2]]), q6.r1 * 1e-6, 1e-6); close(Math.hypot(r6.jacobAt(t, 3)[0], r6.jacobAt(t, 3)[2]), r6.r * 1e-6, 1e-6); }
      close(r6.towerAngle(43200, 1), Math.PI, 1e-12); close(r6.towerAngle(86400, 3) - r6.towerAngle(0, 3), 2 * Math.PI, 1e-9); }
  });

  it("the stops, peaks and hits are the question's numbers", async () => {
    const ev = async (id: string) => (await load(id)).base.formula();
    // 2022 q4: back to h₁ = h₀ − 2μℓ, the first height of the table (1.30 m)
    { const m = await ev("bagrut-2022-q4"); close(m.values["a.h1"], 1.30, 0.01); }
    // 2022 q5: thrown from 1 m to 6 m; ball 1 stops at the hit and ball 2 goes up to 6 m
    { const m = await ev("bagrut-2022-q5"); close(m.state(0)["a.b"].y, 1, 1e-9); close(m.state(m.events["a.top"])["a.b"].y, 6, 1e-3); close(m.values["e.h2"], 6, 1e-3); }
    // 2021 q1: car א stops at 15 s, 225 m from A; car ב stops at the same place
    { const m = await ev("bagrut-2021-q1"); close(m.events.stop, 15, 1e-3); close(m.values.xA, 225, 1e-3); close(m.values.gap, 0, 1e-3); close(m.state(0).B.x, 450, 1e-9); }
    // 2021 q2: B on the floor and A 1 m up at rest; A lands 1 s after the release (2 m/s²)
    { const m = await ev("bagrut-2021-q2"); close(m.state(0).B.y, 0, 1e-9); close(m.events.hit - m.events.rest, 1, 1e-3); }
    // 2021 q3: from 25 m the ball lands about 15·√5 m away (v₀ from the trend line); from 50 m about 47.4 m (the table)
    { const m = await ev("bagrut-2021-q3"); close(m.values["a.d"], 15 * Math.sqrt(5), 0.05); close(m.values["b.d4"], 47.4, 0.1); }
    // 2021 q4: A at 2 m at rest; it stops 5 m after B (the graph)
    { const m = await ev("bagrut-2021-q4"); close(m.values.yA, 2, 1e-3); close(m.values.x, 5, 1e-3); }
    // 2021 q5: cart 2 leaves the hit at 1.25 m/s
    { const m = await ev("bagrut-2021-q5"); close(m.state(m.events.hit + 1e-6).c2.vx, 1.25, 1e-3); }
    // 2020 q1: the lander stops at 10 s and lands at 12.45 s
    { const m = await ev("bagrut-2020-q1"); close(m.events.stop, 10, 1e-3); close(m.events.land, 12.45, 2e-3); }
  });

  it("force-diagram and force-comparison parts show no force; asked quantities keep a fixed length; parts outside the model are still", async () => {
    const NONE: [string, number[]][] = [["bagrut-2022-q4", [0, 1, 2, 3, 4, 5, 6, 7]], ["bagrut-2021-q2", [0, 1, 2, 3, 4, 5, 6, 7, 8]], ["bagrut-2020-q1", [0, 1, 3, 4, 5]],
      ["bagrut-2021-q6", [0, 2, 3, 4]], ["bagrut-2022-q6", [0, 1, 3, 4]], ["bagrut-2021-q5", [0, 1, 2, 3, 4]], ["bagrut-2021-q3", [0, 1, 2, 3, 4, 5, 6]]];
    for (const [id, ps] of NONE) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of ps) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 20)) {
          // the friction in the parts about friction is drawn on purpose, at a fixed length (owner, 2026-12-28)
          const bad = arrows(sc.frame(m, t, p)).filter((x) => !(x.id === "f" && x.fixed && sc.parts?.[p]?.stress)).filter((x) => x.tone === "force" || x.tone === "weight" || x.tone === "contact" || x.per === "acc" || x.tone === "acc");
          expect(bad.map((x) => x.id), `${id} ${p}`).toEqual([]);
        }
      }
    }
    // 2021 q1 and 2022 q4: no acceleration arrow anywhere (2021 q1 א asks the signs of the accelerations)
    for (const id of ["bagrut-2021-q1", "bagrut-2022-q4", "bagrut-2022-q5"]) { const sc = await load(id), m = sc.base.formula(); for (const p of allParts(sc)) expect(arrows(sc.frame(m, 1, p)).filter((x) => x.tone === "acc" || x.per === "acc").length, `${id} ${p}`).toBe(0); }
    const FIXED: [string, string[]][] = [["bagrut-2022-q5", ["v"]], ["bagrut-2021-q2", ["vA", "vB"]], ["bagrut-2021-q3", ["v"]], ["bagrut-2021-q4", ["v", "F"]],
      ["bagrut-2021-q5", ["v1", "v2"]], ["bagrut-2021-q6", ["w", "N", "vj", "vb"]], ["bagrut-2022-q6", ["v", "a"]], ["bagrut-2020-q1", ["F"]]];
    for (const [id, list] of FIXED) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (list.includes(x.id)) { expect(x.fixed, `${id} ${p} ${x.id}`).toBe(true); expect(x.per).toBeUndefined(); }
      }
    }
    // known quantities in proportion: 2021 q1 (30 m/s given), 2022 q4, 2020 q1 (the graph's velocity) and the Moon's pull in 2020 q1
    const EXACT: [string, string[]][] = [["bagrut-2021-q1", ["vA", "vB"]], ["bagrut-2022-q4", ["v"]], ["bagrut-2020-q1", ["v", "w"]], ["bagrut-2021-q4", ["N", "w"]]];
    for (const [id, list] of EXACT) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) { const [a, b] = window(sc, m, p); for (const t of samples(a, b, 10)) for (const x of arrows(sc.frame(m, t, p))) if (list.includes(x.id)) expect(x.per, `${id} ${p} ${x.id}`).toBeDefined(); }
    }
    const STILL: [string, number[]][] = [["bagrut-2021-q2", [0, 1, 2]], ["bagrut-2022-q4", [7]], ["bagrut-2022-q5", [5]], ["bagrut-2022-q6", [0, 4]], ["bagrut-2021-q6", [0, 1]]];
    for (const [id, ps] of STILL) { const sc = await load(id); for (const p of ps) expect(sc.parts![p].still, `${id} ${p}`).toBeTypeOf("number"); }
    // 2022 q5 ה ends at the hit: the motion after it would be the answer
    { const sc = await load("bagrut-2022-q5"), m = sc.base.formula(); close(window(sc, m, 4)[1], m.events["e.hit"], 1e-9); }
    // the asked tensions flash: S₂ in ב and ו, S₁ in ג3 (2021 q2)
    { const sc = await load("bagrut-2021-q2"), m = sc.base.formula(); const pulse = (p: number, id: string) => (byId(sc.frame(m, 0.8, p), id) as Extract<Item, { kind: "line" }>).pulse === true;
      expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((p) => pulse(p, "S2"))).toEqual([false, false, true, false, false, false, false, false, true]);
      expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((p) => pulse(p, "strA") && pulse(p, "strB"))).toEqual([false, false, false, false, false, true, false, false, false]); }
    // 2020 q1: the flame burns only while the engines work (up to 10 s)
    { const sc = await load("bagrut-2020-q1"), m = sc.base.formula(); const flame = (t: number) => (byId(sc.frame(m, t, 0), "lander") as Extract<Item, { kind: "vehicle" }>).flame;
      expect(flame(5)).toBe(true); expect(flame(11)).toBe(false); }
  });

  it("every part opens on a fixed picture, with no follow camera; the space scenes are seen from above", async () => {
    for (const id of ids) {
      const sc = await load(id);
      for (const p of allParts(sc)) expect(["fit", "fixed"], `${id} part ${p}`).toContain(partCamera(sc, p).mode);
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
    for (const id of ["bagrut-2022-q6", "bagrut-2021-q6"]) { const sc = await load(id); for (const p of allParts(sc)) { const v = (sc.parts![p].views ?? sc.views)!.flat; expect(v.dir[1], `${id} ${p}`).toBeGreaterThan(0.99); } }
  });

  it("every part marks what it asks in orange; no '+' clutter; no ring around a body; sketch notes exactly on sketch parts", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const id of ids) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        let asks = false;
        for (const t of samples(a, b, 20)) {
          const items = [...sc.setting(m), ...sc.frame(m, t, p)];
          expect(items.some((i) => i.kind === "halo"), `${id} part ${p}`).toBe(false);
          expect(items.filter((i) => (i.kind === "label" || i.kind === "arrow") && i.label && "tex" in i.label && i.label.tex === "+").length).toBeLessThanOrEqual(1);
          asks ||= items.some((i) => (i.kind === "label" && i.label.tone === "ask") || (i.kind === "arrow" && i.tone === "ask") || (i.kind === "ring" && i.tone === "ask") || (i.kind === "line" && i.tone === "ask"));
        }
        expect(asks, `${id} part ${p}: something in orange says what is asked`).toBe(true);
        expect(sc.parts![p].note === SKETCH_NOTE, `${id} ${p} sketch`).toBe(/[סש]רטטו.*(גרף|דיאגרמ)/.test(files[id].parts[p].question));
      }
    }
  });
});

describe("3D batch 9: 2020 q2–q6 (2026-12-29)", () => {
  it("every question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH9) {
      const sc = await load(id);
      expect(verifySpec(sc.base).problems, id).toEqual([]);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const q2 = await import("./scenes/bagrut-2020-q2"), q3 = await import("./scenes/bagrut-2020-q3"), q4 = await import("./scenes/bagrut-2020-q4");
    const q5 = await import("./scenes/bagrut-2020-q5"), q6 = await import("./scenes/bagrut-2020-q6");
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2020-q2": (m, t, p) => { const s = m.state(t), K = p === 3 ? "b" : "a"; return [["m2", q2.m2At(s[`${K}.A`].x, s[`${K}.A`].y)], ["m1", q2.m1At(s[`${K}.B`].x, s[`${K}.B`].y)]]; },
      "bagrut-2020-q3": (m, t, p) => { if (p === 6) return []; const b = m.state(t).b; return [["car1", q3.P(b.x, b.y, 0.09)]]; },
      "bagrut-2020-q4": (m, t) => [["box", q4.boxAt(m.state(t).b.x)]],
      "bagrut-2020-q5": (m, t, p) => [["m1", q5.weightAt(p === 2 || p === 3 ? -q5.SHIFT : m.state(t).b.x)]],
      "bagrut-2020-q6": (m, t, p) => { if (p === 4) return []; if (p === 0 || p === 2) return [["lander", q6.A_AT]]; const b = m.state(p === 3 ? m.events.lap1 / 4 : t).b; return [["lander", [b.x * 1e-6, 0, -b.y * 1e-6]]]; },
    };
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) for (const [body, want] of where(m, t, p)) {
          const got = at(sc.frame(m, t, p), body);
          expect(got, `${id} part ${p}: ${body}`).toBeDefined();
          want.forEach((v, j) => close(got![j], v, 1e-9));
        }
      }
    }
  });

  it("the stops, hits and places are the question's numbers", async () => {
    const ev = async (id: string) => (await load(id)).base.formula();
    // q2: from rest at 2 m/s² (1 m in the first second); the other case starts at 2.6 m/s with m₁ going down, and stops
    { const m = await ev("bagrut-2020-q2"), s0 = m.state(0), s1 = m.state(1), e = m.state(m.events["b.stop"]);
      close(Math.hypot(s1["a.A"].x - s0["a.A"].x, s1["a.A"].y - s0["a.A"].y), 1, 1e-6); close(Math.hypot(s0["b.B"].vx, s0["b.B"].vy), 2.6, 1e-9);
      expect(s0["b.B"].vy).toBeLessThan(0); expect(s0["a.A"].vy).toBe(0); expect(m.state(0.5)["a.A"].vy).toBeLessThan(0); close(Math.hypot(e["b.B"].vx, e["b.B"].vy), 0, 1e-6); }
    // q2: the string keeps its length: as far as one body goes down, the other goes up
    { const m = await ev("bagrut-2020-q2"); for (const K of ["a", "b"]) for (const t of [0, 0.2, 0.5]) { const s = m.state(t), L = (b: { x: number; y: number }) => Math.hypot(b.x, b.y - 3); close(L(s[`${K}.A`]) + L(s[`${K}.B`]), 4.5, 1e-6); } }
    // q3: the car passes A (the left end of lane 1) in the middle of the lap, and its nose points along its velocity
    { const sc = await load("bagrut-2020-q3"), m = sc.base.formula(), h = m.events.lap1 / 2; close(m.state(h).b.x, -16, 1e-6); close(m.state(h).b.y, 0, 1e-6);
      for (const t of samples(0, m.events.lap1, 20)) { const c = byId(sc.frame(m, t, 0), "car1") as Extract<Item, { kind: "vehicle" }>, b = m.state(t).b, v = Math.hypot(b.vx, b.vy); close(Math.cos(c.yaw!), b.vx / v, 1e-9); close(Math.sin(c.yaw!), b.vy / v, 1e-9); } }
    // q4: the graph's clock: the touch at 10 ms, the end at 100 ms; the pad never leaves the box while they touch
    { const q4 = await import("./scenes/bagrut-2020-q4"), sc = await load("bagrut-2020-q4"), m = sc.base.formula();
      close(q4.graphMs(m.events.touch), 10, 1e-6); close(q4.graphMs(m.events.leave), 100, 1e-6); close(m.state(0).b.vx, 0.8, 1e-9);
      for (const t of samples(m.events.touch, m.events.leave - 1e-6, 30)) { const f = sc.frame(m, t, 0), box = at(f, "box")!, pad = at(f, "pad")!; close(box[0] + 0.06, pad[0] - 0.005, 1e-9); } }
    // q5: released 20 cm down; the first pass at ℓ₁/2 is a sixth of a period in; the second weight's shift is m₂g/k
    { const q5 = await import("./scenes/bagrut-2020-q5"), m = await ev("bagrut-2020-q5"); close(m.state(0).b.x, -0.2, 1e-12); close(m.state(m.values.T / 6).b.x, -0.1, 1e-9); close(m.values.T, 0.5, 1e-9); close(q5.SHIFT, 0.0278633, 1e-6); }
    // q6: 200 km above the Moon
    { const m = await ev("bagrut-2020-q6"), b = m.state(m.events.lap1 / 4).b; close(Math.hypot(b.x, b.y) - 1.74e6, 2e5, 1); expect(b.y).toBeGreaterThan(0); }
  });

  it("the arrows never answer: no force where a diagram is asked, asked sizes at a fixed length, five cars only at the start", async () => {
    const NONE: [string, number[]][] = [["bagrut-2020-q2", [0]], ["bagrut-2020-q3", [0, 2, 3, 4, 5, 6]], ["bagrut-2020-q4", [0, 1, 2, 3]], ["bagrut-2020-q5", [0, 1, 2, 3, 4]], ["bagrut-2020-q6", [1, 2, 3, 4]]];
    for (const [id, ps] of NONE) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of ps) { const [a, b] = window(sc, m, p); for (const t of samples(a, b, 20)) expect(arrows(sc.frame(m, t, p)).filter((x) => ["force", "weight", "contact", "acc", "ask"].includes(x.tone)).map((x) => x.id), `${id} ${p}`).toEqual([]); }
    }
    const FIXED: [string, string[]][] = [["bagrut-2020-q2", ["N1", "N2", "T1", "T2", "f1", "f2"]], ["bagrut-2020-q3", ["f"]], ["bagrut-2020-q4", ["v", "F"]], ["bagrut-2020-q6", ["FE", "FM", "v"]]];
    for (const [id, list] of FIXED) {
      const sc = await load(id), m = sc.base.formula(), seen = new Map<string, Set<string>>();
      for (const p of allParts(sc)) { const [a, b] = window(sc, m, p); for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (list.includes(x.id)) { expect(x.fixed && !x.grows && x.per === undefined, `${id} ${p} ${x.id}`).toBe(true); const key = `${p}:${x.id}`; seen.set(key, (seen.get(key) ?? new Set()).add(Math.hypot(...x.vec).toFixed(6))); } }
      for (const [key, ls] of seen) expect(ls.size, `${id} ${key}`).toBe(1);
      expect(seen.size, id).toBeGreaterThan(0);
    }
    // q6 א: both pulls at one length, so the picture does not say which is stronger
    { const sc = await load("bagrut-2020-q6"), f = arrows(sc.frame(sc.base.formula(), 0, 0)); close(Math.hypot(...f[0].vec), Math.hypot(...f[1].vec), 1e-9); }
    // q2: the friction is crimson and against the motion of both bodies, also when the system runs backwards
    { const sc = await load("bagrut-2020-q2"), m = sc.base.formula();
      for (const p of [2, 3]) for (const t of [0.1, 0.4]) { const f = arrows(sc.frame(m, t, p)); for (const i of [1, 2]) { const v = f.find((x) => x.id === `v${i}`)!, r = f.find((x) => x.id === `f${i}`)!; expect(r.tone).toBe("force"); close((v.vec[0] * r.vec[0] + v.vec[1] * r.vec[1]) / (Math.hypot(...v.vec) * Math.hypot(...r.vec)), -1, 1e-9); } } }
    // q3 ו: a still picture of the start, all five on one line
    { const sc = await load("bagrut-2020-q3"), m = sc.base.formula(); expect(sc.parts![6].still).toBe(0); expect(sc.frame(m, 0, 6).filter((i) => i.kind === "vehicle").map((i) => Math.abs((i as unknown as At).at[2]))).toEqual([0, 0, 0, 0, 0]); for (const p of [0, 1, 2, 3, 4, 5]) expect(sc.frame(m, 3, p).filter((i) => i.kind === "vehicle").length).toBe(1); }
    for (const [id, ps] of [["bagrut-2020-q5", [2, 3]], ["bagrut-2020-q6", [0, 2, 3, 4]]] as const) { const sc = await load(id); for (const p of ps) expect(sc.parts![p].still, `${id} ${p}`).toBe(0); }
  });

  it("every part marks what it asks in orange; sketch notes exactly on the sketch parts; seen from above where the question is", async () => {
    const { SKETCH_NOTE } = await import("./scenes/_kit");
    for (const id of BATCH9) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const items = [...sc.setting(m), ...sc.frame(m, window(sc, m, p)[0], p)];
        expect(items.some((i) => i.kind === "halo"), `${id} ${p}`).toBe(false);
        expect(items.some((i) => i.kind === "label" && i.label.tone === "ask"), `${id} part ${p}: something in orange says what is asked`).toBe(true);
        expect(sc.parts![p].note === SKETCH_NOTE, `${id} ${p} sketch`).toBe(/[סש]רטטו.*(גרף|דיאגרמ)/.test(files[id].parts[p].question));
      }
    }
    for (const id of ["bagrut-2020-q3", "bagrut-2020-q6"]) { const sc = await load(id); for (const p of allParts(sc)) expect((sc.parts![p].views ?? sc.views)!.flat.dir[1], `${id} ${p}`).toBeGreaterThan(0.99); }
  });
});

describe("characters (owner, 2026-12-24): the Rocketbox footballer of 2017 q1", () => {
  it("kicks in every part, timed by the story clock, with his files and credits in place", async () => {
    const fs = await import("node:fs");
    const sc = await load("bagrut-2017-q1"), m = sc.base.formula();
    for (let part = 0; part < (sc.parts ?? []).length; part++) for (const t of [0, 0.2, 1, 2]) {
      const a = sc.frame(m, t, part).find((i) => i.id === "kicker") as Extract<Item, { kind: "actor" }>;
      expect(a, `part ${part}`).toBeDefined();
      expect(a.character).toBe("footballer");
      expect(a.pose).toBe("kick");
      expect(a.phase).toBe(t);
      // he stands behind the ball, his right side (+z) toward it, so the right foot meets it at the kick
      expect(a.at[0]).toBeLessThan(0);
      expect(a.at[2]).toBeLessThan(0);
      expect(a.at[2]).toBeGreaterThan(-0.3);
    }
    for (const f of ["model.fbx", "body.jpg", "head.jpg", "hair.png"]) expect(fs.existsSync(`public/characters/footballer/${f}`), f).toBe(true);
    expect(fs.readFileSync("public/characters/CREDITS.md", "utf8")).toMatch(/MIT License[\s\S]*Microsoft/);
  });
});

describe("characters (owner, 2026-12-24, after approving 2017 q1): the older scenes' people from the same library", () => {
  const CAST: Record<string, string[]> = {
    "bagrut-1999-q2": ["worker"], "bagrut-2018-q1": ["student"], "bagrut-2019-q1": ["thrower"],
    "bagrut-2019-q3": ["rider"], "bagrut-2026-q1": ["filmer", "watcher"],
    "bagrut-2005-q5": ["jumper"], "bagrut-2018-q3": ["skater"], "bagrut-2022-q5": ["filmer"],
  };
  it("each person is a library character with its files, model, textures and credit line", async () => {
    const credits = readFileSync(join(process.cwd(), "public/characters/CREDITS.md"), "utf8");
    for (const [id, cast] of Object.entries(CAST)) {
      const sc = await load(id), m = sc.base.formula(), seen = new Set<string>();
      for (let part = 0; part < (sc.parts ?? []).length; part++) {
        const [t0] = partWindow(sc, m, part);
        for (const it of [...(sc.setting?.(m) ?? []), ...sc.frame(m, t0, part)] as Item[]) if (it.kind === "actor") seen.add(String(it.character));
      }
      expect([...seen].sort(), id).toEqual([...cast].sort());
      for (const c of cast) {
        const files = readdirSync(join(process.cwd(), "public/characters", c));
        for (const f of ["model.fbx", "body.jpg", "head.jpg"]) expect(files, `${c}/${f}`).toContain(f);
        expect(credits, c).toContain(c);
      }
    }
  });
});

describe("3D batch 10: 2012, 2011 q2–q5 and 2010 (2026-12-30)", () => {
  it("every question has a registered scene on its verified 2D model, with the same parts", async () => {
    for (const id of BATCH10) {
      const sc = await load(id);
      expect(sc.parts?.length, id).toBe(sc.base.parts.length);
      expect(sc.parts!.some((q) => q.follow), id).toBe(false);
    }
  });

  it("every moving body is exactly where the verified model puts it, in every part, at every moment", async () => {
    const a1 = await import("./scenes/bagrut-2012-q1"), a2 = await import("./scenes/bagrut-2012-q2"), a3 = await import("./scenes/bagrut-2012-q3"), a4 = await import("./scenes/bagrut-2012-q4"), a5 = await import("./scenes/bagrut-2012-q5");
    const b2 = await import("./scenes/bagrut-2011-q2"), b3 = await import("./scenes/bagrut-2011-q3"), b4 = await import("./scenes/bagrut-2011-q4");
    const c1 = await import("./scenes/bagrut-2010-q1"), c2 = await import("./scenes/bagrut-2010-q2"), c3 = await import("./scenes/bagrut-2010-q3"), c4 = await import("./scenes/bagrut-2010-q4"), c5 = await import("./scenes/bagrut-2010-q5");
    const WHERE: Record<string, (m: Model, t: number, p: number) => [string, V3][]> = {
      "bagrut-2012-q1": (m, t) => [["ball", a1.ballAt(m.state(t).b.x)]],
      "bagrut-2012-q2": (m, t, p) => [["crate", a2.crateAt(m.state(t)[p ? "up.b" : "slide.b"].x)]],
      "bagrut-2012-q3": (m, t, p) => { const k = p === 4 ? "h5" : "h10", b = m.state(Math.min(t, m.events[`${k}.land`]))[`${k}.b`]; return [["ball", a3.ballAt(b.x, b.y)]]; },
      "bagrut-2012-q4": (m, t) => [["cart1", a4.cartAt(m.state(t).a.x)], ["cart2", a4.cartAt(m.state(t).b.x + 0.03)]],
      "bagrut-2012-q5": (m, t, p) => { if (p === 2) return []; const b = m.state(t)["turn:b"]; return [["coin", a5.coinAt(b.x, b.y)]]; },
      "bagrut-2011-q2": (m, t, p) => (p === 0 || p === 5 ? [0] : [1, 2, 3]).map((n, i) => { const dl = m.state(Math.min(t, m.events[`n${n}.slip`]))[`n${n}.h`].x, e = b2.pullAt(p === 0 || p === 5 ? -0.05 : b2.laneX[i], dl); return [`handle${n}`, [e[0] + 0.03, e[1], 0]] as [string, V3]; }),
      "bagrut-2011-q3": (m, t) => [["A", b3.boxAt(m.state(t).A.x)], ["B", b3.boxAt(m.state(t).B.x)]],
      "bagrut-2011-q4": (m, t, p) => [["crate", b4.pose(p === 1 ? 0.3 : 1.1, m.state(t)[p === 1 ? "low.b" : "h11.b"].x).center]],
      "bagrut-2011-q5": (m, t) => { const b = m.state(t).b; return [["sat", [b.x * 1e-6, 0, -b.y * 1e-6]]]; },
      "bagrut-2010-q1": (m, t, p) => { const n = c1.RUN[p], s = m.state(t), q = c1.basketAt(s[`k${n}.b`].y); return [["cart", c1.cartAt(s[`k${n}.c`].x)], ["basket", [q[0], q[1] + 0.005, 0]]]; },
      "bagrut-2010-q2": (m, t) => [["bead", c2.beadAt(m.state(t).b.x, m.state(t).b.y)]],
      "bagrut-2010-q3": (m, t, p) => { const s = m.state(t), q = c3.RUN[p]; return [["m1", [s[`${q}:a`].x * 10, NaN, 0]], ["m2", [s[`${q}:b`].x * 10, NaN, 0]]]; },
      "bagrut-2010-q4": (m, t) => [["block", c4.blockAt(m.state(t).b.x, m.state(t).b.y).at]],
      "bagrut-2010-q5": (m, t) => { const b = m.state(t).b; return [["craft", [b.x * 1e-10, 0, -b.y * 1e-10]], ["earth", c5.earthAt(t)]]; },
    };
    expect(Object.keys(WHERE).sort()).toEqual([...BATCH10].sort());
    for (const [id, where] of Object.entries(WHERE)) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of allParts(sc)) {
        const [a, b] = window(sc, m, p);
        for (const t of samples(a, b, 25)) for (const [body, want] of where(m, t, p)) {
          const got = at(sc.frame(m, t, p), body);
          expect(got, `${id} part ${p}: ${body}`).toBeDefined();
          want.forEach((v, j) => { if (!Number.isNaN(v)) close(got![j], v, 1e-9); });
        }
      }
    }
  });

  it("the stops, hits and places are the question's numbers", async () => {
    const ev = async (id: string) => (await load(id)).base.formula();
    // 2012 q3: one table height for every launch, a landing further away from a higher launch; the balls of ה touch in the air
    { const m = await ev("bagrut-2012-q3"), { T_MEET } = await import("./scenes/bagrut-2012-q3"); close(m.state(0)["h5.b"].y, m.state(0)["h10.b"].y, 1e-12);
      const b = m.state(T_MEET)["h5.b"]; close(b.x, 1.4, 1e-9); expect(b.y).toBeGreaterThan(0.1); expect(T_MEET).toBeLessThan(m.events["h5.land"]); }
    // 2012 q4: the graph's 1 ms, and the speed after the hit
    { const m = await ev("bagrut-2012-q4"), { graphMs } = await import("./scenes/bagrut-2012-q4"); close(graphMs(m.events.hit), 0, 1e-9); close(graphMs(m.events.sep), 1, 1e-9); close(m.state(m.events.sep + 0.1).b.vx, 1.25, 1e-6); }
    // 2012 q5: 90 turns a minute, and the "slow rise" reaches the same frequency when the coin slips
    { const m = await ev("bagrut-2012-q5"), { angleUp } = await import("./scenes/bagrut-2012-q5"), s0 = m.state(0)["turn:b"], w = Math.hypot(s0.vx, s0.vy) / Math.hypot(s0.x, s0.y); close(w, 3 * Math.PI, 1e-9);
      const T = m.events["up:slip"], e = 1e-5; close((angleUp(T) - angleUp(T - e)) / e, w, 1e-2); }
    // 2011 q3: 0.6 m/s to the wall and back
    { const m = await ev("bagrut-2011-q3"); close(m.state(m.events.wall - 0.01).A.vx, -0.6, 1e-9); close(m.state(m.events.wall + 0.01).A.vx, 0.6, 1e-9); close(m.state(m.events.stick + 0.05).B.vx, 0, 1e-9); }
    // 2010 q4: the spring is pressed 0.1 m; the block never cuts into the track it lies on, and touches the spring from D
    { const m = await ev("bagrut-2010-q4"), sc = await load("bagrut-2010-q4"), track = (sc.setting(m).find((i) => i.id === "ABC") as Extract<Item, { kind: "track" }>).pts; close(m.state(m.events.F).b.x, 1.1, 1e-6);
      for (const t of samples(0, m.events.F, 120)) {
        const b = byId(sc.frame(m, t, 0), "block") as Extract<Item, { kind: "box" }>, c = Math.cos(b.rotZ ?? 0), s = Math.sin(b.rotZ ?? 0);
        for (const [x, y] of track) { const dx = x - b.at[0], dy = y - b.at[1], u = dx * c + dy * s, v = -dx * s + dy * c; if (Math.abs(u) < 0.09 && Math.abs(v) < 0.6) expect(v, `t ${t}`).toBeLessThan(-0.09 + 2e-3); }
        const cap = byId(sc.frame(m, t, 0), "cap") as Extract<Item, { kind: "box" }>; expect(cap.at[0] - 0.008 - (b.at[0] + 0.09)).toBeGreaterThan(-1e-9);
      } }
    // 2010 q1: the string keeps its length: the basket goes down as far as the cart goes
    { const m = await ev("bagrut-2010-q1"); for (const t of [0.1, 0.3]) for (let k = 0; k < 6; k++) close(m.state(t)[`k${k}.c`].x, -m.state(t)[`k${k}.b`].y, 1e-9); }
    // 2011 q5 and 2010 q5: A stays under the satellite; the Earth and the spacecraft keep their distance
    { const m = await ev("bagrut-2011-q5"), sc = await load("bagrut-2011-q5"); for (const t of samples(0, m.events.lap1, 12)) { const f = sc.frame(m, t, 0), A = at(f, "ptA")!, S = at(f, "sat")!; close(A[0] * S[2] - A[2] * S[0], 0, 1e-6); expect(A[0] * S[0] + A[2] * S[2]).toBeGreaterThan(0); } }
    { const m = await ev("bagrut-2010-q5"), sc = await load("bagrut-2010-q5"), d = (t: number) => { const f = sc.frame(m, t, 0), E = at(f, "earth")!, C = at(f, "craft")!; return Math.hypot(E[0] - C[0], E[2] - C[2]); }; for (const t of samples(0, 3e7, 8)) close(d(t), d(0), 1e-6); }
  });

  it("the carts, pucks and boxes never pass into each other", async () => {
    const m4 = await load("bagrut-2012-q4"), M = m4.base.formula();
    for (const t of samples(0, M.events.end, 400)) { const f = m4.frame(M, t, 0), c1 = at(f, "cart1")!, plate = at(f, "plate")!, spring = byId(f, "bumper") as Extract<Item, { kind: "spring" }>; expect(plate[0] - c1[0] - 0.2).toBeGreaterThan(-1e-9); expect(spring.to[0] - spring.from[0]).toBeGreaterThan(0); }
    const q3 = await load("bagrut-2010-q3"), m = q3.base.formula();
    for (const p of [2, 3, 4]) { const [a, b] = window(q3, m, p); for (const t of samples(a, b, 300)) { const f = q3.frame(m, t, p), x = byId(f, "m1") as Extract<Item, { kind: "disc" }>, y = byId(f, "m2") as Extract<Item, { kind: "disc" }>; expect(y.at[0] - x.at[0]).toBeGreaterThan(x.r + y.r - 1e-9); } }
  });

  it("the arrows never answer: no force where a diagram or the forces are asked, asked sizes at a fixed length", async () => {
    const NONE: [string, number[]][] = [["bagrut-2012-q1", [0, 1, 2, 3, 4]], ["bagrut-2012-q2", [0, 1, 2, 4]], ["bagrut-2012-q3", [0, 1, 2, 3, 4]], ["bagrut-2012-q4", [1, 2, 3, 4]], ["bagrut-2012-q5", [0, 1, 3]], ["bagrut-2011-q2", [0, 1, 2]],
      ["bagrut-2011-q3", [0, 1, 2, 3, 4, 5, 6, 7]], ["bagrut-2011-q4", [0, 1, 2, 3, 4]], ["bagrut-2010-q1", [0, 1, 2, 3, 5]], ["bagrut-2010-q2", [0, 1, 3, 5]], ["bagrut-2010-q3", [0, 1, 2, 3, 4, 5]], ["bagrut-2010-q4", [0, 1]]];
    for (const [id, ps] of NONE) {
      const sc = await load(id), m = sc.base.formula();
      for (const p of ps) { const [a, b] = window(sc, m, p); for (const t of samples(a, b, 20)) expect(arrows(sc.frame(m, t, p)).filter((x) => ["force", "weight", "contact", "acc", "ask"].includes(x.tone)).map((x) => x.id), `${id} ${p}`).toEqual([]); }
    }
    const FIXED: [string, string[]][] = [["bagrut-2012-q3", ["V00"]], ["bagrut-2012-q4", ["v1", "v2"]], ["bagrut-2012-q5", ["v", "f"]], ["bagrut-2011-q3", ["vB", "vC"]], ["bagrut-2011-q5", ["v", "a"]], ["bagrut-2010-q2", ["v", "w", "N"]], ["bagrut-2010-q3", ["v1", "v2"]], ["bagrut-2010-q5", ["v", "vE"]]];
    for (const [id, list] of FIXED) {
      const sc = await load(id), m = sc.base.formula(), seen = new Map<string, Set<string>>();
      for (const p of allParts(sc)) { const [a, b] = window(sc, m, p); for (const t of samples(a, b, 15)) for (const x of arrows(sc.frame(m, t, p))) if (list.includes(x.id)) { expect(x.fixed && x.per === undefined, `${id} ${x.id}`).toBe(true); seen.set(x.id, (seen.get(x.id) ?? new Set()).add(Math.hypot(...x.vec).toFixed(6))); } }
      for (const [key, ls] of seen) expect(ls.size, `${id} ${key}`).toBe(1);
      expect(seen.size, id).toBe(list.length);
    }
    // the parts that ask what happens next end before it happens
    for (const [id, p, e] of [["bagrut-2011-q3", 2, "wall"], ["bagrut-2011-q3", 7, "stick"], ["bagrut-2010-q3", 0, "s:hit"], ["bagrut-2010-q3", 1, "s:hit"], ["bagrut-2010-q4", 5, "F"]] as const) { const sc = await load(id), m = sc.base.formula(); expect(window(sc, m, p)[1], `${id} ${p}`).toBeLessThanOrEqual(m.events[e] + 1e-9); }
    // 2012 q2 ד2: a still picture of the moment F stops; friction always against the motion (2011 q4, 2010 q4 on the way back)
    { const sc = await load("bagrut-2012-q2"); close(sc.parts![4].still!, sc.base.formula().events["up.Foff"], 1e-9); }
    { const sc = await load("bagrut-2010-q4"), m = sc.base.formula(); let back = 0; for (const p of [2, 4]) { const [a, b] = window(sc, m, p); for (const t of samples(a, b, 80)) { const f = arrows(sc.frame(m, t, p)).find((x) => x.id === "f"); if (!f) continue; const v = m.state(t).b.vx; expect(f.vec[0] * v).toBeLessThan(0); if (v < 0) back++; } } expect(back).toBeGreaterThan(0); }
  });
});
