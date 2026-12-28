import * as THREE from "three";
import type { Fx3, Item, World3 } from "@/lib/animations3d/types";

/**
 * The realistic look of a scene (pilot on Bagrut 2016, 2026-12-28), only for a scene that asks for it (`Scene3D.fx`).
 * It changes surfaces, light and surroundings, never a place, a speed or an arrow: everything here is drawn around the
 * items the scene hands over. No image files: every texture is computed once in the browser from seeded noise.
 * There is no environment map (PMREM fails with the logarithmic depth buffer on Windows): reflections of the room come
 * from a small formula in the material's own shader (`studio`), and a polished floor from one extra low-resolution
 * picture of the scene seen from under the floor (`Mirror`), only on strong devices.
 */
export type Quality = "high" | "medium" | "low";

/** The first guess of what the device can take; `Governor` lowers it if the frames turn out slow. */
export function deviceQuality(): Quality {
  const cores = navigator.hardwareConcurrency || 4, mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 4 && mem <= 3) return "low";
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 700 || cores <= 4 ? "medium" : "high";
}

/** Lowers the quality one step when frames stay slow (over 30 ms for a second or so of drawing), at most twice. */
export class Governor {
  private n = 0; private sum = 0; private skip = 12;
  constructor(public quality: Quality, private locked: boolean, private onDrop: (q: Quality) => void) {}
  frame(ms: number) {
    if (this.locked || this.quality === "low" || ms > 400) return;
    if (this.skip-- > 0) return; // the first frames compile shaders
    this.n++; this.sum += ms;
    if (this.n < 40) return;
    const mean = this.sum / this.n;
    this.n = 0; this.sum = 0;
    if (mean > 30) { this.quality = this.quality === "high" ? "medium" : "low"; this.skip = 12; this.onDrop(this.quality); }
  }
}

/**
 * What was computed once stays for the whole visit: the player builds a new picture for every part of the question, and
 * the same noise, stone, wall and cat must not be computed again. Kept as sources; each picture gets its own copy.
 */
const kept = new Map<string, unknown>();
function keep<T>(key: string, make: () => T): T {
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key) as T;
}
const copy = <T extends THREE.Texture>(t: T) => { const c = t.clone() as T; c.needsUpdate = true; return c; };

/* ---------- procedural noise and the maps made from it ---------- */

