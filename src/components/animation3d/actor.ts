import * as THREE from "three";
import { ACTOR_WAIST, type Item } from "@/lib/animations3d/types";
import { RocketboxActor } from "./rocketbox";

/**
 * The characters of the 3D scenes. A scene only says where a character stands, how tall it is and what its hands do
 * (an `actor` item); the character itself is a `CharacterActor`, picked by name. Today there is one, a realistic person;
 * a site mascot can later be added here and play every role without changing any scene.
 */
export type ActorItem = Extract<Item, { kind: "actor" }>;

export interface CharacterActor {
  /** The object to add to the scene (its transform is set by `update`). */
  readonly root: THREE.Object3D;
  /** Places and poses the character for this frame. */
  update(it: ActorItem): void;
  dispose(): void;
}

export const ACTORS: Record<string, (ready?: () => void) => CharacterActor> = {
  human: () => new HumanActor(),
  /** A figure skater (owner, 2026-12-21, from his reference photo, 2018 q3), a library person since 2026-12-24: a light-
   * blue top (never the cobalt of a velocity arrow), skin-tone tights, white skate boots with steel blades, gliding with
   * her arms out. */
  skater: (ready) => new RocketboxActor("skater", ready),
  /** A footballer from the Rocketbox library (owner, 2026-12-24): a realistic invented person in a yellow jersey. */
  footballer: (ready) => new RocketboxActor("footballer", ready),
  /** The people of the older scenes (owner, 2026-12-24, after approving the 2017 q1 sample): realistic invented
   * people from the same library, each in everyday clothes that are never an arrow's color. */
  worker: (ready) => new RocketboxActor("worker", ready),
  student: (ready) => new RocketboxActor("student", ready),
  thrower: (ready) => new RocketboxActor("thrower", ready),
  rider: (ready) => new RocketboxActor("rider", ready),
  filmer: (ready) => new RocketboxActor("filmer", ready),
  watcher: (ready) => new RocketboxActor("watcher", ready),
  /** Yitzhak on the bungee (2005 q5): a man in a grey hoodie and sneakers, with a webbing harness and a steel ring. */
  jumper: (ready) => new RocketboxActor("jumper", ready),
  /** Alice and Coral on their planet (2012 q1): white space suits with a gold visor and a pack, drawn in code. */
  astronaut: () => new HumanActor("astronaut"),
};
export const createActor = (character?: string, ready?: () => void): CharacterActor => (ACTORS[character ?? "human"] ?? ACTORS.human)(ready);

// ───────────── a realistic person: natural proportions (height 1), facing +x, right side toward +z ─────────────

const HIP_Y = 0.53, HIP_Z = 0.056, THIGH = 0.245, SHIN = 0.245, SPINE = 0.29, SH_Z = 0.118, UPPER = 0.175, FORE = 0.17;
const Y = new THREE.Vector3(0, 1, 0);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { const c = clamp01(x); return c * c * (3 - 2 * c); };

/** Two-bone reach (thigh–shin, upper arm–forearm): the middle joint bends toward `pole`. The end always meets the target. */
function twoBone(a: THREE.Vector3, target: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
  const d = target.clone().sub(a), dist = Math.max(d.length(), 1e-6), dir = d.clone().divideScalar(dist);
  // a target farther than the limb: the limb stretches a little (never visible as a gap between hand and body)
  const s = dist > (l1 + l2) * 0.999 ? dist / ((l1 + l2) * 0.999) : 1;
  const L1 = l1 * s, L2 = l2 * s;
  const along = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
  const side = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
  if (side.lengthSq() < 1e-9) side.set(0, -1, 0);
  side.normalize();
  return a.clone().add(dir.multiplyScalar(along)).add(side.multiplyScalar(h));
}

type Joints = {
  pelvis: THREE.Vector3; lean: number; headLean: number;
  hip: THREE.Vector3[]; knee: THREE.Vector3[]; ankle: THREE.Vector3[];
  shoulder: THREE.Vector3[]; elbow: THREE.Vector3[]; hand: THREE.Vector3[]; neck: THREE.Vector3; head: THREE.Vector3;
};

