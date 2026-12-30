import { readFileSync } from "node:fs";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { SCENES3D } from "@/lib/animations3d/scenes";
import { partWindow } from "@/lib/animations3d/scenes/_kit";
import type { ActorItem } from "./actor";
import { RocketboxActor } from "./rocketbox";

/**
 * A person's feet are where the scene puts them, at any moment, also after a jump in time (starting over, a slow phone
 * that draws few pictures a second). Found 2026-12-30: the skater of 2018 q3 floated above her track, because the feet
 * were set by the height of the picture before.
 */
beforeAll(() => {
  // the model from the disk, without its pictures (node has no page to draw them on)
  vi.spyOn(FBXLoader.prototype, "load").mockImplementation(function (this: FBXLoader, url, done) {
    const f = readFileSync(`public${url}`);
    done(this.parse(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer, ""));
  });
  vi.spyOn(THREE.TextureLoader.prototype, "load").mockImplementation(((_: string, done?: (t: THREE.Texture) => void) => { const t = new THREE.Texture(); done?.(t); return t; }) as never);
});

/** The lowest foot bone in the picture, less the person's own `at`, in heights of the person. */
const spot = (a: RocketboxActor) => {
  const p = new THREE.Vector3();
  a.root.traverse((o) => { if (/^Bip01_[LR]_Foot$/.test(o.name)) p.add(o.getWorldPosition(new THREE.Vector3())); });
  return p.divideScalar(2).setY(0); // the ankles rise a little when the knees bend: only the place on the floor counts
};
const sole = (a: RocketboxActor, it: ActorItem) => {
  a.update({ ...it, tilt: 0 }); // a skier leans with the track: the soles are measured straight up from it
  a.root.updateMatrixWorld(true);
  let low = Infinity;
  a.root.traverse((o) => { if (/^Bip01_[LR]_(Toe0|Foot)$/.test(o.name)) low = Math.min(low, o.getWorldPosition(new THREE.Vector3()).y); });
  return (low - it.at[1]) / it.height;
};

describe("a person stands where the scene says", () => {
  it("in every question with people", async () => {
    const seen = new Set<string>();
    for (const [id, load] of Object.entries(SCENES3D)) {
    const { scene } = await load(), m = scene.base.formula();
    for (let p = 0; p < scene.base.parts.length; p++) {
      const [t0, t1] = partWindow(scene, m, p);
      const who = (u: number) => scene.frame(m, t0 + (t1 - t0) * u, p).find((i) => i.kind === "actor") as ActorItem | undefined;
      const first = who(0);
      if (!first || first.harness || !first.character) continue;
      const a = new RocketboxActor(first.character);
      await new Promise((r) => setTimeout(r, 0));
      const soles = [0, 0.4, 0.9, 0.1].map((u) => sole(a, who(u)!));
      for (const s of soles) { expect(s, `${id} part ${p}`).toBeCloseTo(soles[0], 4); expect(Math.abs(s)).toBeLessThan(0.08); }
      // a person whose place does not change does not slide on the floor either, however the hands move
      if (first.pose === "reach" && first.at.every((x, j) => x === who(0.9)!.at[j])) {
        a.update(first); a.root.updateMatrixWorld(true); const p0 = spot(a);
        a.update(who(0.9)!); a.root.updateMatrixWorld(true);
        expect(spot(a).distanceTo(p0) / first.height, `${id} part ${p}: the feet slide`).toBeLessThan(0.004);
      }
      a.dispose();
      seen.add(id);
    }
    }
    expect([...seen]).toEqual(expect.arrayContaining(["bagrut-2018-q3", "bagrut-2019-q3", "bagrut-2024-q2"]));
  }, 60000);
});