const hash = (x: number, y: number, z: number, s: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const fade = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise that repeats every `px` × `py` cells (so a texture has no seams). */
function noise2(x: number, y: number, px: number, py: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi);
  const X = ((xi % px) + px) % px, Y = ((yi % py) + py) % py, X1 = (X + 1) % px, Y1 = (Y + 1) % py;
  const a = hash(X, Y, 0, s), b = hash(X1, Y, 0, s), c = hash(X, Y1, 0, s), d = hash(X1, Y1, 0, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Several octaves of noise, 0 to 1. `fx`, `fy`: cells across the tile in the first octave (different: a grain). */
function fbm(n: number, fx: number, fy: number, octaves: number, s: number) {
  const out = new Float32Array(n * n);
  let amp = 0.5, total = 0;
  for (let o = 0; o < octaves; o++, amp *= 0.5) {
    const cx = fx << o, cy = fy << o;
    if (cx > n || cy > n) break;
    total += amp;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[j * n + i] += amp * noise2((i / n) * cx, (j / n) * cy, cx, cy, s + o);
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/** Noise on a sphere (three-dimensional), for a planet without a seam or pinched poles. */
function noise3(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const at = (i: number, j: number, k: number) => hash(xi + i, yi + j, zi + k, s);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w);
}

function dataTexture(px: Uint8Array, w: number, h: number, srgb = false) {
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** A normal map: how each point of a height field leans (the light then shows bumps that are not in the mesh). */
function normalMap(h: Float32Array, w: number, ht: number, strength: number) {
  const px = new Uint8Array(w * ht * 4);
  for (let j = 0; j < ht; j++) for (let i = 0; i < w; i++) {
    const l = h[j * w + ((i + w - 1) % w)], r = h[j * w + ((i + 1) % w)], d = h[((j + ht - 1) % ht) * w + i], u = h[((j + 1) % ht) * w + i];
    const x = (l - r) * strength, y = (d - u) * strength, k = 1 / Math.sqrt(x * x + y * y + 1), o = (j * w + i) * 4;
    px[o] = (x * k * 0.5 + 0.5) * 255; px[o + 1] = (y * k * 0.5 + 0.5) * 255; px[o + 2] = (k * 0.5 + 0.5) * 255; px[o + 3] = 255;
  }
  return dataTexture(px, w, ht);
}

/** A roughness map (its green channel): `f` gives the roughness of each point, 0 polished to 1 matte. */
function roughMap(n: number, f: (i: number) => number) {
  const px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { px[i * 4] = 255; px[i * 4 + 1] = Math.max(0, Math.min(1, f(i))) * 255; px[i * 4 + 2] = 255; px[i * 4 + 3] = 255; }
  return dataTexture(px, n, n);
}

/** The brightness of a painted canvas as a height field (planks and nails stand out, gaps sink). */
function canvasHeight(c: HTMLCanvasElement) {
  const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data, out = new Float32Array(c.width * c.height);
  // a canvas texture is flipped upside down when it is loaded, a data texture is not
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const o = (j * c.width + i) * 4; out[(c.height - 1 - j) * c.width + i] = (d[o] * 0.3 + d[o + 1] * 0.6 + d[o + 2] * 0.1) / 255; }
  return out;
}

/* ---------- the materials ---------- */

export type Surface3 = "chrome" | "galv" | "anodized" | "graphite" | "rough" | "paint" | "glass" | "steel" | "crate" | "wood" | "tile" | "rubber" | "fur" | "hull";

/** The room as a polished surface mirrors it: a cream floor, mint walls, a pale ceiling, tall sunny windows. */
const LAB_ENV = /* glsl */ `
float a3Band(float x, float c, float hw, float b){ return smoothstep(c - hw - b, c - hw + b, x) * (1.0 - smoothstep(c + hw - b, c + hw + b, x)); }
vec3 a3Env(vec3 d, float r){
  float b = 0.03 + r * 0.55;
  vec3 c = mix(vec3(0.36, 0.34, 0.29), vec3(0.42, 0.52, 0.47), smoothstep(-b, b, d.y));
  c = mix(c, vec3(0.8, 0.84, 0.8), smoothstep(0.62 - b, 0.62 + b, d.y));
  float az = atan(d.x, d.z + 0.0001);
  float up = a3Band(d.y, 0.34, 0.2, b);
  float win = (a3Band(az, -0.95, 0.26, b) + a3Band(az, -0.2, 0.2, b) + a3Band(az, 0.75, 0.26, b)) * up;
  win *= 1.0 - 0.75 * a3Band(d.y, 0.34, 0.012, 0.01) * (1.0 - smoothstep(0.1, 0.3, r));
  return c + vec3(3.2, 2.9, 2.3) * win / (1.0 + 3.0 * r);
}`;
/** In space: darkness, a strong small sun and a faint glow from the planet's side. */
const SPACE_ENV = /* glsl */ `
vec3 a3Env(vec3 d, float r){
  float s = max(0.0, dot(d, normalize(vec3(0.5, 1.1, 0.8))));
  return vec3(0.02, 0.024, 0.035) + vec3(1.0, 0.95, 0.86) * 2.6 * pow(s, mix(60.0, 3.0, r)) + vec3(0.09, 0.085, 0.08) * smoothstep(0.3, -0.9, d.y);
}`;

export class Realism {
  private made: THREE.Texture[] = [];
  private cache = new Map<string, THREE.Texture>();
  /** The floor's mirror picture, when the device is strong enough. */
  mirror: Mirror | null = null;
  constructor(readonly fx: Fx3, public quality: Quality, readonly world: World3 | undefined) {}

  private tex(key: string, make: () => THREE.Texture) {
    let t = this.cache.get(key);
    // a crate's bumps follow its own drawing (quick): the only map that is not kept
    if (!t) { t = key.includes(":") ? make() : copy(keep(key, make)); this.cache.set(key, t); this.made.push(t); }
    return t;
  }
  private get size() { return this.quality === "high" ? 512 : 256; }

  /**
   * Reflections of the room in a material, by formula: three.js's own indirect-specular step gets the room's light from
   * the mirrored direction (so the Fresnel effect and the metal's color stay physically right). A floor takes its
   * reflection from the mirror picture instead.
   */
  private studio(m: THREE.MeshStandardMaterial, gain: number, extra: { mirror?: boolean; fuzz?: boolean } = {}) {
    const env = this.world === "space" ? SPACE_ENV : LAB_ENV;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.a3Gain = { value: gain };
      let pars = `uniform float a3Gain;\n${env}\n`, light = "", end = "";
      const dir = "inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix)";
      if (extra.mirror) {
        const mir = this.mirror!;
        Object.assign(sh.uniforms, { a3Mirror: mir.map, a3MirrorOn: mir.on, a3MirrorPx: mir.px });
        pars += "uniform sampler2D a3Mirror; uniform float a3MirrorOn; uniform vec2 a3MirrorPx;\n";
        // five soft samples around the mirrored point, shifted by the floor's own small bumps
        light = `
          vec3 a3r = a3Env(${dir}, material.roughness) * 0.8;
          if (a3MirrorOn > 0.5) {
            vec2 q = gl_FragCoord.xy / a3MirrorPx; q.x = 1.0 - q.x;
            vec2 w = (geometryNormal.xy - normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz).xy) * 0.05;
            vec2 e = vec2(0.0022, 0.0045); q += w;
            a3r = (texture2D(a3Mirror, q).rgb * 2.0 + texture2D(a3Mirror, q + e).rgb + texture2D(a3Mirror, q - e).rgb
              + texture2D(a3Mirror, q + vec2(e.x, -e.y)).rgb + texture2D(a3Mirror, q + vec2(-e.x, e.y)).rgb) / 6.0;
          }`;
        // polished stone: a little of the room straight on, much more at a glancing angle, nothing in the matte joints
        end = `outgoingLight = mix(outgoingLight, a3r, a3Gain * (1.0 - smoothstep(0.5, 0.62, material.roughness)) * (0.16 + 0.6 * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0)));\n`;
      } else light = `radiance += a3Env(${dir}, material.roughness) * a3Gain;`;
      // fur and thin ears: light that wraps around the edge and comes through (a cheap stand-in for subsurface light)
      if (extra.fuzz) end = "outgoingLight += diffuseColor.rgb * vec3(1.25, 1.05, 0.85) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2) * 0.9;\n";
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\n${pars}`)
        .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n${light}`)
        .replace("#include <opaque_fragment>", `${end}#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `a3:${this.world === "space" ? "s" : "l"}${extra.mirror ? "m" : ""}${extra.fuzz ? "f" : ""}`;
    m.needsUpdate = true;
  }

  /** Dresses a material the scene graph made: its bumps, its polish and its reflections. The colors stay the scene's. */
  dress(kind: Surface3, m: THREE.MeshStandardMaterial) {
    const n = 256, bump = (s: number) => m.normalScale.set(s, s);
    switch (kind) {
      case "chrome": m.metalness = 1; m.roughness = 0.12; this.studio(m, 1.1); break;
      case "steel": m.metalness = 1; m.roughness = 0.2; this.studio(m, 1.1); break;
      case "glass": m.metalness = 0.2; m.roughness = 0.05; this.studio(m, 1.2); break;
      case "paint": m.metalness = 0.1; m.roughness = 0.16; this.studio(m, 1.6); break;
      case "hull": m.metalness = 0.1; m.roughness = 0.45; this.studio(m, 1); break;
      case "rubber": this.studio(m, 0.5); break;
      case "fur": {
        m.normalMap = this.tex("fur", () => normalMap(fbm(n, 10, 44, 3, 5), n, n, 5)); bump(0.8);
        this.studio(m, 0.12, { fuzz: true });
        break;
      }
      case "galv": case "anodized": case "graphite": {
        // brushed metal: fine streaks along the surface, and worn patches that shine a little more
        const streak = () => fbm(n, 3, 128, 2, 21), wear = () => fbm(n, 4, 4, 4, 33);
        m.normalMap = this.tex("brushed", () => normalMap(streak(), n, n, 1.6)); bump(kind === "galv" ? 0.35 : 0.5);
        m.roughnessMap = this.tex("worn", () => { const a = streak(), b = wear(); return roughMap(n, (i) => 0.55 + 0.3 * b[i] + 0.25 * a[i]); });
        m.metalness = kind === "graphite" ? 0.55 : 0.85; m.roughness = kind === "graphite" ? 0.5 : kind === "galv" ? 0.5 : 0.4;
        if (kind === "graphite") m.color.setHex(0x4a525d);
        this.studio(m, 1);
        break;
      }
      case "rough": {
        // a rough stretch looks rough: a coarse, matte, sandpaper-like surface (the friction of the question)
        m.normalMap = this.tex("grit", () => normalMap(fbm(n, 48, 48, 3, 57), n, n, 7)); bump(1);
        m.color.setHex(0xb9ad97); m.metalness = 0; m.roughness = 1;
        m.map = this.tex("gritColor", () => { const h = fbm(n, 40, 40, 3, 57), px = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = 130 + 125 * h[i]; px.set([v, v, v, 255], i * 4); } return dataTexture(px, n, n, true); });
        break;
      }
      case "crate": case "wood": {
        const c = m.map?.image as HTMLCanvasElement | undefined;
        if (c) {
          m.normalMap = this.tex(`${kind}:${m.uuid}`, () => normalMap(canvasHeight(c), c.width, c.height, 2.4)); bump(0.7);
          m.roughnessMap = this.tex("woodRough", () => { const g = fbm(n, 4, 40, 3, 71); return roughMap(n, (i) => 0.62 + 0.38 * g[i]); });
        }
        m.roughness = 0.8; this.studio(m, 0.7);
        break;
      }
      case "tile": {
        m.map?.dispose();
        const k = keep(`terrazzo ${this.size}`, () => terrazzo(this.quality === "high" ? 1024 : 512, this.size)), t = { map: copy(k.map), normal: copy(k.normal), rough: copy(k.rough) };
        this.made.push(t.map, t.normal, t.rough);
        m.map = t.map; m.normalMap = t.normal; m.roughnessMap = t.rough; m.roughness = 0.62; m.metalness = 0; bump(0.35);
        this.mirror ??= new Mirror();
        this.studio(m, this.fx.floorShine ?? 0.6, { mirror: true });
        break;
      }
    }
    return m;
  }

  /** A bare rocky planet: mountains, dark plains and craters computed on the sphere, with their bumps in the light. */
  planet(m: THREE.MeshStandardMaterial) {
    const w = this.quality === "high" ? 1024 : 512, k = keep(`planet ${w}`, () => rock(w)), map = copy(k.map), nm = copy(k.normal);
    this.made.push(map, nm);
    m.map?.dispose(); m.map = map; m.normalMap = nm; m.normalScale.set(0.6, 0.6); m.roughness = 1; m.needsUpdate = true;
  }

  /** The device turned out slower: the costly parts go first, the picture stays the same. */
  setQuality(q: Quality) {
    this.quality = q;
    if (q !== "high" && this.mirror) this.mirror.on.value = 0;
  }

  dispose() { for (const t of this.made) t.dispose(); this.mirror?.dispose(); }
}

/** The rocky planet's color and bumps, `w` pixels around the equator. */
function rock(w: number) {
  const h = w / 2, H = new Float32Array(w * h), px = new Uint8Array(w * h * 4);
  const craters = Array.from({ length: 70 }, (_, i) => {
    const z = 2 * hash(i, 1, 0, 9) - 1, a = 2 * Math.PI * hash(i, 2, 0, 9), q = Math.sqrt(1 - z * z);
    return { x: q * Math.cos(a), y: z, z: q * Math.sin(a), r: 0.03 + 0.17 * hash(i, 3, 0, 9) ** 3 };
  });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lat = Math.PI * ((j + 0.5) / h - 0.5), lon = (2 * Math.PI * i) / w, c = Math.cos(lat);
    const x = c * Math.cos(lon), y = Math.sin(lat), z = c * Math.sin(lon);
    let big = 0, fine = 0, amp = 0.5;
    for (let o = 0; o < 3; o++, amp *= 0.5) big += amp * noise3(x * (2 << o), y * (2 << o), z * (2 << o), 11 + o);
    for (let o = 0; o < 2; o++) fine += 0.5 * noise3(x * (24 << o), y * (24 << o), z * (24 << o), 31 + o);
    let v = big * 0.7 + fine * 0.12, ray = 0;
    for (const k of craters) {
      const d = Math.acos(Math.min(1, x * k.x + y * k.y + z * k.z)) / k.r;
      if (d < 1.5) { v += k.r * (d < 1 ? 1.3 * (d * d - 0.8) : 0.6 * (1.5 - d)); ray = Math.max(ray, d > 0.85 ? (1.5 - d) * 0.5 : 0); }
    }
    const o = j * w + i, plain = THREE.MathUtils.smoothstep(big, 0.36, 0.52);
    H[o] = v;
    const l = 0.5 + 0.38 * plain + 0.25 * (fine - 0.5) + 0.25 * ray;
    px.set([Math.min(255, 196 * l), Math.min(255, 184 * l), Math.min(255, 168 * l), 255], o * 4);
  }
  return { map: dataTexture(px, w, h, true), normal: normalMap(H, w, h, w / 45) };
}

/**
 * The lab's floor: cream and mint terrazzo ("balatot", the speckled tiles of Israeli schools), two by two to a texture,
 * polished on the stone and matte in the joints.
 */
function terrazzo(n: number, small: number) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d")!, half = n / 2;
  let s = 91;
  const r = () => ((s = (s * 16807) % 2147483647) % 100000) / 100000;
  const chips = [["#ffffff", "#cfc5ae", "#a99e88", "#8fae9f", "#d9b98a"], ["#ffffff", "#a5c9b9", "#7fa796", "#e9e2cf", "#5f8576"]];
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    const mint = (row + col) % 2, k = 0.975 + 0.03 * r();
    const base = mint ? [203, 226, 215] : [238, 231, 217];
    g.save();
    g.beginPath(); g.rect(col * half, row * half, half, half); g.clip();
    g.fillStyle = `rgb(${base.map((v) => Math.round(v * k)).join(",")})`;
    g.fillRect(col * half, row * half, half, half);
    for (let i = 0; i < 620; i++) {
      // a chip of stone: a small uneven polygon
      const x = (col + r()) * half, y = (row + r()) * half, q = (0.002 + 0.011 * r() ** 3) * n, a0 = r() * 7;
      g.fillStyle = chips[mint][Math.floor(r() * 5)]; g.globalAlpha = 0.35 + 0.45 * r();
      g.beginPath();
      for (let j = 0; j < 5; j++) { const a = a0 + (j / 5) * 2 * Math.PI, d = q * (0.6 + 0.6 * r()); g.lineTo(x + d * Math.cos(a), y + d * Math.sin(a)); }
      g.fill();
    }
    g.restore();
  }
  g.globalAlpha = 1; g.fillStyle = "#a9ab9d";
  const j = Math.max(2, Math.round(n * 0.004));
  for (const v of [0, half]) { g.fillRect(v - (v ? j / 2 : 0), 0, j, n); g.fillRect(0, v - (v ? j / 2 : 0), n, j); }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  // the joints sink, the stone waves very slightly
  const soft = fbm(small, 6, 6, 3, 13), H = new Float32Array(small * small), seam = (i: number) => { const x = (i % small) / small, y = Math.floor(i / small) / small, d = Math.min(x % 0.5, 0.5 - (x % 0.5), y % 0.5, 0.5 - (y % 0.5)); return Math.max(0, 1 - d / 0.008); };
  for (let i = 0; i < H.length; i++) H[i] = 0.35 * soft[i] - 0.5 * seam(i);
  return { map, normal: normalMap(H, small, small, 2.2), rough: roughMap(small, (i) => Math.max(0.5 + 0.45 * soft[i], seam(i))) };
}

/* ---------- the polished floor ---------- */

/** What never shows in the floor's mirror: vectors, lines and marks (a mirrored arrow would look like another force). */
export const NO_MIRROR = 1;

/** One small picture of the scene as the floor mirrors it: the same camera, turned over through the floor's plane. */
export class Mirror {
  readonly map: { value: THREE.Texture | null } = { value: null };
  readonly on = { value: 0 };
  readonly px = { value: new THREE.Vector2(1, 1) };
  private rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false });
  private cam = new THREE.PerspectiveCamera();
  constructor() { this.map.value = this.rt.texture; }
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, y: number, floors: THREE.Object3D[]) {
    if (camera.position.y <= y) { this.on.value = 0; return; }
    const s = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.px.value.copy(s);
    const w = Math.ceil(s.x / 2), h = Math.ceil(s.y / 2);
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    // the mirrored camera: its place, its aim and its up direction reflected in the plane
    const f = camera.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    this.cam.position.copy(camera.position).setY(2 * y - camera.position.y);
    this.cam.up.set(up.x, -up.y, up.z);
    f.y *= -1;
    this.cam.lookAt(this.cam.position.clone().add(f));
    this.cam.fov = camera.fov; this.cam.aspect = camera.aspect; this.cam.near = camera.near; this.cam.far = camera.far;
    this.cam.updateProjectionMatrix();
    this.cam.layers.set(0);
    const was = floors.map((o) => o.visible), shadows = renderer.shadowMap.autoUpdate;
    for (const o of floors) o.visible = false;
    this.on.value = 0;
    renderer.shadowMap.autoUpdate = false; // the shadows were drawn already for the last picture
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, this.cam); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = shadows;
    floors.forEach((o, i) => { o.visible = was[i]; });
    this.on.value = 1;
  }
  dispose() { this.rt.dispose(); }
}

/* ---------- the room ---------- */

/** The wall's picture, `px` pixels wide. */
function wallPicture(px: number, blur: boolean) {
  const c = document.createElement("canvas");
  c.width = px; c.height = px / 2;
  const x = c.getContext("2d")!, u = px / 2048;
  x.scale(u, u);
  // the wall, 2048 × 1024 = 2.4 spans wide × 1.2 spans high: plaster, soft light from above
  const grad = x.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#eef8f2"); grad.addColorStop(0.55, "#d8ece2"); grad.addColorStop(1, "#c6e0d4");
  x.fillStyle = grad; x.fillRect(0, 0, 2048, 1024);
  const win = (x0: number) => {
    const y0 = 60, w = 250, h = 400;
    const glow = x.createRadialGradient(x0 + w / 2, y0 + h / 2, 60, x0 + w / 2, y0 + h / 2, 420);
    glow.addColorStop(0, "rgba(255,240,196,0.75)"); glow.addColorStop(1, "rgba(255,240,196,0)");
    x.fillStyle = glow; x.fillRect(x0 - 300, 0, w + 600, 900);
    x.fillStyle = "#fbfdfb"; x.fillRect(x0 - 16, y0 - 16, w + 32, h + 34);
    // outside: a pale sky, soft trees
    const s = x.createLinearGradient(0, y0, 0, y0 + h);
    s.addColorStop(0, "#cfe6f5"); s.addColorStop(0.62, "#f6f4e2"); s.addColorStop(0.66, "#b9cfae"); s.addColorStop(1, "#8fae88");
    x.fillStyle = s; x.fillRect(x0, y0, w, h);
    for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(118,150,112,${0.25 + 0.05 * (i % 3)})`; x.beginPath(); x.arc(x0 + 14 + i * 28, y0 + h * 0.68 - ((i * 37) % 30), 24 + ((i * 13) % 14), 0, 7); x.fill(); }
    x.fillStyle = "rgba(143,174,136,0.8)"; x.fillRect(x0, y0 + h * 0.7, w, h * 0.3);
    x.fillStyle = "#f4f8f4";
    for (const k of [1 / 2]) x.fillRect(x0 + w * k - 6, y0, 12, h);
    for (const k of [1 / 3, 2 / 3]) x.fillRect(x0, y0 + h * k - 5, w, 10);
    x.fillStyle = "rgba(60,90,76,0.18)"; x.fillRect(x0 - 16, y0 + h + 18, w + 32, 12);
    x.fillStyle = "#f7faf7"; x.fillRect(x0 - 28, y0 + h + 4, w + 56, 16);
  };
  for (const k of [140, 820, 1500]) win(k);
  // the wainscot: glazed mint tiles with a wooden rail on top, darker toward the floor (where less light arrives)
  x.fillStyle = "#93c4b1"; x.fillRect(0, 820, 2048, 204);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 32; i++) { const k = ((i * 7 + row * 13) % 5) / 5; x.fillStyle = `rgba(255,255,255,${0.03 + 0.09 * k})`; x.fillRect(i * 64 + 2, 832 + row * 60, 60, 56); }
  x.fillStyle = "#c79a63"; x.fillRect(0, 812, 2048, 16);
  x.fillStyle = "rgba(255,255,255,0.35)"; x.fillRect(0, 812, 2048, 3);
  const ao = x.createLinearGradient(0, 900, 0, 1024);
  ao.addColorStop(0, "rgba(28,58,46,0)"); ao.addColorStop(1, "rgba(28,58,46,0.45)");
  x.fillStyle = ao; x.fillRect(0, 900, 2048, 124);
  x.fillStyle = "#f2efe6"; x.fillRect(0, 1008, 2048, 16);
  // out of focus: painted tiny and enlarged smoothly (cheaper than a blur filter, which Safari does not have)
  let picture = c;
  if (blur) for (const n of [128, 256, 512]) {
    const big = document.createElement("canvas"); big.width = n; big.height = n / 2;
    const g2 = big.getContext("2d")!; g2.imageSmoothingQuality = "high"; g2.drawImage(picture, 0, 0, n, n / 2);
    picture = big;
  }
  const t = new THREE.CanvasTexture(picture);
  t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/**
 * A real room around a lab scene, instead of a stretched picture: plastered mint walls with a tiled wainscot and tall
 * windows, light falling from them. The size follows the scene (`span`), the wall stands behind every body, and the walls
 * are seen only from inside, so a student who turns the picture around still sees the bodies.
 * A close-up (`fx.room: "blur"`) gets the same wall out of focus, as a camera would show it.
 */
export function room(rm: Realism, center: THREE.Vector3, floorY: number, span: number) {
  const g = new THREE.Group(), blur = rm.fx.room === "blur";
  const W = span * 5, H = span * 2.4, D = span * (blur ? 1.6 : 0.62), px = blur ? 64 : rm.quality === "high" ? 2048 : 1024;
  const t = copy(keep(`wall ${px}`, () => wallPicture(px, blur)));
  const mat = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false });
  const plain = new THREE.MeshBasicMaterial({ color: 0xeef8f2, toneMapped: false, fog: false });
  const tw = span * 2.4, th = span * 1.2;
  const wall = (w: number, at: [number, number], ry: number) => {
    const low = new THREE.PlaneGeometry(w, th).translate(0, th / 2, 0), uv = low.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, ((uv.getX(i) - 0.5) * w) / tw + 0.5);
    const high = new THREE.PlaneGeometry(w, H - th).translate(0, th + (H - th) / 2, 0);
    for (const [geo, m] of [[low, mat], [high, plain]] as const) { const o = new THREE.Mesh(geo, m); o.position.set(center.x + at[0], floorY, center.z + at[1]); o.rotation.y = ry; g.add(o); }
  };
  wall(W, [0, -D], 0);
  wall(W, [-W / 2, W / 2 - D], Math.PI / 2);
  wall(W, [W / 2, W / 2 - D], -Math.PI / 2);
  const extra: THREE.Mesh[] = [];
  if (!blur && rm.fx.beams) {
    // light in the air: pale slanted sheets from the windows, behind every body, barely there
    const bc = document.createElement("canvas"); bc.width = 128; bc.height = 128;
    const b = bc.getContext("2d")!, im = b.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const e = Math.sin((Math.PI * (i + 0.5)) / 128) ** 1.5, d = (1 - j / 127) ** 1.2, v = 255 * e * d; im.data.set([v, v * 0.95, v * 0.8, 255], (j * 128 + i) * 4); }
    b.putImageData(im, 0, 0);
    const bt = new THREE.CanvasTexture(bc);
    const bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    for (const k of [265, 945, 1625]) {
      const x0 = ((k / 2048) - 0.5) * tw, w = (250 / 2048) * tw, top = ((1024 - 60) / 1024) * th, run = top * 0.45;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute([x0 - w / 2, top, 0, x0 + w / 2, top, 0, x0 + w * 0.8 + run, 0, 0, x0 - w * 0.6 + run, 0, 0], 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); geo.setIndex([0, 3, 2, 0, 2, 1]);
      const o = new THREE.Mesh(geo, bm); o.position.set(center.x, floorY, center.z - D * 0.9); o.layers.set(NO_MIRROR);
      g.add(o); extra.push(o);
    }
  }
  return {
    root: g, beams: extra,
    dispose: () => g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const m = o.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.dispose(); } }),
  };
}

