import { readFileSync, statSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { CAT_STRIDE } from "@/lib/animations3d/types";
import { CAT_LEN, gaitAt, STRIDE } from "@/lib/animations3d/scenes/bagrut-2016-q1";

/** The cat's file without its pictures (there is no browser here to open them). */
async function cat(): Promise<GLTF> {
  const b = readFileSync("public/characters/siamese/model.glb"), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString());
  delete j.images; delete j.textures; delete j.samplers;
  j.materials = j.materials.map((m: { name: string }) => ({ name: m.name }));
  let s = JSON.stringify(j); s += " ".repeat((4 - (Buffer.byteLength(s) % 4)) % 4);
  const js = Buffer.from(s), head = Buffer.alloc(20), rest = b.subarray(20 + n);
  b.copy(head, 0, 0, 20); head.writeUInt32LE(20 + js.length + rest.length, 8); head.writeUInt32LE(js.length, 12);
  const all = Buffer.concat([head, js, rest]);
  return new GLTFLoader().parseAsync(all.buffer.slice(all.byteOffset, all.byteOffset + all.length) as ArrayBuffer, "");
}

describe("2016 q1: a real cat in a living room", () => {
  it("while the cat walks, a paw on the floor stays where it is", async () => {
    const g = await cat(), mx = new THREE.AnimationMixer(g.scene), c = g.animations.find((a) => a.name === "Walk")!, N = 240;
    mx.clipAction(c).play();
    const LEN = 0.5061, stride = CAT_STRIDE * LEN, v = new THREE.Vector3();
    for (const paw of ["Front_Paw_L", "Front_Paw_R", "Hind_Paw_L", "Hind_Paw_R"]) {
      const o = g.scene.getObjectByName(paw)!, p: [number, number][] = [];
      for (let i = 0; i < N; i++) { mx.setTime((c.duration * i) / N); g.scene.updateMatrixWorld(true); o.getWorldPosition(v); p.push([v.z + (stride * i) / N, v.y]); }
      const low = Math.min(...p.map((q) => q[1])), down = p.map((q) => q[1] < low + 0.0012);
      // the longest stretch on the floor, over the end of the cycle too
      let best: number[] = [], run: number[] = [];
      for (let i = 0; i < 2 * N; i++) { if (down[i % N]) { run.push(p[i % N][0] + (i >= N ? stride : 0)); if (run.length > best.length && run.length <= N) best = run.slice(); } else run = []; }
      expect(best.length / N, paw).toBeGreaterThan(0.3);
      // it moves less than 4 % of a step there
      expect((Math.max(...best) - Math.min(...best)) / stride, paw).toBeLessThan(0.04);
    }
  });
  it("it stands at A and at B, walks in between, and takes whole steps", () => {
    expect([gaitAt(0), gaitAt(13), gaitAt(6)]).toEqual([0, 0, 1]);
    expect(13 / STRIDE).toBeCloseTo(16, 9);
    expect(STRIDE / CAT_LEN).toBeCloseTo(CAT_STRIDE, 12);
  });
  it("the files stay light for a phone, and the credits are there", () => {
    const kb = (f: string) => statSync(f).size / 1024, room = ["sofa.glb", "chair.glb", "table.glb", "plant.glb", "floor.jpg", "floor-normal.jpg"].map((f) => kb(`public/rooms/living/${f}`));
    expect(kb("public/characters/siamese/model.glb")).toBeLessThan(1000);
    expect(room.reduce((a, b) => a + b, 0)).toBeLessThan(1200);
    const c = readFileSync("public/characters/CREDITS.md", "utf8");
    for (const w of ["Siamese Cat", "vinish.dev", "CC BY 4.0", "Changes"]) expect(c).toContain(w);
    expect(readFileSync("public/rooms/CREDITS.md", "utf8")).toContain("CC0");
  });
});