/** The pose, in the person's own units. `hands` (reach) are targets for the left (−z) and right (+z) hands. */
function solve(pose: ActorItem["pose"], hands: THREE.Vector3[] | null, glide = false): Joints {
  let crouch = 0, lean = 0, handT: THREE.Vector3[];
  let ankle = [V(0, 0.04, -0.08), V(0.02, 0.04, 0.085)];
  if (pose === "reach" && hands) {
    // low hands: bend the knees, sit back and lean forward (a squat); high hands: stand tall
    const low = Math.min(hands[0].y, hands[1].y);
    crouch = smooth((0.78 - low) / 0.78);
    lean = 1.5 * crouch + 0.08;
    handT = hands;
    ankle = [V(0, 0.04, -0.08 - 0.03 * crouch), V(0, 0.04, 0.08 + 0.03 * crouch)];
  } else if (pose === "fall") {
    // falling: arms up and out, legs a little bent
    handT = [V(0.05, 1.0, -0.36), V(0.05, 1.0, 0.36)];
    ankle = [V(-0.04, 0.07, -0.075), V(-0.02, 0.07, 0.075)];
  } else if (glide) {
    // gliding on skates: knees a little bent, a slight forward lean, arms held out to the sides
    handT = [V(0.12, 0.74, -0.44), V(0.1, 0.78, 0.44)];
    crouch = 0.12; lean = 0.12;
    ankle = [V(-0.03, 0.06, -0.07), V(0.05, 0.06, 0.07)];
  } else {
    // standing, relaxed: weight a little on one leg, arms by the sides
    handT = [V(0.03, 0.47, -0.17), V(0.04, 0.47, 0.17)];
  }
  const pelvis = V(-0.12 * crouch, HIP_Y - 0.31 * crouch, 0);
  const up = V(Math.sin(lean), Math.cos(lean), 0);
  const hip = [V(pelvis.x, pelvis.y, -HIP_Z), V(pelvis.x, pelvis.y, HIP_Z)];
  const knee = hip.map((h, i) => twoBone(h, ankle[i], THIGH, SHIN, V(1, 0, i ? 0.25 : -0.25)));
  const shC = pelvis.clone().add(up.clone().multiplyScalar(SPINE));
  const shoulder = [shC.clone().setZ(-SH_Z), shC.clone().setZ(SH_Z)];
  const elbow = shoulder.map((s, i) => twoBone(s, handT[i], UPPER, FORE, V(-0.35, -1, i ? 0.7 : -0.7)));
  // the head turns up a little from the back, to look where the hands go
  const headLean = lean * 0.55;
  const neck = shC.clone().add(up.clone().multiplyScalar(0.03));
  const head = neck.clone().add(V(Math.sin(headLean), Math.cos(headLean), 0).multiplyScalar(0.085));
  return { pelvis, lean, headLean, hip, knee, ankle, shoulder, elbow, hand: handT, neck, head };
}

const COLORS = { skin: 0xc68d6a, shirt: 0x7a3b4f, jeans: 0x56708d, shoe: 0xeef0f2, sole: 0x5b6470, hair: 0x352720, lips: 0x9a5a4a, eye: 0x1f1a17, strap: 0x1f2937, steel: 0xc7ccd2 };
/** The skater's outfit: a light-blue dress (never the cobalt of a velocity arrow), tights, white boots, steel blades. */
const SKATER = { ...COLORS, skin: 0xe2b394, shirt: 0xa9d8f2, jeans: 0xe9c3a6, shoe: 0xfbfbfd, sole: 0xd5dbe2, hair: 0x5a3a24, lips: 0xb8606a };

/** A space suit: white cloth, grey joints and boots; the face is behind a gold visor. */
const SUIT = { ...COLORS, skin: 0xeef1f4, shirt: 0xeef1f4, jeans: 0xe4e8ec, shoe: 0xb9c0c8, sole: 0x6b7480, strap: 0x6b7480 };

class HumanActor implements CharacterActor {
  readonly root = new THREE.Group();
  private pivot = new THREE.Group();
  private body = new THREE.Group();
  private mats: Record<keyof typeof COLORS, THREE.MeshStandardMaterial>;
  private geos: THREE.BufferGeometry[] = [];
  private parts: Record<string, THREE.Object3D> = {};
  private harness = new THREE.Group();

  constructor(private readonly style: "casual" | "skater" | "astronaut" = "casual") {
    const palette = style === "skater" ? SKATER : style === "astronaut" ? SUIT : COLORS;
    this.mats = Object.fromEntries(Object.entries(palette).map(([k, c]) => [k, new THREE.MeshStandardMaterial({
      color: c, roughness: k === "steel" ? 0.3 : k === "hair" ? 0.55 : k === "skin" ? 0.62 : 0.88, metalness: k === "steel" ? 0.85 : 0,
    })])) as HumanActor["mats"];
    this.root.add(this.pivot);
    this.pivot.add(this.body);
    this.build();
  }