/* ---------- contact shadows ---------- */

type Body = Extract<Item, { kind: "box" | "vehicle" | "sphere" }>;
/**
 * The soft darkness where a body meets what it stands on (a cheap ambient occlusion: one blurred spot under each body,
 * fading as the body rises). The support is the highest track or floor right under the body.
 */
export class ContactShadows {
  readonly root = new THREE.Group();
  private tex: THREE.CanvasTexture;
  private spots = new Map<string, THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>();
  constructor(private lift: number) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, im = g.createImageData(128, 128);
    // a rounded box that fades outward; the green channel is the opacity
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      const x = Math.max(0, Math.abs(i - 63.5) / 63.5 - 0.5) / 0.5, y = Math.max(0, Math.abs(j - 63.5) / 63.5 - 0.5) / 0.5;
      const v = 255 * Math.max(0, 1 - Math.hypot(x, y)) ** 1.8;
      im.data.set([v, v, v, 255], (j * 128 + i) * 4);
    }
    g.putImageData(im, 0, 0);
    this.tex = new THREE.CanvasTexture(c);
  }
  update(items: Item[]) {
    const seen = new Set<string>();
    const floors = items.filter((i): i is Extract<Item, { kind: "ground" }> => i.kind === "ground");
    const tracks = items.filter((i): i is Extract<Item, { kind: "track" }> => i.kind === "track");
    for (const it of items) {
      if (it.kind !== "box" && it.kind !== "vehicle" && it.kind !== "sphere") continue;
      if (("opacity" in it && it.opacity) || (it.kind === "box" && it.look !== "crate")) continue;
      const b = it as Body, size = b.kind === "box" ? b.size : b.kind === "sphere" ? [2 * b.r, 2 * b.r, 2 * b.r] : [b.len, 0, b.len * 0.42];
      const [x, y, z] = b.at, bottom = b.kind === "vehicle" ? y : y - size[1] / 2;
      let best: { y: number; tilt: number; gap: number; deep: number } | null = null;
      for (const tr of tracks) for (let i = 1; i < tr.pts.length; i++) {
        const p = tr.pts[i - 1], q = tr.pts[i], dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy;
        if (L2 < 1e-12 || Math.abs(z - p[2]) > tr.width / 2) continue;
        const f = Math.min(1, Math.max(0, ((x - p[0]) * dx + (y - p[1]) * dy) / L2)), cx = p[0] + f * dx, cy = p[1] + f * dy;
        const gap = Math.max(0, Math.hypot(x - cx, y - cy) - size[1] / 2);
        if (gap < size[1] * 1.5 && (!best || gap < best.gap)) best = { y: cy, tilt: Math.atan2(dy, dx), gap, deep: Math.min(tr.width, size[2] * 1.7) };
      }
      if (!best) for (const f of floors) { const gap = bottom - f.y; if (gap > -size[0] * 0.2 && gap < size[0] * 2.5) best = { y: f.y, tilt: 0, gap: Math.max(0, gap), deep: (size[2] || size[0]) * 1.9 }; }
      if (!best) continue;
      seen.add(it.id);
      let m = this.spots.get(it.id);
      if (!m) {
        m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14211b, alphaMap: this.tex, transparent: true, depthWrite: false, toneMapped: false }));
        m.layers.set(NO_MIRROR);
        this.spots.set(it.id, m); this.root.add(m);
      }
      const near = Math.max(0, 1 - best.gap / (size[0] * 2.5)), grow = 1 + 0.6 * (1 - near);
      const at = best.tilt ? this.on(tracks, x, y) ?? [x, best.y] : [x, best.y];
      m.position.set(at[0] - Math.sin(best.tilt) * this.lift, at[1] + Math.cos(best.tilt) * this.lift, z);
      m.rotation.z = best.tilt; m.scale.set(size[0] * 1.5 * grow, 1, best.deep * grow);
      m.material.opacity = 0.62 * near * near;
      m.visible = near > 0.02;
    }
    for (const [id, m] of this.spots) if (!seen.has(id)) { this.root.remove(m); m.geometry.dispose(); m.material.dispose(); this.spots.delete(id); }
  }
  /** The nearest point of the tracks to (x, y). */
  private on(tracks: Extract<Item, { kind: "track" }>[], x: number, y: number) {
    let best: [number, number] | null = null, d = Infinity;
    for (const tr of tracks) for (let i = 1; i < tr.pts.length; i++) {
      const p = tr.pts[i - 1], q = tr.pts[i], dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy || 1;
      const f = Math.min(1, Math.max(0, ((x - p[0]) * dx + (y - p[1]) * dy) / L2)), cx = p[0] + f * dx, cy = p[1] + f * dy, e = Math.hypot(x - cx, y - cy);
      if (e < d) { d = e; best = [cx, cy]; }
    }
    return best;
  }
  dispose() { for (const m of this.spots.values()) { m.geometry.dispose(); m.material.dispose(); } this.tex.dispose(); }
}

