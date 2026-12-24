import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import type { ActorItem, CharacterActor } from "./actor";

/**
 * A realistic person from the Microsoft Rocketbox library (MIT license, `public/characters/CREDITS.md`), owner's
 * choice 2026-12-24. The face is the library's invented face, never a real person's. The model is loaded once per page
 * (shared), cloned with its skeleton for each actor, and posed by hand: the library has no sports motions, so each pose
 * (today `kick`) is a few joint angles over time, set on the skeleton every frame.
 *
 * Frames: the file is in centimetres, feet on y = 0, facing +z, its right side toward −x. The actor convention is
 * height 1, facing +x, right side toward +z: the inner model turns +90° about y and scales by 1 / its height.
 */

type Look = { dir: string; file: string; maps: Record<string, { map: string; alpha?: boolean }> };

const LOOKS: Record<string, Look> = {
  /** A footballer (2017 q1): library avatar Male_Adult_01, the shirt repainted as a plain racing-yellow jersey and
   * the shorts black (never an arrow color), the library's sneakers. */
  footballer: {
    dir: "/characters/footballer/", file: "footballer.fbx",
    maps: { m002_body: { map: "body.jpg" }, m002_head: { map: "head.jpg" }, m002_opacity: { map: "hair.png", alpha: true } },
  },
};

/** A 1×1 transparent image, for texture paths inside the model file. */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const cache = new Map<string, Promise<THREE.Group>>();
function load(look: Look): Promise<THREE.Group> {
  let p = cache.get(look.file);
  if (!p) {
    p = new Promise((resolve, reject) => {
      // the file names its own .tga textures: they are replaced below, so they are never fetched
      const mgr = new THREE.LoadingManager();
      mgr.setURLModifier((u) => (/\.tga$/i.test(u) ? BLANK : u));
      new FBXLoader(mgr).load(look.dir + look.file, (g) => {
        const tl = new THREE.TextureLoader();
        g.traverse((o) => {
          const m = o as THREE.SkinnedMesh;
          if (!m.isMesh) return;
          m.castShadow = true;
          m.frustumCulled = false;
          const old = ([] as THREE.Material[]).concat(m.material);
          const mats = old.map((om) => {
            const spec = look.maps[om.name];
            const mat = new THREE.MeshStandardMaterial({ name: om.name, roughness: 0.78, metalness: 0 });
            if (spec) {
              const t = tl.load(look.dir + spec.map);
              t.colorSpace = THREE.SRGBColorSpace;
              t.anisotropy = 4;
              mat.map = t;
              if (spec.alpha) { mat.transparent = true; mat.alphaTest = 0.35; mat.side = THREE.DoubleSide; mat.depthWrite = false; mat.roughness = 0.6; }
            }
            om.dispose();
            return mat;
          });
          m.material = mats.length === 1 ? mats[0] : mats;
        });
        resolve(g);
      }, undefined, reject);
    });
    cache.set(look.file, p);
  }
  return p;
}

const D = Math.PI / 180;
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
  private model: THREE.Object3D | null = null;
  private bones: Record<string, THREE.Bone> = {};
  private rest = new Map<THREE.Bone, THREE.Quaternion>();
  private restFoot = 0;
  private scale = 1;
  private last: ActorItem | null = null;
  private alive = true;

  constructor(look: string) {
    load(LOOKS[look] ?? LOOKS.footballer).then((src) => {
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
      this.root.add(inner);
      m.updateMatrixWorld(true);
      this.restFoot = this.lowY(m);
      if (this.last) this.update(this.last);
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
  private supportY(m: THREE.Object3D) {
    const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), p = new THREE.Vector3();
    let low = Infinity;
    for (const n of ["Bip01_L_Toe0", "Bip01_L_Foot"]) { const b = this.bones[n]; if (b) { b.getWorldPosition(p).applyMatrix4(inv); low = Math.min(low, p.y); } }
    return low;
  }

  /** Turns a bone by `deg` about an axis given in the model's frame. */
  private turn(name: string, axis: THREE.Vector3, deg: number) {
    const b = this.bones[name], m = this.model;
    if (!b || !m || !deg) return;
    // the parent's rotation relative to the model
    const pq = new THREE.Quaternion();
    for (let o = b.parent; o && o !== m; o = o.parent) pq.premultiply(o.quaternion);
    const q = new THREE.Quaternion().setFromAxisAngle(axis, deg * D);
    const local = pq.clone().invert().multiply(q).multiply(pq);
    b.quaternion.premultiply(local);
  }

  update(it: ActorItem) {
    this.last = it;
    const yaw = it.yaw !== undefined ? it.yaw : it.facing === 1 ? 0 : it.facing === -1 ? Math.PI : -Math.PI / 2;
    this.root.position.set(...it.at);
    this.root.rotation.set(0, yaw, 0);
    this.root.scale.setScalar(it.height);
    const m = this.model;
    if (!m) return;
    for (const [b, q] of this.rest) b.quaternion.copy(q);
    const P = it.pose === "kick" ? poseAt(it.phase ?? 0) : REST;
    // top down, so each turn is about the axis as the parent now stands
    this.turn("Bip01_Spine", X, P.spine);
    this.turn("Bip01_Head", X, P.head * -0.5);
    this.turn("Bip01_R_UpperArm", Z, P.armR);
    this.turn("Bip01_L_UpperArm", Z, -P.armL);
    this.turn("Bip01_R_UpperArm", X, -P.swR);
    this.turn("Bip01_L_UpperArm", X, -P.swL);
    this.turn("Bip01_R_Forearm", X, -12);
    this.turn("Bip01_L_Forearm", X, -12);
    this.turn("Bip01_R_Thigh", X, P.thR);
    this.turn("Bip01_R_Calf", X, P.caR);
    this.turn("Bip01_R_Foot", X, P.ftR);
    this.turn("Bip01_L_Thigh", X, P.thL);
    this.turn("Bip01_L_Calf", X, P.caL);
    this.turn("Bip01_L_Foot", X, P.ftL);
    // keep the standing foot on the grass: the bent knee lowers the body
    m.position.y = 0;
    m.updateMatrixWorld(true);
    m.position.y = this.restFoot - this.supportY(m);
    m.updateMatrixWorld(true);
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