  private geo<T extends THREE.BufferGeometry>(g: T) { this.geos.push(g); return g; }
  private mesh(name: string, g: THREE.BufferGeometry, m: keyof typeof COLORS, parent: THREE.Object3D = this.body) {
    const o = new THREE.Mesh(g, this.mats[m]);
    o.castShadow = true; o.name = name;
    parent.add(o);
    this.parts[name] = o;
    return o;
  }

  /** A limb segment: a tapered cylinder from 0 to 1 along y, stretched between two joints each frame. */
  private limb(name: string, r0: number, r1: number, m: keyof typeof COLORS) {
    return this.mesh(name, this.geo(new THREE.CylinderGeometry(r1, r0, 1, 14).translate(0, 0.5, 0)), m);
  }

  private build() {
    // torso: a lathe (a body of revolution) flattened front to back, from the pelvis to the shoulders
    const torso = (pts: [number, number][]) => this.geo(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28));
    const shirt = this.mesh("shirt", torso([[0.001, 0.035], [0.084, 0.04], [0.08, 0.1], [0.088, 0.18], [0.098, 0.25], [0.094, 0.29], [0.06, 0.315], [0.001, 0.318]]), "shirt");
    shirt.scale.set(0.62, 1, 1.2);
    const hips = this.mesh("hips", torso([[0.001, -0.05], [0.07, -0.045], [0.088, 0.0], [0.086, 0.05], [0.001, 0.055]]), "jeans");
    hips.scale.set(0.68, 1, 1.15);
    const belt = this.mesh("belt", this.geo(new THREE.TorusGeometry(0.086, 0.008, 8, 28).rotateX(Math.PI / 2)), "strap");
    belt.scale.set(0.68, 1, 1.15);
    this.mesh("neck", this.geo(new THREE.CylinderGeometry(0.027, 0.03, 1, 12).translate(0, 0.5, 0)), "skin");
    // legs (jeans) and arms: short sleeves, then skin
    for (const s of ["L", "R"]) {
      this.limb(`thigh${s}`, 0.052, 0.04, "jeans");
      this.limb(`shin${s}`, 0.04, 0.03, "jeans");
      this.mesh(`knee${s}`, this.geo(new THREE.SphereGeometry(0.04, 14, 10)), "jeans");
      this.limb(`sleeve${s}`, 0.042, 0.036, "shirt");
      this.limb(`upper${s}`, 0.031, 0.027, "skin");
      this.limb(`fore${s}`, 0.026, 0.02, "skin");
      this.mesh(`elbow${s}`, this.geo(new THREE.SphereGeometry(0.027, 12, 8)), "skin");
      this.mesh(`shoulder${s}`, this.geo(new THREE.SphereGeometry(0.044, 14, 10)), "shirt");
      const hand = this.mesh(`hand${s}`, this.geo(new THREE.CapsuleGeometry(0.021, 0.035, 4, 10)), "skin");
      hand.scale.set(1, 1, 0.62);
      const thumb = this.mesh(`thumb${s}`, this.geo(new THREE.CapsuleGeometry(0.008, 0.02, 3, 6)), "skin", hand);
      thumb.position.set(0.016, 0.004, 0); thumb.rotation.z = -0.6;
      // sneakers: a white upper on a grey sole, toe forward (+x)
      const shoe = new THREE.Group(); shoe.name = `shoe${s}`; this.body.add(shoe); this.parts[`shoe${s}`] = shoe;
      const upper = this.mesh(`shoeUp${s}`, this.geo(new THREE.CapsuleGeometry(0.03, 0.085, 4, 10).rotateZ(Math.PI / 2)), "shoe", shoe);
      upper.scale.set(1, 0.8, 0.95); upper.position.set(0.035, 0.0, 0);
      const sole = this.mesh(`sole${s}`, this.geo(new THREE.BoxGeometry(0.15, 0.014, 0.058)), "sole", shoe);
      sole.position.set(0.035, -0.028, 0);
    }
    if (this.style === "skater") {
      // a short flared skirt from the waist, long sleeves (the arms in the dress's color), a hair bun, tall boots and blades
      const skirt = this.mesh("skirt", this.geo(new THREE.LatheGeometry([[0.07, 0.02], [0.1, -0.03], [0.15, -0.1], [0.16, -0.11]].map(([r, y]) => new THREE.Vector2(r, y)), 28)), "shirt");
      skirt.scale.set(0.78, 1, 1.15);
      (skirt.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      for (const s of ["L", "R"]) {
        (this.parts[`upper${s}`] as THREE.Mesh).material = this.mats.shirt;
        (this.parts[`fore${s}`] as THREE.Mesh).material = this.mats.shirt;
        (this.parts[`elbow${s}`] as THREE.Mesh).material = this.mats.shirt;
        const shoe = this.parts[`shoe${s}`];
        const boot = this.mesh(`boot${s}`, this.geo(new THREE.CylinderGeometry(0.034, 0.036, 0.11, 14)), "shoe", shoe);
        boot.position.set(0.0, 0.045, 0);
        const blade = this.mesh(`blade${s}`, this.geo(new THREE.BoxGeometry(0.17, 0.022, 0.008)), "steel", shoe);
        blade.position.set(0.035, -0.05, 0);
      }
    }
    // the head: skull, hair, ears and a face (eyes, brows, nose, mouth); the face looks along +x
    const head = new THREE.Group(); head.name = "head"; this.body.add(head); this.parts.head = head;
    const skull = this.mesh("skull", this.geo(new THREE.SphereGeometry(0.062, 28, 20)), "skin", head);
    skull.scale.set(1.06, 1.14, 0.92);
    const hair = this.mesh("hair", this.geo(new THREE.SphereGeometry(0.066, 28, 16, 0, Math.PI * 2, 0, 1.35)), "hair", head);
    hair.scale.set(1.08, 1.12, 0.97); hair.position.set(-0.006, 0.01, 0); hair.rotation.z = 0.32;
    for (const z of [-1, 1]) {
      const ear = this.mesh(`ear${z}`, this.geo(new THREE.SphereGeometry(0.014, 10, 8)), "skin", head);
      ear.scale.set(0.8, 1.3, 0.45); ear.position.set(-0.004, 0.0, z * 0.058);
      const eye = this.mesh(`eye${z}`, this.geo(new THREE.SphereGeometry(0.0072, 10, 8)), "eye", head);
      eye.position.set(0.06, 0.013, z * 0.022);
      const brow = this.mesh(`brow${z}`, this.geo(new THREE.BoxGeometry(0.006, 0.0045, 0.02)), "hair", head);
      brow.position.set(0.062, 0.027, z * 0.022); brow.rotation.x = z * 0.12;
    }
    const nose = this.mesh("nose", this.geo(new THREE.ConeGeometry(0.009, 0.024, 10).rotateZ(-Math.PI / 2)), "skin", head);
    nose.position.set(0.068, -0.004, 0);
    const mouth = this.mesh("mouth", this.geo(new THREE.BoxGeometry(0.004, 0.0045, 0.022)), "lips", head);
    mouth.position.set(0.062, -0.027, 0);
    if (this.style === "skater") {
      const bun = this.mesh("bun", this.geo(new THREE.SphereGeometry(0.03, 16, 12)), "hair", head);
      bun.position.set(-0.055, 0.05, 0);
    }
    if (this.style === "astronaut") {
      // thick sleeves and legs, a round helmet with a gold visor (the face is hidden), a pack on the back
      for (const [n, o] of Object.entries(this.parts)) if (/^(thigh|shin|sleeve|upper|fore)[LR]$/.test(n)) { o.scale.x = 1.55; o.scale.z = 1.55; } else if (/^(knee|elbow|shoulder|hand)[LR]$/.test(n)) o.scale.setScalar(1.5);
      shirt.scale.set(1.05, 1.02, 1.45); hips.scale.set(1.05, 1, 1.4); belt.scale.set(1.08, 1, 1.42);
      for (const o of head.children) o.visible = false;
      const helmet = this.mesh("helmet", this.geo(new THREE.SphereGeometry(0.098, 32, 22)), "shirt", head);
      helmet.position.set(-0.004, 0.012, 0);
      const visor = new THREE.Mesh(this.geo(new THREE.SphereGeometry(0.088, 28, 18)), new THREE.MeshStandardMaterial({ color: 0xc98a1b, roughness: 0.18, metalness: 0.35 }));
      visor.scale.set(0.9, 0.72, 0.88); visor.position.set(0.03, 0.014, 0); head.add(visor);
      const pack = this.mesh("pack", this.geo(new THREE.BoxGeometry(0.1, 0.26, 0.2)), "jeans", shirt);
      pack.scale.set(0.95, 0.98, 0.72); pack.position.set(-0.115, 0.185, 0);
    }
    // a bungee harness: a waist belt, two leg loops and a steel ring in front of the waist (where the spring is tied)
    this.body.add(this.harness);
    const strap = (r: number) => this.geo(new THREE.TorusGeometry(r, 0.01, 8, 28).rotateX(Math.PI / 2));
    const waist = new THREE.Mesh(strap(0.092), this.mats.strap); waist.scale.set(0.7, 1, 1.16); waist.name = "hWaist";
    const ring = new THREE.Mesh(this.geo(new THREE.TorusGeometry(0.022, 0.005, 8, 20)), this.mats.steel); ring.name = "hRing";
    const loops = [-1, 1].map((z) => { const o = new THREE.Mesh(strap(0.052), this.mats.strap); o.name = `hLeg${z}`; return o; });
    this.harness.add(waist, ring, ...loops);
    for (const o of this.harness.children) o.castShadow = true;
  }