/* ---------- models made of one smooth skin ---------- */

/** A closed skin around soft shapes that melt into each other (naive surface nets over a grid). */
function skin(f: (x: number, y: number, z: number) => number, lo: [number, number, number], hi: [number, number, number], step: number) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1), [nx, ny, nz] = n;
  const v = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const vert = new Int32Array(v.length).fill(-1), pos: number[] = [], idx: number[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const corner = (a: number, b: number, d: number) => v[id(i + a, j + b, k + d)];
    for (const [a, b] of EDGES) {
      const p = corner(...a), q = corner(...b);
      if (p < 0 === q < 0) continue;
      const t = p / (p - q); c++;
      sx += a[0] + t * (b[0] - a[0]); sy += a[1] + t * (b[1] - a[1]); sz += a[2] + t * (b[2] - a[2]);
    }
    if (!c) continue;
    vert[id(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / c) * step, lo[1] + (j + sy / c) * step, lo[2] + (k + sz / c) * step);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0;
    if (s !== v[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !s);
    if (s !== v[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !s);
    if (s !== v[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
type C3 = [number, number, number];
const EDGES: [C3, C3][] = [];
for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) EDGES.push([[a & 1, (a >> 1) & 1, (a >> 2) & 1], [(a | b) & 1, ((a | b) >> 1) & 1, ((a | b) >> 2) & 1]]);

const capsule = (p: C3, a: C3, b: C3, ra: number, rb = ra) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = Math.min(1, Math.max(0, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1)));
  return Math.hypot(q[0] - t * d[0], q[1] - t * d[1], q[2] - t * d[2]) - (ra + (rb - ra) * t);
};
const melt = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };

/** Tabby fur painted on a skin: dark bands across the back, a pale belly, chest and muzzle. */
function tabby(g: THREE.BufferGeometry, leg = false) {
  const p = g.getAttribute("position"), col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2);
  const base = new THREE.Color(0x8a7a68), dark = new THREE.Color(0x453a30), pale = new THREE.Color(0xe9dfd0), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const wob = 2.2 * noise3(x * 9 + 40, y * 9 + 40, z * 9 + 40, 3), band = Math.sin((leg ? y * 70 : x * 46) + wob * 2.2);
    c.copy(base).lerp(dark, THREE.MathUtils.smoothstep(band, 0.1, 0.75) * 0.8);
    if (!leg) c.lerp(dark, 0.5 * THREE.MathUtils.smoothstep(y, 0.44, 0.48) * (x < 0.25 ? 1 : 0));
    c.lerp(pale, leg ? THREE.MathUtils.smoothstep(-y, 0.2, 0.25) : Math.max(THREE.MathUtils.smoothstep(-y, -0.285, -0.24), THREE.MathUtils.smoothstep(x, 0.445, 0.48) * (y < 0.49 ? 1 : 0)));
    col.set([c.r, c.g, c.b], i * 3); uv.set([(x + z) * 4, y * 4], i * 2);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** A cat of length 1 facing +x, standing on y = 0: one smooth body, four legs that step with the distance run. */
export function cat(rm: Realism) {
  const g = new THREE.Group(), fur = rm.dress("fur", new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const step = rm.quality === "high" ? 0.0125 : 0.017;
  const body = keep(`cat ${step}`, () => tabby(skin((x, y, z) => {
    const p: C3 = [x, y, Math.abs(z)];
    let d = capsule([x, y, z], [-0.24, 0.37, 0], [0.02, 0.355, 0], 0.092, 0.084);
    d = melt(d, capsule([x, y, z], [0.02, 0.355, 0], [0.2, 0.37, 0], 0.084, 0.092), 0.06);
    d = melt(d, capsule(p, [-0.24, 0.35, 0.045], [-0.2, 0.28, 0.06], 0.062, 0.045), 0.05); // haunches
    d = melt(d, capsule(p, [0.2, 0.36, 0.04], [0.19, 0.28, 0.05], 0.05, 0.036), 0.05); // shoulders
    d = melt(d, capsule([x, y, z], [0.22, 0.39, 0], [0.34, 0.48, 0], 0.062, 0.056), 0.06); // neck
    d = melt(d, Math.hypot(x - 0.385, (y - 0.505) * 1.08, z * 0.98) - 0.078, 0.04); // head
    d = melt(d, Math.hypot(x - 0.448, (y - 0.482) * 1.25, z * 0.95) - 0.034, 0.035); // muzzle
    d = melt(d, capsule(p, [0.37, 0.55, 0.042], [0.362, 0.612, 0.052], 0.03, 0.006), 0.018); // ears
    return d;
  }, [-0.4, 0.2, -0.16], [0.52, 0.66, 0.16], step))).clone();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; parent.add(o); return o; };
  add(body, fur);
  for (const [x, z, s] of [[0.19, 0.052, 1], [0.19, -0.052, -1], [-0.23, 0.058, -1], [-0.23, -0.058, 1]]) {
    // a leg from its joint: thigh, shin and paw, slightly bent like a real one
    const hind = x < 0, b = hind ? -0.035 : 0.012, L = new THREE.Group();
    const top = 0.3;
    const geo = keep(`leg ${hind} ${step}`, () => tabby(skin((px, y, pz) => {
      let d = capsule([px, y, pz], [0, 0, 0], [hind ? 0.03 : -0.004, -0.13, 0], 0.042, 0.027);
      d = melt(d, capsule([px, y, pz], [hind ? 0.03 : -0.004, -0.13, 0], [b, -0.265, 0], 0.026, 0.02), 0.02);
      return melt(d, capsule([px, y, pz], [b, -0.28, 0], [b + 0.035, -0.281, 0], 0.021, 0.018), 0.02);
    }, [-0.09, -0.32, -0.06], [0.1, 0.06, 0.06], step), true)).clone();
    add(geo, fur, L);
    L.position.set(x, top, z); L.name = "leg"; L.userData.swing = s;
    g.add(L);
  }
  // the tail, thinning and curling up, and the eyes and nose
  const curve = new THREE.CatmullRomCurve3([[-0.29, 0.39, 0], [-0.39, 0.42, 0], [-0.45, 0.5, 0.01], [-0.46, 0.6, 0.015], [-0.42, 0.68, 0.01]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const tail = new THREE.TubeGeometry(curve, 28, 0.024, 10), tp = tail.getAttribute("position");
  for (let i = 0; i < tp.count; i++) { const f = Math.floor(i / 11) / 28, c = curve.getPointAt(Math.min(1, f)), k = f > 0.999 ? 0 : 1 - 0.35 * f; tp.setXYZ(i, c.x + (tp.getX(i) - c.x) * k, c.y + (tp.getY(i) - c.y) * k, c.z + (tp.getZ(i) - c.z) * k); }
  tail.computeVertexNormals();
  add(tabby(tail), fur);
  const eye = rm.dress("glass", new THREE.MeshStandardMaterial({ color: 0x9db53c })), black = new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.3 });
  for (const z of [-1, 1]) {
    const e = add(new THREE.SphereGeometry(0.0145, 14, 10), eye); e.position.set(0.443, 0.52, z * 0.036);
    const q = add(new THREE.SphereGeometry(0.0085, 10, 8), black); q.position.set(0.4535, 0.521, z * 0.0395); q.scale.set(0.6, 1.2, 0.6);
  }
  const nose = add(new THREE.SphereGeometry(0.0095, 10, 8), new THREE.MeshStandardMaterial({ color: 0xb06a62, roughness: 0.5 })); nose.position.set(0.481, 0.492, 0);
  return g;
}

/** A space shuttle about 2 units long, nose toward +x, its back up (+y): white body, dark belly, delta wings, engines off. */
export function shuttle(rm: Realism) {
  const g = new THREE.Group();
  const white = rm.dress("hull", new THREE.MeshStandardMaterial({ color: 0xeef0f0 })), black = rm.dress("hull", new THREE.MeshStandardMaterial({ color: 0x23262b }));
  const glass = rm.dress("glass", new THREE.MeshStandardMaterial({ color: 0x141b22 })), bell = rm.dress("galv", new THREE.MeshStandardMaterial({ color: 0x5b6169 }));
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: C3) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  // the fuselage: one turned profile, slightly flattened
  const prof: [number, number][] = [[0, 1], [0.05, 0.985], [0.11, 0.93], [0.16, 0.84], [0.195, 0.7], [0.205, 0.5], [0.205, -0.72], [0.19, -0.8], [0, -0.8]];
  add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 32).rotateZ(-Math.PI / 2), white, [0, 0, 0]);
  add(new THREE.SphereGeometry(0.075, 20, 14), black, [0.94, -0.01, 0]).scale.set(1, 0.95, 1.05);
  // the wings: a flat plate of the double-delta shape, white above, with dark leading edges and belly
  const half: [number, number][] = [[0.52, 0.16], [0.02, 0.36], [-0.5, 0.86], [-0.74, 0.88], [-0.78, 0.16]];
  const plate = (inset: number, h: number, m: THREE.Material, y: number) => {
    for (const s of [-1, 1]) {
      const shape = new THREE.Shape(half.map(([x, z], i) => new THREE.Vector2(x - (i < 4 ? inset : 0), s * (z - (i > 0 && i < 4 ? inset * 0.6 : 0)))));
      add(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2), m, [0, y, 0]);
    }
  };
  plate(0, 0.035, black, -0.09); plate(0.035, 0.012, white, -0.075);
  // the closed cargo doors (seams), the windows, the tail fin, the two engine pods and three cold engines
  for (const z of [-0.1, 0, 0.1]) add(new THREE.BoxGeometry(0.98, 0.004, 0.006), black, [-0.06, Math.sqrt(0.205 ** 2 - z * z) + 0.001, z]);
  for (const x of [-0.55, -0.06, 0.43]) add(new THREE.TorusGeometry(0.2055, 0.0025, 6, 40).rotateY(Math.PI / 2), black, [x, 0, 0]);
  for (const z of [-0.075, -0.026, 0.026, 0.075]) add(new THREE.BoxGeometry(0.06, 0.012, 0.038), glass, [0.735, 0.168 - Math.abs(z) * 0.35, z]).rotation.set(z * -2.2, 0, -0.42);
  const fin = new THREE.Shape([[-0.42, 0.15], [-0.74, 0.62], [-0.9, 0.62], [-0.8, 0.15]].map(([x, y]) => new THREE.Vector2(x, y)));
  add(new THREE.ExtrudeGeometry(fin, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015), white, [0, 0, 0]);
  for (const z of [-0.13, 0.13]) add(new THREE.CapsuleGeometry(0.075, 0.26, 6, 18).rotateZ(Math.PI / 2), white, [-0.68, 0.13, z]);
  for (const [y, z] of [[0.09, 0], [-0.05, -0.09], [-0.05, 0.09]]) add(new THREE.CylinderGeometry(0.045, 0.075, 0.13, 20, 1, true).rotateZ(-Math.PI / 2), bell, [-0.85, y, z]);
  return g;
}

