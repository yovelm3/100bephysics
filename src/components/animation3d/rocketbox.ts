import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import type { ActorItem, CharacterActor } from "./actor";
import { asset } from "./assets";
import { ACTOR_WAIST } from "@/lib/animations3d/types";

/**
 * A realistic person from the Microsoft Rocketbox library (MIT license, `public/characters/CREDITS.md`), owner's
 * choice 2026-12-24. The face is the library's invented face, never a real person's. The model is loaded once per page
 * (shared), cloned with its skeleton for each actor, and posed by hand: the library has no sports motions, so each pose
 * (today `kick`) is a few joint angles over time, set on the skeleton every frame.
 *
 * Frames: the file is in centimetres, feet on y = 0, facing +z, its right side toward −x. The actor convention is
 * height 1, facing +x, right side toward +z: the inner model turns +90° about y and scales by 1 / its height.
 */

/** A person from the library, by role: files in `public/characters/<look>/` (`model.fbx`, `body.jpg`, `head.jpg`, and
 * `hair.png` when the avatar has hair cards). Which avatar plays which role is listed in `public/characters/CREDITS.md`. */
type Look = { dir: string; file: string };
export const LOOKS = ["footballer", "worker", "student", "thrower", "rider", "filmer", "watcher", "jumper", "skater"] as const;
const lookOf = (name: string): Look => ({ dir: `/characters/${(LOOKS as readonly string[]).includes(name) ? name : "footballer"}/`, file: "model.fbx" });
/** The library names its materials `<avatar>_body`, `_head` and `_opacity` (the hair cards). */
const MAPS: [RegExp, string, boolean][] = [[/_body$/, "body.jpg", false], [/_head$/, "head.jpg", false], [/_opacity$/, "hair.png", true]];

/** A 1×1 transparent image, for texture paths inside the model file. */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const cache = new Map<string, Promise<THREE.Group>>();
function load(look: Look): Promise<THREE.Group> {
  let p = cache.get(look.dir);
  if (!p) {
    const key = look.dir;
    p = new Promise((resolve, reject) => {
      // the file names its own .tga textures: they are replaced below, so they are never fetched
      const mgr = new THREE.LoadingManager();
      mgr.setURLModifier((u) => (/\.tga$/i.test(u) ? BLANK : u));
      new FBXLoader(mgr).load(asset(look.dir + look.file), (g) => {
        const tl = new THREE.TextureLoader(), pictures: Promise<void>[] = [];
        g.traverse((o) => {
          const m = o as THREE.SkinnedMesh;
          if (!m.isMesh) return;
          m.castShadow = true;
          m.frustumCulled = false;
          const old = ([] as THREE.Material[]).concat(m.material);
          const mats = old.map((om) => {
            const spec = MAPS.find(([re]) => re.test(om.name));
            const mat = new THREE.MeshStandardMaterial({ name: om.name, roughness: 0.78, metalness: 0 });
            if (spec) {
              const [, file, alpha] = spec;
              let done = () => undefined as void;
              pictures.push(new Promise((r) => { done = r; }));
              const t = tl.load(asset(look.dir + file), () => done(), undefined, () => done());
              t.colorSpace = THREE.SRGBColorSpace;
              t.anisotropy = 4;
              mat.map = t;
              if (alpha) { mat.transparent = true; mat.alphaTest = 0.35; mat.side = THREE.DoubleSide; mat.depthWrite = false; mat.roughness = 0.6; }
            }
            om.dispose();
            return mat;
          });
          m.material = mats.length === 1 ? mats[0] : mats;
        });
        g.userData.pictures = Promise.all(pictures);
        resolve(g);
      }, undefined, reject);
    });
    cache.set(key, p);
  }
  return p;
}

const D = Math.PI / 180;
/** The ski's thickness under the boot, in the model's centimetres. */
const BLADE = 2.4;
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const lerp = (a: number, b: number, s: number) => a + (b - a) * s;
const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