  private place(name: string, a: THREE.Vector3, b: THREE.Vector3) {
    const o = this.parts[name], d = b.clone().sub(a), L = Math.max(d.length(), 1e-6);
    o.position.copy(a); o.scale.y = L; o.quaternion.setFromUnitVectors(Y, d.divideScalar(L));
  }

  update(it: ActorItem) {
    const h = it.height, yaw = it.yaw !== undefined ? it.yaw : it.facing === 1 ? 0 : it.facing === -1 ? Math.PI : -Math.PI / 2;
    // the hands' targets in the person's own frame (turned back by the facing)
    let hands: THREE.Vector3[] | null = null;
    if (it.pose === "reach" && it.hands) {
      const back = new THREE.Quaternion().setFromAxisAngle(Y, -yaw);
      hands = it.hands.map((p) => V(...p).sub(V(...it.at)).divideScalar(h).applyQuaternion(back));
      // the left hand is the one on the −z side
      if (hands[0].z > hands[1].z) hands.reverse();
    }
    const J = solve(it.pose, hands, this.style === "skater" && it.pose === "stand");
    this.root.position.set(...it.at);
    this.root.scale.setScalar(h);
    this.root.rotation.y = yaw;
    if (it.harness) {
      // turn about the harness ring, which is `at`
      this.pivot.rotation.z = -(it.lean ?? 0);
      this.body.position.set(-ACTOR_WAIST[0], -ACTOR_WAIST[1], -ACTOR_WAIST[2]);
    } else {
      this.pivot.rotation.z = 0;
      this.body.position.set(0, 0, 0);
    }
    const lean = -J.lean;
    for (const n of ["shirt", "hips", "belt", "skirt"]) { const o = this.parts[n]; if (!o) continue; o.position.copy(J.pelvis); o.rotation.z = lean; }
    this.place("neck", J.neck.clone().sub(V(Math.sin(J.lean), Math.cos(J.lean), 0).multiplyScalar(0.02)), J.head.clone().sub(V(Math.sin(J.headLean), Math.cos(J.headLean), 0).multiplyScalar(0.05)));
    const head = this.parts.head;
    head.position.copy(J.head); head.rotation.z = -J.headLean;
    ["L", "R"].forEach((s, i) => {
      this.place(`thigh${s}`, J.hip[i], J.knee[i]);
      this.place(`shin${s}`, J.knee[i], J.ankle[i]);
      this.parts[`knee${s}`].position.copy(J.knee[i]);
      const sh = J.shoulder[i], el = J.elbow[i], ha = J.hand[i];
      this.parts[`shoulder${s}`].position.copy(sh);
      this.place(`sleeve${s}`, sh, sh.clone().lerp(el, 0.5));
      this.place(`upper${s}`, sh.clone().lerp(el, 0.4), el);
      this.place(`fore${s}`, el, ha);
      this.parts[`elbow${s}`].position.copy(el);
      const hand = this.parts[`hand${s}`], dir = ha.clone().sub(el).normalize();
      hand.position.copy(ha.clone().add(dir.clone().multiplyScalar(0.02)));
      hand.quaternion.setFromUnitVectors(Y, dir);
      const shoe = this.parts[`shoe${s}`];
      shoe.position.copy(J.ankle[i]);
      shoe.rotation.z = it.pose === "fall" ? -0.5 : 0;
    });
    this.harness.visible = !!it.harness;
    if (it.harness) {
      const w = this.harness.getObjectByName("hWaist")!, r = this.harness.getObjectByName("hRing")!;
      w.position.copy(J.pelvis).add(V(0, 0.04, 0)); w.rotation.z = lean;
      r.position.set(...ACTOR_WAIST); r.rotation.y = Math.PI / 2;
      [-1, 1].forEach((z, i) => {
        const o = this.harness.getObjectByName(`hLeg${z}`)!, a = J.hip[i], b = J.knee[i], d = b.clone().sub(a).normalize();
        o.position.copy(a.clone().lerp(b, 0.22)); o.quaternion.setFromUnitVectors(Y, d);
      });
    }
  }

  dispose() {
    for (const g of this.geos) g.dispose();
    for (const m of Object.values(this.mats)) m.dispose();
  }
}