/**
 * A rover in a unit box, its wheels toward −x (the planet) and its nose toward −z: seen from above the orbit it shows its
 * side, as it stands on the planet's rim.
 */
export function rover(rm: Realism) {
  const g = new THREE.Group();
  const body = rm.dress("hull", new THREE.MeshStandardMaterial({ color: 0xf2c230 })), gold = rm.dress("galv", new THREE.MeshStandardMaterial({ color: 0xe6e8ea }));
  // light mesh wheels (like a lunar rover's) and racing yellow: dark ones vanished against the rock and the night
  const tyre = new THREE.MeshStandardMaterial({ color: 0xaeb4bb, roughness: 0.8 }), glass = rm.dress("glass", new THREE.MeshStandardMaterial({ color: 0x16222e }));
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: C3) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  for (const z of [-0.36, 0, 0.36]) for (const y of [-0.38, 0.38]) {
    add(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 24), tyre, [-0.33, y, z]);
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.21, 6), gold, [-0.33, y, z]);
  }
  add(new THREE.BoxGeometry(0.12, 0.62, 0.96), gold, [-0.17, 0, 0]);
  add(new THREE.CapsuleGeometry(0.21, 0.36, 8, 22).rotateX(Math.PI / 2), body, [0.08, 0, -0.08]).scale.set(1, 1.5, 1);
  add(new THREE.SphereGeometry(0.17, 22, 16), glass, [0.12, 0, -0.3]).scale.set(1, 1.45, 1);
  add(new THREE.BoxGeometry(0.24, 0.5, 0.2), body, [0.02, 0, 0.36]);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8).rotateZ(Math.PI / 2), tyre, [0.3, 0, 0.36]);
  add(new THREE.SphereGeometry(0.08, 18, 8, 0, 2 * Math.PI, 0, 1.2).rotateZ(Math.PI / 2), body, [0.44, 0, 0.36]);
  return g;
}

/** Small puffs of dust (positions, sizes and fading come from the scene, computed from the model's own times). */
export function dustSprite(tex: THREE.Texture) {
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xd8cbb4, transparent: true, depthWrite: false, toneMapped: false }));
}
export function dustTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,0.9)"); r.addColorStop(0.5, "rgba(255,255,255,0.4)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