/** Joint angles in degrees, in the model's frame. Sagittal swings are about x (negative = forward for a leg, back for
 * the spine); arms are lowered from the library's A-pose about z. */
type Pose = { thR: number; caR: number; ftR: number; thL: number; caL: number; ftL: number; spine: number; armR: number; armL: number; swR: number; swL: number; head: number };
const REST: Pose = { thR: 0, caR: 4, ftR: 0, thL: 0, caL: 4, ftL: 0, spine: 0, armR: 42, armL: 42, swR: 0, swL: 0, head: 0 };
/** The kick of 2017 q1, a "Panenka" chip: the right foot meets the ball at t = 0 under its back, scooping it up. */
const KEYS: [number, Pose][] = [
  [-0.35, { thR: 22, caR: 70, ftR: 25, thL: -6, caL: 22, ftL: 8, spine: -6, armR: 18, armL: 22, swR: 15, swL: -25, head: 10 }],
  [0, { thR: -38, caR: 16, ftR: -18, thL: -4, caL: 26, ftL: 10, spine: -12, armR: 14, armL: 20, swR: 20, swL: -30, head: 14 }],
  [0.22, { thR: -62, caR: 22, ftR: -10, thL: 0, caL: 20, ftL: 6, spine: -14, armR: 16, armL: 22, swR: 25, swL: -20, head: 18 }],
  [0.9, { ...REST, spine: -2, head: 16, armR: 36, armL: 36 }],
];
function poseAt(t: number): Pose {
  if (t <= KEYS[0][0]) return KEYS[0][1];
  for (let i = 1; i < KEYS.length; i++) {
    const [t1, p1] = KEYS[i];
    if (t <= t1) {
      const [t0, p0] = KEYS[i - 1], s = smooth((t - t0) / (t1 - t0));
      return Object.fromEntries(Object.keys(p0).map((k) => [k, lerp(p0[k as keyof Pose], p1[k as keyof Pose], s)])) as Pose;
    }
  }
  return KEYS[KEYS.length - 1][1];
}

export class RocketboxActor implements CharacterActor {
  readonly root = new THREE.Group();
  /** Turns about the harness ring (the item's `at`) when the person hangs from a bungee spring. */
  private pivot = new THREE.Group();
  /** The person's own frame (height 1, feet on y = 0), moved so the ring sits on the pivot when hanging. */
  private body = new THREE.Group();
  private harness = new THREE.Group();
  /** The skis, the poles, and the helmet with its goggles (2018 q3). */
  private blades: THREE.Object3D[] = [];
  private poles: THREE.Object3D[] = [];
  private helmet: THREE.Group | null = null;
  private headRest = new THREE.Quaternion();
  private inner: THREE.Group | null = null;
  private readonly look: string;
  private model: THREE.Object3D | null = null;
  private bones: Record<string, THREE.Bone> = {};
  private rest = new Map<THREE.Bone, THREE.Quaternion>();
  private restFoot = 0;
  private restFeet = new THREE.Vector3();
  private scale = 1;
  private last: ActorItem | null = null;
  private alive = true;

  constructor(look: string, ready?: () => void) {
    this.look = look;
    this.root.add(this.pivot);
    this.pivot.add(this.body);
    this.body.add(this.harness);
    this.buildHarness();
    load(lookOf(look)).then((src) => {
      if (!this.alive) return;
      // a deep clone with its own skeleton (SkeletonUtils.clone, done by hand to keep the import small)
      const m = cloneSkinned(src);
      const box = new THREE.Box3().setFromObject(m);
      this.scale = 1 / Math.max(box.max.y - box.min.y, 1);
      const inner = new THREE.Group();
      inner.rotation.y = Math.PI / 2;
      inner.scale.setScalar(this.scale);
      inner.add(m);
      m.traverse((o) => { const b = o as THREE.Bone; if (b.isBone) { this.bones[b.name] = b; this.rest.set(b, b.quaternion.clone()); } });
      this.model = m;
      this.body.add(inner);
      this.inner = inner;
      if (look === "skater") this.buildGear(inner);
      m.updateMatrixWorld(true);
      this.restFoot = this.lowY(m);
      this.restFeet = this.feet(m);
      if (this.last) this.update(this.last);
      ready?.();
      (src.userData.pictures as Promise<unknown>).then(() => ready?.());
    }).catch(() => { /* the scene still plays without the person */ });
  }

