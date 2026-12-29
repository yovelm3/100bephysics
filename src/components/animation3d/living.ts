import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { asset } from "./assets";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

/**
 * Ready models for the living room of 2016 q1 (owner, 2026-12-28: a real cat that walks, in a living room, free sources
 * only): the Siamese cat (`public/characters/siamese`, CC BY 4.0) and the furniture (`public/rooms/living`, CC0). Credits:
 * `public/characters/CREDITS.md` and `public/rooms/CREDITS.md`. Each file is loaded once per page.
 */
const files = new Map<string, Promise<GLTF>>();
const load = (url: string) => {
  let p = files.get(url);
  if (!p) { p = new GLTFLoader().loadAsync(url); files.set(url, p); p.catch(() => files.delete(url)); }
  return p;
};

/** The cat's length in its own file (meters), and the middle of its body along it. */
const LEN = 0.5061, MID = 0.0052;

/**
 * The Siamese cat, of length 1, facing +x, standing on y = 0. Its walking clip is driven by the distance covered and
 * never by a clock: one cycle of the four legs every `CAT_STRIDE` of its length, which is how far the clip's own paws
 * push back on the floor, so a planted paw stays where it is. `gait` 0: it stands; 1: it walks.
 */
export class SiameseCat {
  readonly root = new THREE.Group();
  private mixer: THREE.AnimationMixer | null = null;
  private walk: THREE.AnimationAction | null = null;
  private idle: THREE.AnimationAction | null = null;
  private last: [number, number] = [0, 0];
  constructor(fallback: () => THREE.Object3D, ready: () => void) {
    load(asset("/characters/siamese/model.glb")).then((g) => {
      const cat = clone(g.scene);
      cat.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
      cat.rotation.y = Math.PI / 2; cat.scale.setScalar(1 / LEN); cat.position.x = -MID / LEN;
      this.mixer = new THREE.AnimationMixer(cat);
      const clip = (n: string) => this.mixer!.clipAction(g.animations.find((a) => a.name === n)!).play();
      this.walk = clip("Walk"); this.idle = clip("Idle");
      this.root.add(cat);
      this.pose(...this.last);
      ready();
    }).catch(() => { this.root.add(fallback()); ready(); });
  }
  /** `cycles`: how many cycles of the legs it has walked. */
  pose(cycles: number, gait: number) {
    this.last = [cycles, gait];
    if (!this.mixer || !this.walk || !this.idle) return;
    this.walk.time = (((cycles % 1) + 1) % 1) * this.walk.getClip().duration;
    this.idle.time = 0;
    this.walk.setEffectiveWeight(gait); this.idle.setEffectiveWeight(1 - gait);
    this.mixer.update(0);
  }
}

/** How much larger than life the room is drawn: a little less than the cat, so the cat stands out. */
const BIG = 4.3;
/** The furniture along the back wall: file, x, distance in front of the wall, turn. Nothing stands in front of the lanes. */
const FURNITURE: [string, number, number, number][] = [["sofa", 3.2, 2.3, 0], ["chair", 11.4, 3, -0.5], ["table", 8.6, 1.3, 0], ["plant", 8.6, 1.3, 0]];
const TABLE_TOP = 0.76;

/** The furniture and a rug, set along the wall at `wallZ`, all behind the lanes. */
export function furnish(floorY: number, wallZ: number, ready: () => void): THREE.Group {
  const g = new THREE.Group();
  for (const [name, x, out, turn] of FURNITURE) load(asset(`/rooms/living/${name}.glb`)).then((f) => {
    const o = f.scene.clone(true);
    o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const s = name === "plant" ? BIG * 1.9 : BIG;
    o.scale.setScalar(s); o.position.set(x, floorY + (name === "plant" ? TABLE_TOP * BIG : 0), wallZ + out); o.rotation.y = turn;
    g.add(o); ready();
  }).catch(() => undefined);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.05, 2.3), new THREE.MeshStandardMaterial({ map: rugPicture(), roughness: 1 }));
  rug.position.set(3.2, floorY + 0.035, wallZ + 5.3); rug.receiveShadow = true;
  g.add(rug);
  return g;
}

function rugPicture() {
  const c = document.createElement("canvas"); c.width = 768; c.height = 200;
  const x = c.getContext("2d")!;
  x.fillStyle = "#efe6d3"; x.fillRect(0, 0, 768, 200);
  x.strokeStyle = "#3f7f70"; x.lineWidth = 10; x.strokeRect(16, 16, 736, 168);
  x.strokeStyle = "#c98f5a"; x.lineWidth = 4; x.strokeRect(32, 32, 704, 136);
  for (let i = 0; i < 11; i++) { const u = 74 + i * 62; x.fillStyle = i % 2 ? "#3f7f70" : "#c98f5a"; x.beginPath(); x.moveTo(u, 60); x.lineTo(u + 24, 100); x.lineTo(u, 140); x.lineTo(u - 24, 100); x.fill(); }
  let s = 7; for (let i = 0; i < 9000; i++) { s = (s * 16807) % 2147483647; x.fillStyle = s % 2 ? "rgba(255,255,255,0.12)" : "rgba(60,40,20,0.08)"; x.fillRect(s % 768, (s >> 10) % 200, 2, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** The living room's wall, 2048 × 1024 (36 × 18 scene meters at a span of 15): warm plaster, windows with curtains, pictures, a white skirting board. */
export function livingWall(px: number): THREE.Texture {
  const c = document.createElement("canvas"); c.width = px; c.height = px / 2;
  const x = c.getContext("2d")!, u = px / 2048; x.scale(u, u);
  const g = x.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, "#f7f1e4"); g.addColorStop(0.6, "#efe6d4"); g.addColorStop(1, "#e2d6bf");
  x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
  // a wide window over the sofa's right side, with daylight around it, linen curtains and a wooden rod
  const win = (x0: number, w: number) => {
    const y0 = 330, h = 420;
    const glow = x.createRadialGradient(x0 + w / 2, y0 + h / 2, 80, x0 + w / 2, y0 + h / 2, 480);
    glow.addColorStop(0, "rgba(255,244,205,0.8)"); glow.addColorStop(1, "rgba(255,244,205,0)");
    x.fillStyle = glow; x.fillRect(x0 - 340, 0, w + 680, 1024);
    x.fillStyle = "#fbfaf5"; x.fillRect(x0 - 14, y0 - 14, w + 28, h + 28);
    const s = x.createLinearGradient(0, y0, 0, y0 + h);
    s.addColorStop(0, "#cde5f4"); s.addColorStop(0.6, "#f3f3e4"); s.addColorStop(0.7, "#b7cdab"); s.addColorStop(1, "#91ad88");
    x.fillStyle = s; x.fillRect(x0, y0, w, h);
    for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(112,146,106,${0.28 + 0.05 * (i % 3)})`; x.beginPath(); x.arc(x0 + 20 + (i * (w - 40)) / 11, y0 + h * 0.76 - ((i * 37) % 34), 26 + ((i * 13) % 14), 0, 7); x.fill(); }
    x.fillStyle = "#f4f2ea"; x.fillRect(x0 + w / 2 - 6, y0, 12, h); x.fillRect(x0, y0 + h * 0.4, w, 9);
    for (const side of [-1, 1]) {
      const cx = side < 0 ? x0 - 74 : x0 + w - 16, cw = 90;
      for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? "#dfeae2" : "#c4d9cd"; x.fillRect(cx + (i * cw) / 9, y0 - 34, cw / 9 + 1, h + 110); }
    }
    x.fillStyle = "#9a6b3f"; x.fillRect(x0 - 100, y0 - 44, w + 200, 11);
  };
  win(890, 330); win(1840, 200);
  // framed pictures: calm shapes in the site's own colors
  const frame = (fx: number, fy: number, w: number, h: number, k: number) => {
    x.fillStyle = "rgba(70,50,30,0.18)"; x.fillRect(fx + 6, fy + 8, w, h);
    x.fillStyle = "#8a5f38"; x.fillRect(fx, fy, w, h); x.fillStyle = "#fbf8ef"; x.fillRect(fx + 9, fy + 9, w - 18, h - 18);
    x.fillStyle = ["#7fb7a4", "#e0b070", "#8fb3c9"][k]; x.beginPath(); x.arc(fx + w / 2, fy + h * 0.46, Math.min(w, h) * 0.2, 0, 7); x.fill();
    x.fillStyle = ["#3f7f70", "#b9784a", "#557f97"][k]; x.fillRect(fx + 24, fy + h * 0.6, w - 48, h * 0.18);
  };
  frame(610, 500, 120, 150, 0); frame(1330, 470, 130, 170, 2); frame(1500, 520, 110, 110, 1);
  const ao = x.createLinearGradient(0, 860, 0, 1024); ao.addColorStop(0, "rgba(70,50,25,0)"); ao.addColorStop(1, "rgba(70,50,25,0.32)");
  x.fillStyle = ao; x.fillRect(0, 860, 2048, 164);
  x.fillStyle = "#fbf9f3"; x.fillRect(0, 984, 2048, 40); x.fillStyle = "rgba(90,70,40,0.3)"; x.fillRect(0, 982, 2048, 3);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** The oak floor (CC0), its boards along the run. */
export function oakFloor(ready: () => void): { map: THREE.Texture; normal: THREE.Texture } {
  const tl = new THREE.TextureLoader(), one = (f: string, color: boolean) => {
    const t = tl.load(asset(`/rooms/living/${f}`), ready);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: one("floor.jpg", true), normal: one("floor-normal.jpg", false) };
}