  /** The lowest point of the feet (toe and heel bones), in the model's own frame. */
  private lowY(m: THREE.Object3D) {
    const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), p = new THREE.Vector3();
    let low = Infinity;
    for (const n of ["Bip01_L_Toe0", "Bip01_L_Foot", "Bip01_R_Toe0", "Bip01_R_Foot"]) {
      const b = this.bones[n];
      if (b) { b.getWorldPosition(p).applyMatrix4(inv); low = Math.min(low, p.y); }
    }
    return low;
  }
  /** The middle of the two feet, in the model's own frame. */
  private feet(m: THREE.Object3D) { return this.at("Bip01_L_Foot", m).add(this.at("Bip01_R_Foot", m)).divideScalar(2); }
  private supportY(m: THREE.Object3D, both: boolean) {
    const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), p = new THREE.Vector3();
    let low = Infinity;
    for (const n of both ? ["Bip01_L_Toe0", "Bip01_L_Foot", "Bip01_R_Toe0", "Bip01_R_Foot"] : ["Bip01_L_Toe0", "Bip01_L_Foot"]) { const b = this.bones[n]; if (b) { b.getWorldPosition(p).applyMatrix4(inv); low = Math.min(low, p.y); } }
    return low;
  }

  /** A bungee harness (2005 q5): a dark webbing belt, two leg loops and a steel ring in front of the waist, where the
   * spring is tied (`ACTOR_WAIST`, the point the scene puts on the model). Placed on the posed body every frame. */
  private buildHarness() {
    const web = new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.85 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.3, metalness: 0.8 });
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 8, 28), web);
    belt.name = "belt"; belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.72, 1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 20), steel);
    ring.name = "ring";
    const legs = [0, 1].map((i) => { const o = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 8, 22), web); o.name = `leg${i}`; return o; });
    this.harness.add(belt, ring, ...legs);
    for (const o of this.harness.children) o.castShadow = true;
    this.harness.visible = false;
  }
  /**
   * The ski gear of 2018 q3 (owner, 2026-12-30), in the model's own centimetres (x to its side, y up, z forward): two skis
   * with turned-up tips, a pole in each hand, and a racing-yellow helmet with dark goggles.
   */
  private buildGear(inner: THREE.Group) {
    const mat = (color: number, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const yellow = mat(0xf2c230, 0.35), dark = mat(0x1d232b, 0.45), metal = mat(0xc9ced5, 0.3, 0.7), lens = mat(0x23303f, 0.08, 0.3);
    const part = (geo: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, p: [number, number, number] = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.castShadow = true; to.add(o); return o; };
    for (let i = 0; i < 2; i++) {
      const ski = new THREE.Group(), side = new THREE.Shape();
      // the ski from the side: flat, with a turned-up tip
      side.moveTo(-72, 0); side.lineTo(78, 0); side.quadraticCurveTo(92, 1, 101, 13); side.lineTo(99, 14.5); side.quadraticCurveTo(90, 4, 77, BLADE); side.lineTo(-72, BLADE);
      part(new THREE.ExtrudeGeometry(side, { depth: 9, bevelEnabled: false }).translate(0, 0, -4.5).rotateY(-Math.PI / 2), yellow, ski);
      part(new THREE.BoxGeometry(6, 1.6, 30), dark, ski, [0, BLADE + 0.4, 4]);
      inner.add(ski); this.blades.push(ski);
      const pole = new THREE.Group();
      part(new THREE.CylinderGeometry(0.9, 0.7, 108, 8).translate(0, -54, 0), metal, pole);
      part(new THREE.CylinderGeometry(1.7, 1.5, 13, 10), dark, pole);
      part(new THREE.CylinderGeometry(5, 5, 1, 16), dark, pole, [0, -101, 0]);
      inner.add(pole); this.poles.push(pole);
    }
    const h = new THREE.Group();
    part(new THREE.SphereGeometry(12.4, 28, 18, 0, 2 * Math.PI, 0, 1.75), yellow, h, [0, 10, 0.5]).scale.set(0.92, 1.05, 1.1);
    part(new THREE.CylinderGeometry(10.6, 10.6, 6.4, 24, 1, false, -1.05, 2.1), lens, h, [0, 7.6, 1.6]);
    part(new THREE.CylinderGeometry(12.2, 12.2, 2.6, 28, 1, true), dark, h, [0, 7.8, 0.3]).scale.set(0.93, 1, 1.08);
    inner.add(h); this.helmet = h;
    this.headRest.copy(this.inInner("Bip01_Head").q);
  }
  /** A bone's place and turn in the gear's frame. */
  private inInner(name: string) {
    const inner = this.inner!, b = this.bones[name];
    inner.updateWorldMatrix(true, true);
    const q = inner.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    return { p: inner.worldToLocal(b.getWorldPosition(new THREE.Vector3())), q };
  }
  private placeHarness(m: THREE.Object3D) {
    this.root.updateMatrixWorld(true);
    const inBody = (n: string) => this.body.worldToLocal(this.bones[n].getWorldPosition(new THREE.Vector3()));
    const pelvis = inBody("Bip01_Pelvis"), spine = inBody("Bip01_Spine");
    const belt = this.harness.getObjectByName("belt")!, ring = this.harness.getObjectByName("ring")!;
    belt.position.copy(pelvis.clone().lerp(spine, 0.6));
    const up = spine.clone().sub(pelvis).normalize();
    belt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    belt.rotateX(Math.PI / 2);
    ring.position.set(...ACTOR_WAIST);
    ring.rotation.set(0, Math.PI / 2, 0);
    (["L", "R"] as const).forEach((side, i) => {
      const a = inBody(`Bip01_${side}_Thigh`), b = inBody(`Bip01_${side}_Calf`), o = this.harness.getObjectByName(`leg${i}`)!;
      o.position.copy(a.clone().lerp(b, 0.22));
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
    });
    void m;
  }
  private placeGear() {
    if (!this.inner || !this.helmet) return;
    (["L", "R"] as const).forEach((side, i) => {
      const heel = this.inInner(`Bip01_${side}_Foot`).p, toe = this.inInner(`Bip01_${side}_Toe0`).p;
      this.blades[i].position.set((heel.x + toe.x) / 2, 0, (heel.z + toe.z) / 2);
      // the pole trails back from the fist, its tip just over the snow
      const hand = this.inInner(`Bip01_${side}_Hand`).p, down = Math.min(0.95, Math.max(0.2, (hand.y - 4) / 108));
      this.poles[i].position.copy(hand);
      this.poles[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -down, -Math.sqrt(1 - down * down)));
    });
    const head = this.inInner("Bip01_Head");
    this.helmet.position.copy(head.p);
    this.helmet.quaternion.copy(head.q.multiply(this.headRest.clone().invert()));
  }

  /** Turns a bone by `deg` about an axis given in the model's frame. */
  private turn(name: string, axis: THREE.Vector3, deg: number) {
    if (deg) this.turnQ(name, new THREE.Quaternion().setFromAxisAngle(axis, deg * D));
  }
  /** Turns a bone by a rotation given in the model's frame. */
  private turnQ(name: string, q: THREE.Quaternion) {
    const b = this.bones[name], m = this.model;
    if (!b || !m) return;
    // the parent's rotation relative to the model
    const pq = new THREE.Quaternion();
    for (let o = b.parent; o && o !== m; o = o.parent) pq.premultiply(o.quaternion);
    b.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
  }
  /** A bone's place in the model's frame. */
  private at(name: string, m: THREE.Object3D) {
    return this.bones[name].getWorldPosition(new THREE.Vector3()).applyMatrix4(new THREE.Matrix4().copy(m.matrixWorld).invert());
  }
  /** Brings a hand to `target` (model frame): a few rounds of cyclic coordinate descent on forearm and upper arm. */
  private reach(side: "L" | "R", target: THREE.Vector3, m: THREE.Object3D) {
    const hand = `Bip01_${side}_Hand`, chain = [`Bip01_${side}_Forearm`, `Bip01_${side}_UpperArm`];
    for (let k = 0; k < 10; k++) for (const j of chain) {
      m.updateMatrixWorld(true);
      const o = this.at(j, m), a = this.at(hand, m).sub(o), b = target.clone().sub(o);
      if (a.lengthSq() < 1e-6 || b.lengthSq() < 1e-6) continue;
      const q = new THREE.Quaternion().setFromUnitVectors(a.normalize(), b.normalize());
      // small steps keep the elbow from flipping
      this.turnQ(j, new THREE.Quaternion().slerp(q, 0.6));
    }
    m.updateMatrixWorld(true);
  }

  update(it: ActorItem) {
    this.last = it;
    const yaw = it.yaw !== undefined ? it.yaw : it.facing === 1 ? 0 : it.facing === -1 ? Math.PI : -Math.PI / 2;
    this.root.position.set(...it.at);
    this.root.rotation.set(0, yaw, it.tilt ?? 0, "ZYX"); // turned to face its way, then square to the slope
    this.root.scale.setScalar(it.height);
    // hanging from the spring: turn about the harness ring, which is `at` (as the drawn person of the pilot did)
    this.pivot.rotation.set(0, 0, it.harness ? -(it.lean ?? 0) : 0);
    if (it.harness) this.body.position.set(-ACTOR_WAIST[0], -ACTOR_WAIST[1], -ACTOR_WAIST[2]);
    else this.body.position.set(0, 0, 0);
    this.harness.visible = !!it.harness;
    const m = this.model;
    if (!m) return;
    // the bones are measured in world space below: the person must already stand at this moment's place, or the feet are
    // set by the last frame's height (a skater going down a track then floats above it, 2018 q3)
    this.root.updateWorldMatrix(true, true);
    for (const [b, q] of this.rest) b.quaternion.copy(q);
    // the hands' targets in the person's own frame (height 1, facing +x, right toward +z), the left hand first
    let hands: THREE.Vector3[] | null = null;
    if (it.pose === "reach" && it.hands) {
      const back = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
      hands = it.hands.map((p) => new THREE.Vector3(...p).sub(new THREE.Vector3(...it.at)).divideScalar(it.height).applyQuaternion(back));
      if (hands[0].z > hands[1].z) hands.reverse();
    }
    const P = it.pose === "kick" ? poseAt(it.phase ?? 0) : { ...REST };
    if (it.pose === "fall") {
      // falling on the bungee: arms up and out, legs a little bent, feet still level (so the soles mark the feet)
      Object.assign(P, { armR: -105, armL: -105, swR: -10, swL: -10, thR: -14, caR: 22, ftR: -8, thL: -8, caL: 16, ftL: -8, spine: 4, head: 6 });
    } else if (this.look === "skater" && it.pose === "stand") {
      // gliding on skis: knees bent, leaning forward from the hips, the hands in front with the poles, the skis flat
      Object.assign(P, { armR: 34, armL: 34, swR: 38, swL: 38, thR: -44, caR: 66, ftR: -22, thL: -44, caL: 66, ftL: -22, spine: 34, head: 30 });
    }
    if (hands) {
      // low hands: lean forward from the hips and bend the knees, as a person pressing on a crate does
      const low = smooth((0.62 - (hands[0].y + hands[1].y) / 2) / 0.3), far = smooth((Math.max(hands[0].x, hands[1].x) - 0.3) / 0.25);
      P.spine = 38 * low + 10 * far;
      P.thR = P.thL = -32 * low; P.caR = P.caL = 4 + 60 * low; P.ftR = P.ftL = -26 * low;
      P.armR = P.armL = 30;
    }
    // top down, so each turn is about the axis as the parent now stands
    this.turn("Bip01_Spine", X, P.spine);
    this.turn("Bip01_Head", X, P.head * -0.5);
    this.turn("Bip01_R_UpperArm", Z, P.armR);
    this.turn("Bip01_L_UpperArm", Z, -P.armL);
    this.turn("Bip01_R_UpperArm", X, -P.swR);
    this.turn("Bip01_L_UpperArm", X, -P.swL);
    const bend = this.helmet && it.pose === "stand" ? -48 : -12;
    this.turn("Bip01_R_Forearm", X, bend);
    this.turn("Bip01_L_Forearm", X, bend);
    this.turn("Bip01_R_Thigh", X, P.thR);
    this.turn("Bip01_R_Calf", X, P.caR);
    this.turn("Bip01_R_Foot", X, P.ftR);
    this.turn("Bip01_L_Thigh", X, P.thL);
    this.turn("Bip01_L_Calf", X, P.caL);
    this.turn("Bip01_L_Foot", X, P.ftL);
    // keep the standing foot (both feet, unless kicking) on the ground: bent knees lower the body
    m.position.set(0, 0, 0);
    m.updateMatrixWorld(true);
    m.position.y = this.restFoot - this.supportY(m, it.pose !== "kick") + (this.blades.length ? BLADE : 0);
    m.updateMatrixWorld(true);
    // the soles do not slide: when the person leans or bends, the hips move over the feet, not the feet under the hips
    if (it.pose !== "kick" && !it.harness) { const f = this.feet(m); m.position.x = this.restFeet.x - f.x; m.position.z = this.restFeet.z - f.z; m.updateMatrixWorld(true); }
    this.placeGear();
    if (it.harness) this.placeHarness(m);
    if (hands) {
      // into the model's frame: x_model = −z, z_model = x (the inner turn), in centimetres, less the lift above
      const toModel = (h: THREE.Vector3) => new THREE.Vector3(-h.z, h.y, h.x).divideScalar(this.scale).sub(m.position);
      this.reach("L", toModel(hands[0]), m);
      this.reach("R", toModel(hands[1]), m);
    }
  }

  dispose() {
    this.alive = false;
    this.model?.traverse((o) => {
      const s = o as THREE.SkinnedMesh;
      if (s.isSkinnedMesh) s.skeleton.dispose();
    });
  }
}

/** Clones a skinned model so each copy has its own bones (as `SkeletonUtils.clone`). Geometry and materials stay shared. */
function cloneSkinned(src: THREE.Object3D): THREE.Object3D {
  const map = new Map<THREE.Object3D, THREE.Object3D>();
  const copy = src.clone(true);
  const a: THREE.Object3D[] = [], b: THREE.Object3D[] = [];
  src.traverse((o) => a.push(o));
  copy.traverse((o) => b.push(o));
  a.forEach((o, i) => map.set(o, b[i]));
  a.forEach((o, i) => {
    const s = o as THREE.SkinnedMesh;
    if (!s.isSkinnedMesh) return;
    const c = b[i] as THREE.SkinnedMesh;
    const bones = s.skeleton.bones.map((bn) => map.get(bn) as THREE.Bone);
    c.bind(new THREE.Skeleton(bones, s.skeleton.boneInverses), s.bindMatrix);
  });
  return copy;
}
