import * as THREE from "three";
import { asset } from "./assets";
import { createActor, type CharacterActor } from "./actor";
import { SiameseCat } from "./living";
import { apollo, burstTexture, dustSprite, dustTexture, NO_MIRROR, rover, shuttle, type Realism } from "./realism";
import { floorTexture, net, scenery, TILE_M, type Surface } from "./environment";
import { helixPoints } from "@/lib/animations3d/math";
import { vehicleBox, type Item, type Label3, type Tone3, type V3, type VehicleLook } from "@/lib/animations3d/types";

/**
 * three.js objects for the items of a 3D scene. Each item id keeps one object; every frame only its transform (or, for
 * a spring, its geometry) is updated. Materials remember their tone, so a theme change recolors everything.
 */

export const TONE_VARS: Record<Tone3 | "paper", [string, string]> = {
  body: ["--d-body", "#64748b"],
  b2: ["--d-b2", "#6d28d9"],
  paint: ["--d-paint", "#f2b705"],
  paint2: ["--d-paint2", "#16a34a"],
  ask: ["--d-ask", "#ea580c"],
  data: ["--d-dim", "#475569"],
  force: ["--d-force", "#dc2626"],
  weight: ["--d-weight", "#d97706"],
  contact: ["--d-contact", "#0d9488"],
  vel: ["--d-vel", "#1d4ed8"],
  acc: ["--d-acc", "#7c3aed"],
  line: ["--d-line", "#334155"],
  soft: ["--d-fill", "#e2e8f0"],
  text: ["--d-label", "#0f172a"],
  runner: ["--d-runner", "#1e3a8a"],
  ground: ["--d-ground", "#cbd5e1"],
  paper: ["--d-paper", "#ffffff"],
};
/**
 * Colors that are not tones: the name plate painted on a crate's front face (a light plate with dark ink, the same on a
 * light or dark page, because the wooden crate is the same), and the bright flash of a blinking string.
 */
export const EXTRA_VARS = {
  stamp: ["--d-stamp", "#fbf6e9"],
  stampInk: ["--d-stamp-ink", "#1a1008"],
  flash: ["--d-flash", "#14181f"],
} as const;

export type Palette = Record<Tone3 | "paper" | keyof typeof EXTRA_VARS, THREE.Color>;

/** The ink tones of lines, axes and marks drawn into the 3D scene itself (not the HTML labels, which have a halo). */
const INK = ["line", "text", "data"] as const;

/**
 * Reads the `--d-*` colors from the element (light or dark, as the host page sets them). On a bright world (a daytime
 * sky, a lab room), which looks the same on a light or a dark page, the ink drawn into the scene keeps its dark
 * light-page color: a dark page's light ink would vanish against the bright sky (2015's board in dark mode).
 */
export function readPalette(el: Element, bright = false): Palette {
  const cs = getComputedStyle(el);
  const p = Object.fromEntries([...Object.entries(TONE_VARS), ...Object.entries(EXTRA_VARS)].map(([k, [v, d]]) => [k, new THREE.Color(cs.getPropertyValue(v).trim() || d)])) as Palette;
  if (bright) for (const k of INK) p[k] = new THREE.Color(TONE_VARS[k][1]);
  return p;
}

/** A see-through copy of a material, for one body (its opacity is set at every moment); its textures stay shared. */
function faded<M extends THREE.Material>(m: M): M {
  const c = m.clone() as M;
  c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
  c.transparent = true; c.userData = { faded: true };
  return c;
}

/** Hebrew letters in a name: it is written on a wide plate (2:1) instead of a square one. */
export const isHebrew = (text: string) => /[\u0590-\u05ff]/.test(text);
/** The plate's width over its height (see `stampCanvas`). */
export const plateAspect = (text: string) => (isHebrew(text) ? 2 : 1);

/**
 * A body's name on the body: a canvas with a light plate, a dark frame and a bold name (colors from the palette). A Latin
 * letter fills a square plate; a Hebrew word is written right to left on a wide one.
 */
function stampCanvas(text: string, p: Palette): HTMLCanvasElement {
  const a = plateAspect(text), c = document.createElement("canvas");
  c.width = 256 * a; c.height = 256;
  const g = c.getContext("2d")!;
  const css = (col: THREE.Color) => `#${col.getHexString()}`;
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  rr(6, 6, c.width - 12, 244, 34); g.fillStyle = css(p.stampInk); g.fill();
  rr(20, 20, c.width - 40, 216, 24); g.fillStyle = css(p.stamp); g.fill();
  g.fillStyle = css(p.stampInk);
  g.textAlign = "center"; g.textBaseline = "middle";
  if (isHebrew(text)) {
    g.direction = "rtl";
    let size = 150;
    g.font = `800 ${size}px Heebo, Arial, sans-serif`;
    size = Math.min(size, (size * (c.width - 70)) / Math.max(1, g.measureText(text).width));
    g.font = `800 ${Math.round(size)}px Heebo, Arial, sans-serif`;
    g.fillText(text, c.width / 2, 134);
    return c;
  }
  const size = text.length > 1 ? 150 / Math.sqrt(text.length) : 190;
  g.font = `900 ${Math.round(size)}px Arial, Helvetica, sans-serif`;
  g.fillText(text, 128, 138);
  return c;
}
/** The plain text of a simple TeX name ("A", "m_1", "M'"): letters, digits and a prime (M and M′ are two bodies). */
const plainName = (tex: string) => tex.replace(/\\prime/g, "'").replace(/\\[a-zA-Z]+/g, "").replace(/[^A-Za-z0-9']/g, "").replace(/'/g, "\u2032");

/**
 * Where a vehicle's name is painted (owner, 2026-12-15: names on the bodies, not floating beside them): the middle of the
 * plate and its height, in the vehicle's own units (length 1), on the side that faces the viewer (+z).
 */
export const VEHICLE_PLATE: Partial<Record<VehicleLook, { x: number; y: number; z: number; h: number }>> = {
  car: { x: 0.02, y: 0.19, z: 0.214, h: 0.16 },
  sportscar: { x: 0.0, y: 0.128, z: 0.236, h: 0.1 },
  policebike: { x: -0.17, y: 0.4, z: 0.082, h: 0.085 },
  truck: { x: -0.13, y: 0.215, z: 0.122, h: 0.21 },
  motorcycle: { x: -0.04, y: 0.3, z: 0.105, h: 0.14 },
  cart: { x: 0, y: 0.2, z: 0.232, h: 0.17 },
  rocket: { x: 0, y: 0.4, z: 0.071, h: 0.11 },
  boat: { x: -0.08, y: 0.1, z: 0.172, h: 0.08 },
};
/** The name painted on a body, as plain text: a TeX name's letters ("A", "m1") or a Hebrew word. */
export const nameText = (L: Label3 | undefined) => (!L || !L.onBody ? "" : "tex" in L ? plainName(L.tex) : L.heb);

const Y = new THREE.Vector3(0, 1, 0);
const v3 = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

type Node = { kind: Item["kind"]; obj: THREE.Object3D; key?: string };

/** Polyline as a curve (no overshoot between the points, unlike a spline). */
class PolyCurve extends THREE.Curve<THREE.Vector3> {
  private acc: number[] = [0];
  constructor(private pts: THREE.Vector3[]) {
    super();
    for (let i = 1; i < pts.length; i++) this.acc.push(this.acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  }
  getPoint(u: number, target = new THREE.Vector3()) {
    const L = this.acc[this.acc.length - 1], s = Math.min(Math.max(u, 0), 1) * L;
    let i = 1;
    while (i < this.acc.length - 1 && this.acc[i] < s) i++;
    const f = (s - this.acc[i - 1]) / (this.acc[i] - this.acc[i - 1] || 1);
    return target.copy(this.pts[i - 1]).lerp(this.pts[i], f);
  }
}

/**
 * Metal without an environment map. A reflection map needs three.js's PMREM blur shaders, and with the logarithmic depth
 * buffer (no flicker on long roads) those shaders fail to validate on Windows (ANGLE): two console errors on load. So
 * metal is lit by the direct studio lights only (`Viewport3D`: sky light, sun, a front key and a rim light), and its
 * metalness is scaled down (`SHINE`) so a polished part reads as bright satin metal with highlights, not as a black mirror.
 */
const SHINE = 0.45;
function metallic(color: number, rough: number, metal: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal * SHINE, ...extra });
}

const VECTOR_TONES = new Set<Tone3>(["ask", "force", "weight", "contact", "vel", "acc"]);

/** Texture coordinates of a unit box that stands for `size`: one repeat every `cell`, face by face. */
function grain(geo: THREE.BoxGeometry, [w, h, d]: V3, cell: number) {
  const uv = geo.getAttribute("uv"), faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [a, b] = faces[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * Math.max(1, a / cell), uv.getY(i) * Math.max(1, b / cell)); }
}

export class SceneGraph {
  readonly root = new THREE.Group();
  private nodes = new Map<string, Node>();
  private mats = new Map<string, THREE.Material>();
  private grain: THREE.CanvasTexture | null = null;

  /** `unit`: a hundredth of the scene's size, for line thickness, arrow heads and dashes. */
  /** Textured materials (crates, steel, station): not recolored by the theme. */
  private extra = new Map<string, THREE.Material>();
  private floorMat: THREE.MeshStandardMaterial | null = null;
  /** Strings that pulse (an asked tension): glow and thickness change smoothly with time. */
  private pulsing = new Set<THREE.Mesh>();
  /** The names painted on boxes (one material per name), redrawn when the theme changes. */
  private stamps = new Map<string, THREE.MeshBasicMaterial>();
  /** `floor`: a real surface for the ground (grass or parquet), with `k` world units per meter to size its tiles. */
  constructor(private palette: Palette, private unit: number, private floor: { surface: Surface; k: number } | null = null, private rm: Realism | null = null) {}
  /** The floor planes (left out of their own mirror picture). */
  readonly floors: THREE.Mesh[] = [];
  private dustMap: THREE.Texture | null = null;
  private burstMap: THREE.Texture | null = null;
  /** The light rim around every arrow outdoors. */
  private rim: THREE.MeshBasicMaterial | null = null;
  /** The dark outline of a small or thin body outdoors. */
  private edge: THREE.MeshBasicMaterial | null = null;
  private outline() { return (this.edge ??= new THREE.MeshBasicMaterial({ color: "#0d1f18", side: THREE.BackSide, fog: false })); }

  /** A ground plane whose texture repeats every tile of the surface (in meters). */
  private floorPlane(w: number, d: number) {
    const f = this.floor!;
    if (!this.floorMat && this.rm?.world === "lab") this.floorMat = this.rm.dress("tile", new THREE.MeshStandardMaterial());
    if (!this.floorMat) {
      this.floorMat = new THREE.MeshStandardMaterial({ map: floorTexture(f.surface), roughness: f.surface === "tile" ? 0.5 : f.surface === "concrete" ? 0.85 : 1 });
      this.rm?.dress(f.surface, this.floorMat);
    }
    const geo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    const uv = geo.getAttribute("uv"), tile = TILE_M[f.surface] * f.k;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile);
    const m = new THREE.Mesh(geo, this.floorMat);
    m.receiveShadow = true;
    this.floors.push(m);
    return m;
  }

  private mat(tone: Tone3, kind: "solid" | "glossy" | "matte" | "line" | "dash" | "faint" | "ghost" | "over" = "solid"): THREE.Material {
    const key = `${tone}:${kind}`;
    let m = this.mats.get(key);
    if (!m) {
      const color = this.palette[tone].clone();
      if (kind === "line") m = new THREE.LineBasicMaterial({ color });
      else if (kind === "dash") m = new THREE.LineDashedMaterial({ color, dashSize: this.unit * 1.4, gapSize: this.unit * 0.9 });
      // a hint that is nearly invisible: a see-through dashed outline (the circle of a circular stretch of track)
      else if (kind === "faint") m = new THREE.LineDashedMaterial({ color, dashSize: this.unit * 2.2, gapSize: this.unit * 1.6, transparent: true, opacity: 0.5, depthWrite: false });
      else if (kind === "ghost") m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false });
      else m = new THREE.MeshStandardMaterial({ color, roughness: kind === "glossy" ? 0.18 : kind === "matte" ? 1 : 0.55, metalness: kind === "glossy" ? 0.25 : 0.02, side: THREE.DoubleSide });
      if (kind === "over") { m.depthTest = false; m.transparent = true; }
      m.userData.tone = tone;
      if (this.rm && kind === "glossy" && (tone === "paint" || tone === "paint2")) this.rm.dress("paint", m as THREE.MeshStandardMaterial);
      // a vector keeps its own color in any light (the night side of a planet, a shadow)
      if (this.rm && (kind === "solid" || kind === "over") && VECTOR_TONES.has(tone)) { const s = m as THREE.MeshStandardMaterial; s.emissive.copy(color); s.emissiveIntensity = 0.4; }
      this.mats.set(key, m);
    }
    return m;
  }

  setPalette(p: Palette) {
    this.palette = p;
    for (const m of this.mats.values()) { const s = m as THREE.MeshStandardMaterial, c = p[m.userData.tone as Tone3]; s.color?.copy(c); if (s.emissiveIntensity === 0.4) s.emissive.copy(c); }
    for (const [text, m] of this.stamps) { const t = m.map as THREE.CanvasTexture; t.image = stampCanvas(text, p); t.needsUpdate = true; }
  }

  /** The plate with `name` painted on `o` (made, replaced or removed to match; none for an empty name). */
  private plate(o: THREE.Object3D, name: string) {
    let plate = o.userData.plate as THREE.Mesh | undefined;
    if (plate && plate.userData.text !== name) { o.remove(plate); plate.geometry.dispose(); plate = undefined; }
    if (name && !plate) {
      plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.stamp(name));
      plate.userData.text = name;
      o.add(plate);
    }
    o.userData.plate = plate;
    return plate;
  }

  private stamp(text: string) {
    let m = this.stamps.get(text);
    if (!m) {
      const t = new THREE.CanvasTexture(stampCanvas(text, this.palette));
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      // not shaded by the light: the name stays crisp and high-contrast from any side the student turns to
      // it sits a real gap off the face (no polygon offset: it does not act on the logarithmic depth buffer)
      m = new THREE.MeshBasicMaterial({ map: t });
      this.stamps.set(text, m);
    }
    return m;
  }

  /** Makes the objects match the items: creates new ones, updates the others, removes the ones that are gone. */
  sync(items: Item[]) {
    const seen = new Set<string>();
    for (const it of items) {
      seen.add(it.id);
      let n = this.nodes.get(it.id);
      if (n && n.kind !== it.kind) { this.drop(it.id); n = undefined; }
      if (!n) { 
        n = { kind: it.kind, obj: this.create(it) }; this.nodes.set(it.id, n); this.root.add(n.obj);
        // vectors, measures and construction lines are never mirrored in a polished floor
        if (this.rm && (it.kind === "arrow" || it.kind === "dim" || it.kind === "ring" || it.kind === "dust" || it.kind === "impact" || (it.kind === "line" && (it.dashed || it.faint)))) n.obj.traverse((o) => o.layers.set(NO_MIRROR));
      }
      this.update(n, it);
    }
    for (const id of [...this.nodes.keys()]) if (!seen.has(id)) this.drop(id);
  }

  /**
   * Called every frame: the blinking strings (an asked tension) flash between bright crimson and near-black (owner, 2026-12-30: vivid
   * colors; the white flash vanished on the light walls), glowing and swelling, about 1.5 times a second, also while the animation is paused. With reduced motion they stay crimson and
   * thick, without blinking.
   */
  /** Something blinks (the picture changes also while nothing moves). */
  get pulses() { return this.pulsing.size > 0; }
  tick(now: number, still = false) {
    // about 1.5 times a second: crimson ⇄ near-black, with the glow and the thickness
    // half the time crimson, half the time the flash, with short soft changes between them (not a slow fade)
    const s = still ? 0 : 0.5 + 0.5 * Math.tanh(3 * Math.sin((now / 1000) * 2 * Math.PI * 1.5));
    for (const m of this.pulsing) {
      const mat = m.material as THREE.MeshStandardMaterial, c = this.palette[m.userData.pulse as Tone3];
      mat.color.copy(c).lerp(this.palette.flash, s);
      mat.emissive.copy(c).lerp(this.palette.flash, s);
      mat.emissiveIntensity = 0.75 * (1 - s);
      const w = 2.6 + 1.2 * s;
      m.scale.x = w; m.scale.z = w;
    }
  }

  private drop(id: string) {
    const n = this.nodes.get(id);
    if (!n) return;
    if (n.kind === "impact") (n.obj as THREE.Sprite).material.dispose();
    if (n.obj instanceof THREE.Mesh && this.pulsing.has(n.obj)) { this.pulsing.delete(n.obj); (n.obj.material as THREE.Material).dispose(); }
    this.root.remove(n.obj);
    const actor = n.obj.userData.actor as CharacterActor | undefined;
    if (actor) actor.dispose();
    else n.obj.traverse((o) => { const g = (o as THREE.Mesh).geometry, m = (o as THREE.Mesh).material as THREE.Material | undefined; if (g) g.dispose(); if (m?.userData?.faded) m.dispose(); });
    this.nodes.delete(id);
  }

  dispose() {
    for (const id of [...this.nodes.keys()]) this.drop(id);
    for (const m of this.mats.values()) m.dispose();
    for (const m of this.extra.values()) { (m as THREE.MeshStandardMaterial).map?.dispose(); m.dispose(); }
    this.grain?.dispose();
    for (const m of this.stamps.values()) { m.map?.dispose(); m.dispose(); }
    this.floorMat?.map?.dispose(); this.floorMat?.dispose(); this.dustMap?.dispose(); this.burstMap?.dispose(); this.rim?.dispose(); this.edge?.dispose();
  }

  /** Screen obstacles for the labels: the bodies (center and a radius in world units). */
  bodies(): { at: THREE.Vector3; r: number }[] {
    const out: { at: THREE.Vector3; r: number }[] = [];
    for (const n of this.nodes.values()) {
      if ((n.kind === "sphere" || n.kind === "box") && n.obj.visible) out.push({ at: n.obj.position.clone(), r: n.obj.userData.r ?? 0 });
      // a vehicle: its middle (half its height above the ground point)
      else if (n.kind === "vehicle") out.push({ at: n.obj.position.clone().add(new THREE.Vector3(0, n.obj.userData.r ?? 0, 0)), r: n.obj.userData.r ?? 0 });
    }
    return out;
  }

  private create(it: Item): THREE.Object3D {
    const u = this.unit;
    switch (it.kind) {
      // drawn over the picture as HTML (see Viewport3D), never in the 3D scene
      case "halo": return new THREE.Group();
      case "pin": {
        // a map pin of height 1 (scaled by `h`): a dark stem, a glossy head in its tone with a light rim, a small dark foot
        const g = new THREE.Group(), ink = this.fixedMat("dark", 0x2b2f35, 0.7), rim = this.fixedMat("white", 0xf3f4f6, 0.45);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.78, 10).translate(0, 0.39, 0), ink);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), this.mat(it.tone, "glossy"));
        head.position.y = 0.8;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 32), rim);
        ring.position.y = 0.8;
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20).translate(0, 0.015, 0), ink);
        for (const m of [stem, head, ring, foot]) m.castShadow = true;
        g.add(stem, head, ring, foot);
        return g;
      }
      case "sphere": {
        if (it.look === "shuttle" && this.rm) return shuttle(this.rm);
        if (it.look === "station" || it.look === "apollo") { const g = it.look === "apollo" && this.rm ? apollo(this.rm) : this.station(); if (it.over) overPlanet(g, it.over); return g; }
        if (it.look === "shuttle") return this.station();
        // in space a moon or a planet is rock, not chrome (chrome turns black against the sky); a painted craft is glossy
        if (it.look === "ball" && !it.opacity && this.rm?.world === "space") {
          if (it.tone === "paint" || it.tone === "paint2") return new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), this.mat(it.tone, "glossy"));
          return this.create({ kind: "planet", id: it.id, r: 1, spin: 0, look: it.tone === "b2" ? "mars" : "moon" });
        }
        // outdoors a ball is painted (racing yellow, a second one racing green) with a dark rim: grey steel melts into the clouds
        if (it.look === "ball" && !it.opacity && this.rm?.world === "outdoor") {
          const b = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), this.mat(it.tone === "b2" ? "paint2" : "paint", "glossy"));
          b.add(new THREE.Mesh(new THREE.SphereGeometry(1.09, 32, 20), this.outline())); b.castShadow = true;
          return b;
        }
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), it.opacity ? this.ghost(it.opacity) : it.look === "ball" ? this.steel(it.tone) : it.look === "football" ? this.football() : this.mat(it.tone));
        m.castShadow = true;
        return m;
      }
      case "box": {
        if (it.look === "rover" && this.rm) return rover(this.rm);
        const geo = new THREE.BoxGeometry(1, 1, 1);
        // the grain of brushed steel and of asphalt keeps its size on a wide plate or a long road
        if (this.rm && (it.look === "steel" || it.look === "road" || it.look === "asphalt")) grain(geo, it.size, u * (it.look === "steel" ? 30 : 12));
        const m = new THREE.Mesh(geo, it.look === "crate" ? (it.opacity === undefined ? this.crate(it.tone) : faded(this.crate(it.tone))) : it.look === "building" ? this.building() : it.look === "steel" || it.look === "rover" ? this.metal("galv") : it.look === "wood" ? this.wood() : it.look === "water" ? this.fixedMat("water", 0x3f86a3, 0.2, 0.1) : it.look === "road" || it.look === "asphalt" || it.look === "marking" || it.look === "shoulder" || it.look === "paper" ? this.surface(it.look) : it.opacity ? this.mat(it.tone, "ghost") : this.mat(it.tone));
        m.castShadow = true; m.receiveShadow = true;
        // a long thin body (a javelin) gets a dark outline, so it never melts into the stands behind it
        if (this.rm?.world === "outdoor" && !it.opacity && (it.tone === "paint" || it.tone === "paint2") && it.size[0] > 5 * it.size[1]) {
          const o = new THREE.Mesh(new THREE.BoxGeometry(1 + (0.6 * it.size[1]) / it.size[0], 1.6, 1.6), this.outline());
          m.add(o);
        }
        return m;
      }
      case "spring": {
        // spring steel: polished metal under the studio lights; orange enamel when the part asks about the spring itself
        const m = new THREE.Mesh(new THREE.BufferGeometry(), it.tone === "ask" ? this.mat("ask", "glossy") : this.metal("chrome"));
        m.castShadow = true;
        return m;
      }
      case "line": {
        if ((it.width ?? 1) >= 2 && it.pts.length === 2) {
          if (it.pulse) {
            // its own glowing material, animated in tick(); a little thicker than a plain string
            const c = this.palette[it.tone].clone();
            const m = new THREE.Mesh(new THREE.CylinderGeometry(u * 0.12, u * 0.12, 1, 10).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6, roughness: 0.4 }));
            m.userData.pulse = it.tone;
            this.pulsing.add(m);
            return m;
          }
          return new THREE.Mesh(new THREE.CylinderGeometry(u * 0.12, u * 0.12, 1, 8).translate(0, 0.5, 0), this.mat(it.tone));
        }
        const l = new THREE.Line(new THREE.BufferGeometry(), this.mat(it.tone, it.faint ? "faint" : it.dashed ? "dash" : "line"));
        return l;
      }
      case "arrow": {
        const g = new THREE.Group(), mat = this.mat(it.tone, it.over ? "over" : "solid");
        let shaft: THREE.Object3D;
        if (it.fixed && !it.grows) {
          // an asked quantity (fixed length, never in proportion): a segmented shaft, so it never looks like a known size
          shaft = new THREE.Group();
          for (let i = 0; i < 5; i++) shaft.add(new THREE.Mesh(new THREE.CylinderGeometry(u * 0.34, u * 0.34, 0.13, 12).translate(0, 0.065 + i * 0.2175, 0), mat));
        } else shaft = new THREE.Mesh(new THREE.CylinderGeometry(u * 0.32, u * 0.32, 1, 12).translate(0, 0.5, 0), mat);
        const head = new THREE.Mesh(new THREE.ConeGeometry(u * 0.95, 1, 18).translate(0, -0.5, 0), mat);
        if (it.over) { head.renderOrder = 5; shaft.traverse((o) => { o.renderOrder = 5; }); }
        // outdoors a thin light rim keeps every arrow bright and clear on the photo behind it (owner, 2026-12-30)
        if (this.rm?.world === "outdoor") {
          const rim = (this.rim ??= new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.BackSide, fog: false, toneMapped: false }));
          const parts = shaft instanceof THREE.Mesh ? [shaft] : [...shaft.children] as THREE.Mesh[];
          for (const p of parts) {
            const b = new THREE.Box3().setFromBufferAttribute(p.geometry.getAttribute("position") as THREE.BufferAttribute), r = u * 0.54;
            p.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, b.max.y - b.min.y, 12).translate(0, (b.min.y + b.max.y) / 2, 0), rim));
          }
          head.add(new THREE.Mesh(new THREE.ConeGeometry(u * 1.28, 1.22, 18).translate(0, -0.49, 0), rim));
        }
        shaft.name = "shaft"; head.name = "head";
        g.add(shaft, head);
        return g;
      }
      case "label":
        return new THREE.Object3D();
      case "dim": {
        const g = new THREE.Group();
        g.add(new THREE.LineSegments(new THREE.BufferGeometry(), this.mat(it.tone ?? "data", "line")));
        return g;
      }
      case "ground": {
        const g = new THREE.Group();
        if (this.floor) {
          // a real floor: the scene's area, and the same floor far around it (fog fades it into the horizon)
          // (in a real room one plane: two would not meet tile to tile)
          if (!this.rm) g.add(this.floorPlane(it.size[0], it.size[1]));
          const far = this.floorPlane(Math.max(...it.size) * 30, Math.max(...it.size) * 30);
          far.position.y = -u * 0.1;
          g.add(far);
          return g;
        }
        const mat = it.rough ? (this.mat("ground", "matte") as THREE.MeshStandardMaterial).clone() : this.mat("ground", "glossy");
        if (it.rough) { (mat as THREE.MeshStandardMaterial).map = it.look === "pitch" ? this.pitchTexture(it.size[0]) : this.grainTexture(); mat.userData.tone = "ground"; this.mats.set(`ground:rough:${it.id}`, mat); }
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(it.size[0], it.size[1]).rotateX(-Math.PI / 2), mat);
        plane.receiveShadow = true;
        g.add(plane);
        if (it.grid) {
          const n = Math.max(2, Math.round(Math.max(...it.size) / it.grid));
          const grid = new THREE.GridHelper(n * it.grid, n, this.palette.line, this.palette.line);
          (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.22;
          grid.scale.set(it.size[0] / (n * it.grid), 1, it.size[1] / (n * it.grid));
          grid.position.y = u * 0.02;
          g.add(grid);
        }
        return g;
      }
      case "pulley": {
        // a dark anodized wheel with a V groove for the string, six spokes and a steel hub, in a steel fork bracket
        const g = new THREE.Group(), wheel = new THREE.Group();
        wheel.name = "wheel";
        const prof: [number, number][] = [[0.84, -0.11], [1.0, -0.11], [1.0, -0.06], [0.88, 0], [1.0, 0.06], [1.0, 0.11], [0.84, 0.11], [0.84, -0.11]];
        const rim = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64).rotateX(Math.PI / 2), this.metal("anodized"));
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 24).rotateX(Math.PI / 2), this.metal("chrome"));
        rim.castShadow = true;
        wheel.add(rim, hub);
        for (let i = 0; i < 6; i++) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.07).translate(0, 0.5, 0), this.metal("anodized"));
          spoke.rotation.z = (i * Math.PI) / 3;
          wheel.add(spoke);
        }
        // a white mark on the rim, so the turning shows
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.225).translate(0, 0.93, 0), this.mat("soft"));
        wheel.add(mark);
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 16).rotateX(Math.PI / 2), this.metal("chrome"));
        g.add(wheel, axle);
        for (const z of [-0.26, 0.26]) {
          const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.55, 0.05).translate(0, 0.62, 0), this.metal("galv"));
          plate.position.z = z; plate.castShadow = true;
          g.add(plate);
        }
        return g;
      }
      case "track": {
        // a solid deck: its top is exactly the curve (a body rests on it), with real thickness below the surface, so no
        // body's face ever lies on the same plane as a paper-thin ribbon (no z-fighting, owner 2026-12-21); one-sided
        // faces, so nothing is drawn twice where a body touches it
        const g = new THREE.Group();
        const pts = it.pts.map(v3), half = it.width / 2, ice = it.look === "ice";
        const th = it.width * (ice ? 0.1 : 0.14);
        // the side below the surface: right of the direction of travel (left of it is where bodies ride)
        const down = pts.map((p, i) => {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
          const d = new THREE.Vector3().subVectors(b, a).normalize();
          return new THREE.Vector3(d.y, -d.x, 0);
        });
        const strip = (A: (i: number) => THREE.Vector3, B: (i: number) => THREE.Vector3) => {
          const pos: number[] = [], idx: number[] = [], uv: number[] = [];
          let s = 0;
          pts.forEach((_, i) => { const a = A(i), b = B(i); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); if (i > 0) s += pts[i].distanceTo(pts[i - 1]) / it.width; uv.push(s, 0, s, 1); if (i > 0) { const k = 2 * (i - 1); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
          return geo;
        };
        const at = (i: number, z: number, depth = 0) => pts[i].clone().addScaledVector(down[i], depth).setZ(pts[i].z + z);
        const top = new THREE.Mesh(strip((i) => at(i, half), (i) => at(i, -half)), ice ? this.ice() : this.rm && !it.smooth ? this.roughTrack() : this.metal(it.smooth ? "graphite" : "galv"));
        top.receiveShadow = true;
        // the deck under the surface: the same faces turned the other way, and its two side walls
        const deckMat = this.deck(ice);
        const bottom = new THREE.Mesh(strip((i) => at(i, -half, th), (i) => at(i, half, th)), deckMat);
        const front = new THREE.Mesh(strip((i) => at(i, half, th), (i) => at(i, half)), deckMat);
        const back = new THREE.Mesh(strip((i) => at(i, -half), (i) => at(i, -half, th)), deckMat);
        for (const m of [bottom, front, back]) { m.castShadow = true; m.receiveShadow = true; }
        g.add(top, bottom, front, back);
        // which way the strips face depends on the curve's direction: make sure the running surface faces up-left
        const n = (top.geometry.getAttribute("normal") as THREE.BufferAttribute);
        if (n.count && n.getX(0) * -down[0].x + n.getY(0) * -down[0].y < 0) {
          for (const m of [top]) { const ix = m.geometry.getIndex()!; const arr = ix.array as Uint16Array | Uint32Array; for (let i = 0; i < arr.length; i += 3) { const t = arr[i + 1]; arr[i + 1] = arr[i + 2]; arr[i + 2] = t; } ix.needsUpdate = true; m.geometry.computeVertexNormals(); }
        }
        for (const z of [-half, half]) {
          if (ice) {
            // low white boards along both edges, like a rink's, with a blue cap
            const board = new THREE.Mesh(new THREE.TubeGeometry(new PolyCurve(pts.map((p, i) => at(i, z).addScaledVector(down[i], -it.width * 0.06))), pts.length * 2, it.width * 0.05, 6), this.boardMat());
            const cap = new THREE.Mesh(new THREE.TubeGeometry(new PolyCurve(pts.map((p, i) => at(i, z).addScaledVector(down[i], -it.width * 0.12))), pts.length * 2, it.width * 0.018, 6), this.boardMat(true));
            board.castShadow = true; cap.castShadow = true;
            g.add(board, cap);
            continue;
          }
          const rail = new THREE.Mesh(new THREE.TubeGeometry(new PolyCurve(pts.map((p) => new THREE.Vector3(p.x, p.y, z))), pts.length * 2, u * 0.3, 8), this.metal("chrome"));
          rail.castShadow = true;
          g.add(rail);
        }
        if (it.floorY !== undefined) {
          // posts every so often, only under the track (never inside the loop)
          let last = -Infinity;
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i], below = pts.some((q, j) => Math.abs(j - i) > 6 && Math.abs(q.x - p.x) < u * 1.2 && q.y < p.y - u);
            if (p.x - last < u * 12 || below || p.y - it.floorY < u * 2) continue;
            last = p.x;
            for (const z of [-half, half]) {
              const post = new THREE.Mesh(new THREE.CylinderGeometry(u * 0.28, u * 0.28, 1, 10).translate(0, 0.5, 0), this.metal("galv"));
              post.position.set(p.x, it.floorY, z); post.scale.y = p.y - it.floorY;
              post.castShadow = true;
              g.add(post);
            }
          }
        }
        return g;
      }
      case "tower": {
        // a steel lattice tower: four legs, horizontal rings and X braces on every face
        const g = new THREE.Group(), w = it.w / 2, H = it.top, bay = it.w * 1.1, n = Math.max(1, Math.round(H / bay)), m = this.metal("galv");
        const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
          const d = b.clone().sub(a), L = d.length();
          const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6).translate(0, 0.5, 0), m);
          o.position.copy(a); o.scale.y = L; o.quaternion.setFromUnitVectors(Y, d.normalize()); o.castShadow = true;
          g.add(o);
        };
        const c = [[-w, -w], [w, -w], [w, w], [-w, w]];
        for (const [x, z] of c) bar(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, H, z), it.w * 0.05);
        for (let i = 0; i <= n; i++) {
          const y0 = (H * i) / n, y1 = (H * (i + 1)) / n;
          for (let k = 0; k < 4; k++) {
            const [x0, z0] = c[k], [x1, z1] = c[(k + 1) % 4];
            bar(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y0, z1), it.w * 0.025);
            if (i < n) { bar(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1), it.w * 0.018); bar(new THREE.Vector3(x1, y0, z1), new THREE.Vector3(x0, y1, z0), it.w * 0.018); }
          }
        }
        return g;
      }
      case "planet": {
        const g = new THREE.Group();
        if (it.look === "moon" || it.look === "mars") {
          // the Moon: grey regolith with darker maria and craters, drawn once on a canvas (no files, no atmosphere);
          // Mars (2014 q5): the same, in rusty red with dark basalt patches and white polar caps
          const mars = it.look === "mars";
          const c = document.createElement("canvas"); c.width = 512; c.height = 256;
          const x = c.getContext("2d")!;
          x.fillStyle = mars ? "#b5633a" : "#a3a3a0"; x.fillRect(0, 0, 512, 256);
          let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
          if (mars) { x.fillStyle = "#f1ece4"; x.fillRect(0, 0, 512, 12); x.fillRect(0, 246, 512, 10); }
          for (let i = 0; i < 9; i++) { x.fillStyle = mars ? "rgba(92,44,28,0.45)" : "rgba(70,72,76,0.35)"; x.beginPath(); x.ellipse(rnd() * 512, 60 + rnd() * 140, 30 + rnd() * 50, 18 + rnd() * 30, rnd() * 3, 0, 7); x.fill(); }
          for (let i = 0; i < 160; i++) { const cx = rnd() * 512, cy = rnd() * 256, r = 1.5 + rnd() ** 3 * 14; x.strokeStyle = "rgba(230,230,226,0.45)"; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.fillStyle = "rgba(60,60,64,0.25)"; x.beginPath(); x.arc(cx + r * 0.2, cy + r * 0.2, r * 0.8, 0, 7); x.fill(); }
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
          const moon = new THREE.Mesh(new THREE.SphereGeometry(it.r, 96, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0 }));
          if (this.rm && !mars) this.rm.planet(moon.material);
          moon.receiveShadow = true;
          g.add(moon);
          return g;
        }
        if (it.look === "uranus") {
          // Uranus (2024 q6): a pale cyan ice giant with faint, soft bands, drawn once on a canvas
          const c = document.createElement("canvas"); c.width = 256; c.height = 128;
          const x = c.getContext("2d")!;
          const gr = x.createLinearGradient(0, 0, 0, 128);
          [[0, "#a9dbe0"], [0.25, "#bfe7ea"], [0.45, "#9fd4da"], [0.55, "#b5e2e6"], [0.75, "#a3d7dc"], [1, "#94cbd2"]].forEach(([o, col]) => gr.addColorStop(o as number, col as string));
          x.fillStyle = gr; x.fillRect(0, 0, 256, 128);
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
          g.add(new THREE.Mesh(new THREE.SphereGeometry(it.r, 64, 40), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0 })));
          return g;
        }
        if (it.look === "star" || it.look === "sun") {
          const sun = it.look === "sun";
          // a red dwarf star (2023 q6, Trappist-1): a glowing orange-red ball that lights itself, with a soft corona
          const c = document.createElement("canvas"); c.width = 256; c.height = 128;
          const x = c.getContext("2d")!;
          x.fillStyle = sun ? "#ffd34a" : "#ff7a2e"; x.fillRect(0, 0, 256, 128);
          let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
          for (let i = 0; i < 220; i++) { x.fillStyle = sun ? (rnd() < 0.5 ? "rgba(255,246,190,0.4)" : "rgba(245,160,30,0.25)") : rnd() < 0.5 ? "rgba(255,190,90,0.35)" : "rgba(190,50,20,0.3)"; x.beginPath(); x.arc(rnd() * 256, rnd() * 128, 1 + rnd() * 5, 0, 7); x.fill(); }
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
          g.add(new THREE.Mesh(new THREE.SphereGeometry(it.r, 64, 40), new THREE.MeshBasicMaterial({ map: t })));
          const glow = new THREE.Mesh(new THREE.SphereGeometry(it.r * 1.25, 48, 32), new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
            vertexShader: "#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p;\n#include <logdepthbuf_vertex>\n}",
            fragmentShader: "#include <logdepthbuf_pars_fragment>\nvarying vec3 vN; varying vec3 vV; void main(){\n#include <logdepthbuf_fragment>\nfloat f = pow(clamp(1.0 + dot(vN, vV), 0.0, 1.0), 2.0); gl_FragColor = vec4(1.0, 0.45, 0.15, 1.0) * f * 1.2; }".replace("0.45, 0.15", sun ? "0.78, 0.3" : "0.45, 0.15"),
          }));
          g.add(glow);
          return g;
        }
        // the real Earth (NASA Blue Marble, public domain) with a thin glow of atmosphere
        const earth = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
        new THREE.TextureLoader().load(asset("/textures/earth-blue-marble.jpg"), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; earth.map = t; earth.needsUpdate = true; this.rm?.ready(); });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(it.r, 96, 64), earth);
        sphere.receiveShadow = true;
        g.add(sphere);
        // the atmosphere: a thin blue rim that glows brighter toward the edge of the disk (a Fresnel glow)
        const air = new THREE.Mesh(new THREE.SphereGeometry(it.r * 1.035, 64, 48), new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
          vertexShader: "#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p;\n#include <logdepthbuf_vertex>\n}",
          fragmentShader: "#include <logdepthbuf_pars_fragment>\nvarying vec3 vN; varying vec3 vV; void main(){\n#include <logdepthbuf_fragment>\nfloat f = pow(clamp(1.0 + dot(vN, vV), 0.0, 1.0), 3.0); gl_FragColor = vec4(0.35, 0.62, 1.0, 1.0) * f * 1.4; }",
        }));
        g.add(air);
        return g;
      }
      case "ring": {
        const pts: number[] = [];
        for (let i = 0; i <= 160; i++) { const a = (2 * Math.PI * i) / 160; pts.push(Math.cos(a), Math.sin(a), 0); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        const l = new THREE.Line(geo, this.mat(it.tone, it.dashed ? "dash" : "line"));
        return l;
      }
      case "drum": {
        // a rotor of radius 1 and height 1 (scaled): a see-through wall, steel rims top and bottom, ribs that turn,
        // the axle under it and a floor disk that can be lowered
        const g = new THREE.Group(), turn = new THREE.Group();
        turn.name = "turn";
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0),
          new THREE.MeshStandardMaterial({ color: 0xbfd3e0, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
        turn.add(wall);
        for (const y of [0, 1]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 10, 96).rotateX(Math.PI / 2), this.metal("anodized")); rim.position.y = y; turn.add(rim); }
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6, rib = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1, 0.025).translate(0, 0.5, 0), this.metal(i % 3 === 0 ? "chrome" : "galv"));
          rib.position.set(Math.cos(a), 0, Math.sin(a)); turn.add(rib);
        }
        const floor = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.03, 64).translate(0, -0.015, 0), this.metal("galv"));
        if (this.rm) { const uv = floor.geometry.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 5); }
        floor.name = "floor"; floor.receiveShadow = true;
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 16).translate(0, 0.3, 0), this.metal("chrome"));
        axle.name = "axle";
        g.add(turn, floor, axle);
        return g;
      }
      case "disc": {
        // radius 1 and thickness 1 (scaled), its top face at y = 0
        const g = new THREE.Group(), side = (r: number, h: number, m: THREE.Material, y = 0) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 72).translate(0, y - h / 2, 0), m); c.castShadow = c.receiveShadow = true; g.add(c); return c; };
        if (it.look === "turntable") {
          side(1, 1, this.fixedMat("turntable", 0x39424c, 0.55, 0.1));
          for (const r of [0.35, 0.68, 0.97]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.006, r + 0.006, 96).rotateX(-Math.PI / 2), this.fixedMat("tableRing", 0x8b98a5, 0.6, 0)); ring.position.y = 0.12; g.add(ring); }
          for (let i = 0; i < 4; i++) { const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.03).rotateX(-Math.PI / 2).translate(0.83, 0, 0), this.fixedMat("tableMark", 0xf3f4f6, 0.6, 0)), arm = new THREE.Group(); bar.position.y = 0.16; arm.add(bar); arm.rotation.y = (i * Math.PI) / 2; g.add(arm); }
        } else if (it.look === "coin") {
          side(1, 1, this.fixedMat("coin", 0xe8c14a, 0.35, 0.35));
          const rim = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.88, 48).rotateX(-Math.PI / 2), this.fixedMat("coinRim", 0x9a7418, 0.5, 0.2)); rim.position.y = 0.06; g.add(rim);
        } else if (it.look === "puck") {
          side(1, 0.72, this.mat(it.tone ?? "paint", "glossy"), -0.14);
          side(0.9, 1, this.mat(it.tone ?? "paint", "glossy"));
          side(1.012, 0.2, this.fixedMat("puckRim", 0x23282e, 0.7, 0), -0.4);
        } else side(1, 1, this.metal("chrome"));
        return g;
      }
      case "cone": {
        // radius 1 and height 1 (scaled), its tip at the origin: clear glass with a steel rim, a few faint lines down its side
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.004, 1, 72, 1, true).translate(0, 0.5, 0),
          new THREE.MeshStandardMaterial({ color: 0x8fb8cf, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })));
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.022, 10, 96).rotateX(Math.PI / 2), this.metal("anodized")); rim.position.y = 1; g.add(rim);
        const pts: number[] = []; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; pts.push(0, 0, 0, Math.cos(a), 1, Math.sin(a)); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x3f6275, transparent: true, opacity: 0.4 })));
        return g;
      }
      case "fan": {
        // a floor fan of rotor radius 1 (scaled), blowing toward +x before the facing: a post, a motor, four blades, a guard ring
        const g = new THREE.Group(), head = new THREE.Group(), blades = new THREE.Group();
        head.name = "head"; blades.name = "blades";
        const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.55, 24).rotateZ(Math.PI / 2).translate(-0.4, 0, 0), this.metal("anodized"));
        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), this.metal("chrome"));
        for (let i = 0; i < 4; i++) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.86, 0.3).translate(0, 0.5, 0), this.fixedMat("fanBlade", 0xe9edf1, 0.4, 0.1));
          b.rotation.x = (i * Math.PI) / 2; b.castShadow = true; blades.add(b);
        }
        const guard = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.035, 10, 64).rotateY(Math.PI / 2), this.metal("chrome"));
        const guard2 = guard.clone(); guard2.position.x = -0.12;
        head.add(motor, hub, blades, guard, guard2);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 12).translate(0, -0.5, 0), this.metal("chrome"));
        post.name = "post";
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 32), this.metal("anodized"));
        foot.name = "foot";
        g.add(head, post, foot);
        return g;
      }
      case "dust": return new THREE.Group();
      case "impact": {
        this.burstMap ??= burstTexture();
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.burstMap, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
        s.renderOrder = 20;
        return s;
      }
      case "roundabout": {
        // flat layers, each lifted above the one under it by a share of the ring's width (as `road` does), so none flickers
        const g = new THREE.Group(), W = it.r1 - it.r0, lift = W * 0.004;
        const flat = (geo: THREE.BufferGeometry, y: number, m: THREE.Material) => { const f = new THREE.Mesh(geo.rotateX(-Math.PI / 2), m); f.position.y = y; f.receiveShadow = true; g.add(f); return f; };
        const paint = this.surface("marking"), tar = this.surface("asphalt"), kerb = this.surface("shoulder");
        // the four roads that lead to it, half a ring wide, under the ring
        for (let i = 0; i < 4; i++) {
          const L = W * 4, arm = new THREE.Group(), rd = new THREE.Mesh(new THREE.PlaneGeometry(L, W * 0.55).rotateX(-Math.PI / 2), tar), c = new THREE.Mesh(new THREE.PlaneGeometry(L, W * 0.012).rotateX(-Math.PI / 2), paint);
          rd.position.set(it.r1 + L / 2 - W * 0.2, lift, 0); c.position.set(it.r1 + L / 2, 2 * lift, 0); rd.receiveShadow = true;
          arm.add(rd, c); arm.rotation.y = Math.PI / 4 + (i * Math.PI) / 2; g.add(arm);
        }
        flat(new THREE.RingGeometry(it.r0, it.r1 + W * 0.05, 128), 3 * lift, kerb);
        // the asphalt's grain keeps its size (a ring's own texture is stretched over its whole width)
        const ring = new THREE.RingGeometry(it.r0, it.r1, 128, 1), uv = ring.getAttribute("uv");
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 9);
        flat(ring, 4 * lift, tar);
        // the dashes of one circle: one curved dash, repeated around it
        for (const r of it.marks) {
          const n = Math.round((2 * Math.PI * r) / (W * 0.2)), dash = new THREE.InstancedMesh(new THREE.RingGeometry(r - W * 0.008, r + W * 0.008, 6, 1, 0, Math.PI / n).rotateX(-Math.PI / 2), paint, n);
          for (let i = 0; i < n; i++) dash.setMatrixAt(i, new THREE.Matrix4().makeRotationY((i * 2 * Math.PI) / n));
          dash.position.y = 5 * lift; g.add(dash);
        }
        // the island: a pale kerb and grass a little above the road
        const kerbRing = new THREE.Mesh(new THREE.CylinderGeometry(it.r0, it.r0, W * 0.03, 96), kerb);
        const grass = new THREE.Mesh(new THREE.CylinderGeometry(it.r0 * 0.95, it.r0 * 0.95, W * 0.04, 96), this.fixedMat("island", 0x6d8259, 1, 0));
        kerbRing.position.y = W * 0.015; grass.position.y = W * 0.02; grass.receiveShadow = true;
        g.add(kerbRing, grass);
        return g;
      }
      case "vehicle": {
        if (it.look !== "cat") return this.vehicle(it.look, it.tone, it.opacity);
        const c = new SiameseCat(() => this.vehicle("cat", it.tone), () => this.rm?.ready());
        c.root.userData.cat = c;
        return c.root;
      }
      case "scenery": return scenery(it);
      case "net": return net(it);
      case "canopy": {
        // a dome of radius 1 with its rim 2.4 above the origin, and twelve cords from the rim to the origin (scaled by r and open)
        const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, 2 * Math.PI, 0, Math.PI / 2), this.fixedMat("canopy", 0xf2b705, 0.55, 0, { side: THREE.DoubleSide }));
        dome.position.y = 2.4; dome.scale.y = 0.55; dome.castShadow = true;
        const pts: number[] = [];
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; pts.push(Math.cos(a), 2.4, Math.sin(a), 0, 0, 0); }
        const cords = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: 0x3a3f46 }));
        g.add(dome, cords);
        return g;
      }
      case "actor": {
        const a = createActor(it.character, () => this.rm?.ready());
        a.root.userData.actor = a;
        return a.root;
      }
    }
  }

  private update(n: Node, it: Item) {
    const o = n.obj, u = this.unit;
    switch (it.kind) {
      case "sphere": {
        o.position.set(...it.at); o.scale.setScalar(it.r); o.userData.r = it.r;
        if ((it.look === "station" || it.look === "shuttle" || it.look === "apollo") && it.dir) {
          // modules along the velocity, the truss across it, "up" kept up
          const x = v3(it.dir).setY(0);
          if (x.lengthSq() > 1e-12) {
            x.normalize();
            const y = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3().crossVectors(x, y);
            o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
          }
        }
        break;
      }
      case "box": {
        o.position.set(...it.at); o.scale.set(...it.size); o.rotation.set(0, it.rotY ?? 0, it.rotZ ?? 0); o.userData.r = Math.max(it.size[0], it.size[1]) / 2;
        // its name painted in the middle of the front face (a square plate, whatever the box's proportions)
        const name = nameText(it.label), plate = this.plate(o, name);
        if (plate) {
          const aspect = plateAspect(name), side = 0.8 * Math.min(it.size[0] / aspect, it.size[1]);
          plate.scale.set((side * aspect) / it.size[0], side / it.size[1], 1);
          plate.position.set(0, 0, 0.5 + 0.004 / it.size[2]);
        }
        // a crate that this part is not about, or that is being exchanged: see-through, with its name
        if (it.look === "crate" && it.opacity !== undefined) {
          const box = o as THREE.Mesh, own = box.material as THREE.Material;
          own.opacity = it.opacity; own.depthWrite = it.opacity > 0.95; box.visible = it.opacity > 0.01; box.castShadow = it.opacity > 0.5;
          if (plate) { if (!plate.userData.own) { plate.material = faded(plate.material as THREE.Material); plate.userData.own = true; } (plate.material as THREE.Material).opacity = Math.min(1, it.opacity * 1.4); }
        }
        break;
      }
      case "spring": {
        const key = JSON.stringify([it.from, it.to, it.slack ?? 0, it.coils, it.radius, it.wire, it.side ?? 0]);
        if (n.key === key) break;
        n.key = key;
        const pts = helixPoints(it.from, it.to, { coils: it.coils, radius: it.radius, slack: it.slack, side: it.side }).map(v3);
        const mesh = o as THREE.Mesh;
        mesh.geometry.dispose();
        mesh.geometry = new THREE.TubeGeometry(new PolyCurve(pts), pts.length * 2, it.wire, 8);
        break;
      }
      case "line": {
        if (o instanceof THREE.Mesh) {
          const a = v3(it.pts[0]), b = v3(it.pts[1]), d = b.clone().sub(a);
          o.position.copy(a); o.scale.y = Math.max(d.length(), 1e-6);
          if (!this.pulsing.has(o)) { o.scale.x = 1; o.scale.z = 1; }
          o.quaternion.setFromUnitVectors(Y, d.normalize());
          break;
        }
        const key = JSON.stringify(it.pts);
        if (n.key === key) break;
        n.key = key;
        const l = o as THREE.Line;
        l.geometry.dispose();
        l.geometry = new THREE.BufferGeometry().setFromPoints(it.pts.map(v3));
        if (it.dashed || it.faint) l.computeLineDistances();
        break;
      }
      case "arrow": {
        const d = v3(it.vec), L = d.length();
        o.visible = L > 1e-9;
        if (!o.visible) break;
        o.position.set(...it.from);
        o.quaternion.setFromUnitVectors(Y, d.clone().normalize());
        const headH = Math.min(u * 2.6, L * 0.45), w = headH / (u * 2.6);
        const shaft = o.getObjectByName("shaft")!, head = o.getObjectByName("head")!;
        shaft.scale.set(Math.max(0.6, w), Math.max(L - headH, 1e-6), Math.max(0.6, w));
        head.scale.set(Math.max(0.5, w), headH, Math.max(0.5, w));
        head.position.y = L;
        break;
      }
      case "impact": {
        // it opens at once at the hit, grows a little and fades: a flash, not a body that moves
        o.position.set(...it.at); o.scale.setScalar(2 * it.r * (0.8 + 0.5 * it.s));
        const sm = (o as THREE.Sprite).material; sm.opacity = 1 - it.s ** 2; sm.rotation = 0.25 * it.s;
        break;
      }
      case "dust": {
        this.dustMap ??= dustTexture();
        while (o.children.length < it.puffs.length) { const s = dustSprite(this.dustMap); s.layers.set(NO_MIRROR); o.add(s); }
        o.children.forEach((c, i) => {
          const p = it.puffs[i], s = c as THREE.Sprite;
          s.visible = !!p && p.a > 0.01;
          if (s.visible) { s.position.set(...p.at); s.scale.setScalar(2 * p.r); s.material.opacity = p.a; }
        });
        break;
      }
      case "label": o.position.set(...it.at); break;
      case "pin": o.position.set(...it.at); o.scale.setScalar(it.h); break;
      case "dim": {
        const a = v3(it.from), b = v3(it.to), dir = b.clone().sub(a).normalize();
        let perp = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
        if (perp.lengthSq() < 1e-9) perp = new THREE.Vector3(1, 0, 0);
        perp.normalize().multiplyScalar(u * 1.2);
        const pts = [a, b, a.clone().add(perp), a.clone().sub(perp), b.clone().add(perp), b.clone().sub(perp)];
        const seg = o.children[0] as THREE.LineSegments;
        seg.geometry.dispose();
        seg.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        break;
      }
      case "ground": o.position.set(it.center[0], it.y, it.center[1]); break;
      case "pulley": o.position.set(...it.at); o.scale.setScalar(it.r); o.getObjectByName("wheel")!.rotation.z = it.angle; break;
      case "tower": o.position.set(...it.at); break;
      case "track": case "roundabout": break;
      case "drum": {
        o.position.set(...it.at); o.scale.set(it.r, it.h, it.r);
        // the wall and the floor turn together, like the person: counterclockwise from above
        for (const part of ["turn", "floor"]) o.getObjectByName(part)!.rotation.y = it.angle;
        o.getObjectByName("floor")!.position.y = -(it.floorDrop ?? 0) / it.h;
        break;
      }
      case "disc": o.position.set(...it.at); o.scale.set(it.r, it.h, it.r); o.rotation.y = it.angle ?? 0; break;
      case "cone": o.position.set(...it.at); o.scale.set(it.r, it.h, it.r); break;
      case "fan": {
        o.position.set(...it.at); o.scale.setScalar(it.r);
        o.getObjectByName("head")!.rotation.y = it.facing === -1 ? Math.PI : 0;
        o.getObjectByName("blades")!.rotation.x = it.spin;
        const H = (it.at[1] - it.standY) / it.r, post = o.getObjectByName("post")!, foot = o.getObjectByName("foot")!;
        post.scale.y = Math.max(H - 0.04, 1e-3); foot.position.y = -H + 0.04;
        break;
      }
      case "planet": o.rotation.y = it.spin; if (it.at) o.position.set(...it.at); break;
      case "ring": {
        o.position.set(...it.center); o.scale.setScalar(it.r);
        o.rotation.set(it.normal === "y" ? -Math.PI / 2 : 0, it.normal === "x" ? Math.PI / 2 : 0, 0);
        if ((o as THREE.Line).material instanceof THREE.LineDashedMaterial && !n.key) {
          // dashes in world units: the ring is scaled, so its line distances are too
          n.key = "dashed";
          const l = o as THREE.Line, pos = l.geometry.getAttribute("position"), dist: number[] = [0];
          for (let i = 1; i < pos.count; i++) dist.push(dist[i - 1] + it.r * Math.hypot(pos.getX(i) - pos.getX(i - 1), pos.getY(i) - pos.getY(i - 1)));
          l.geometry.setAttribute("lineDistance", new THREE.Float32BufferAttribute(dist, 1));
        }
        break;
      }
      case "actor": (o.userData.actor as CharacterActor).update(it); break;
      case "canopy": { const w = it.r * Math.max(0.12, it.open); o.position.set(...it.at); o.scale.set(w, it.r, w); break; }
      case "vehicle": {
        const f = it.facing ?? 1, H = vehicleBox(it.look, it.len)[1];
        o.position.set(...it.at); o.scale.set(it.len * f, it.len, it.len); o.rotation.z = it.tilt ?? 0; o.rotation.y = it.yaw ?? 0; o.userData.r = H / 2;
        // the wheels roll with the distance driven (no slipping), the flame shows only while the engines work
        o.traverse((c) => { if (c.name === "wheel") c.rotation.z = -((it.travel ?? it.at[0]) / it.len) / (c.userData.r as number) * f; });
        o.traverse((c) => { if (c.name === "rotor") c.rotation.y = it.at[0] * 60 / it.len; });
        // the cat walks by the distance covered, and stands when it is at rest
        (o.userData.cat as SiameseCat | undefined)?.pose(it.stride ? it.at[0] / it.stride : 0, it.gait ?? 0);
        // an animal's legs step with the distance run: diagonal pairs together, a full cycle every `stride`
        if (it.stride) { const a = 0.42 * Math.sin((2 * Math.PI * it.at[0]) / it.stride); for (const c of o.children) if (c.name === "leg") c.rotation.z = a * c.userData.swing; }
        const flame = o.getObjectByName("flame");
        if (flame) flame.visible = !!it.flame;
        // the name on the side that faces the viewer; mirrored back when the vehicle faces left, so it always reads right
        const spot = VEHICLE_PLATE[it.look], name = spot ? nameText(it.label) : "", plate = this.plate(o, name);
        if (plate && spot) { plate.position.set(spot.x, spot.y, spot.z); plate.scale.set(spot.h * plateAspect(name) * f, spot.h, 1); }
        break;
      }
    }
  }

  /**
   * A vehicle of length 1 (scaled by its `len`), facing +x, standing on y = 0, centered in x and z (see `vehicleBox`):
   * a car, a police motorcycle with its rider, a truck, a lab cart, a rocket (height 1) or a cat. The paint is the
   * item's tone (recolored with the theme); tyres, glass, chrome and the rider are fixed realistic materials.
   */
  private vehicle(look: VehicleLook, tone: Tone3, opacity?: number): THREE.Object3D {
    const g = new THREE.Group();
    const paint = opacity ? this.ghost(opacity) : this.mat(tone, "glossy");
    const fixed = (key: string, color: number, rough: number, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      opacity ? this.ghost(opacity) : this.fixedMat(key, color, rough, metal, extra);
    const tyre = fixed("tyre", 0x1c1d20, 0.9), rim = fixed("rim", 0xc9ced4, 0.25, 0.9), glass = fixed("glass", 0x1f2d3a, 0.1, 0.6);
    const dark = fixed("dark", 0x2b2f35, 0.7), white = fixed("white", 0xf3f4f6, 0.45), light = fixed("light", 0xfff6d6, 0.3, 0, { emissive: 0xfff2c0, emissiveIntensity: 0.4 });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], parent: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.castShadow = true; parent.add(o); return o; };
    const wheel = (x: number, z: number, r: number, w: number) => {
      const wh = new THREE.Group(); wh.name = "wheel"; wh.userData.r = r; wh.position.set(x, r, z);
      add(new THREE.CylinderGeometry(r, r, w, 28).rotateX(Math.PI / 2), tyre, [0, 0, 0], wh);
      add(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.04, 20).rotateX(Math.PI / 2), rim, [0, 0, 0], wh);
      // a spoke mark, so the turning shows
      add(new THREE.BoxGeometry(r * 0.16, r * 1.0, w * 1.08), dark, [0, 0, 0], wh);
      g.add(wh);
    };
    // a tube between two points (frame, fork, limbs), in the vehicle's own units
    const bar = (a: V3, b: V3, r: number, m: THREE.Material, r2 = r) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
      const o = add(new THREE.CylinderGeometry(r2, r, d.length(), 10), m, [0, 0, 0]);
      o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      return o;
    };
    // a flat side shape (x, y) pulled out in z, its edges softly rounded
    const slab = (pts: [number, number][], depth: number, bevel: number, m: THREE.Material, z = 0) => {
      const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
      geo.translate(0, 0, z - depth / 2);
      return add(geo, m, [0, 0, 0]);
    };
    // a wheel with a low tyre and a five-spoke rim (the spokes show the turning)
    const sportWheel = (x: number, z: number, r: number, w: number, rimMat: THREE.Material) => {
      const wh = new THREE.Group(); wh.name = "wheel"; wh.userData.r = r; wh.position.set(x, r, z);
      add(new THREE.TorusGeometry(r * 0.8, r * 0.2, 10, 28), tyre, [0, 0, 0], wh).scale.set(1, 1, w / (r * 0.4));
      add(new THREE.CylinderGeometry(r * 0.6, r * 0.6, w * 0.6, 24).rotateX(Math.PI / 2), dark, [0, 0, 0], wh);
      for (let i = 0; i < 5; i++) { const sp = add(new THREE.BoxGeometry(r * 0.13, r * 0.62, w * 0.2), rimMat, [0, 0, 0], wh); sp.rotation.z = (i * 2 * Math.PI) / 5; sp.position.set(Math.sin(-sp.rotation.z) * r * 0.3, Math.cos(sp.rotation.z) * r * 0.3, w * 0.32); }
      add(new THREE.CylinderGeometry(r * 0.12, r * 0.12, w * 0.75, 12).rotateX(Math.PI / 2), rimMat, [0, 0, 0], wh);
      g.add(wh);
    };
    if (look === "sportscar") {
      // a low, wide, wedge-shaped sports car (owner's inspiration, 2026-12-17; no real model copied): a sharp nose, a
      // sloping glass canopy, a fastback and a rear wing, black sills and diffuser, big five-spoke wheels in the arches.
      // The body is one strong color (the item's tone); everything else is fixed black, glass, lights and metal.
      const R = 0.1, xs = 0.32, arch = (cx: number) => {
        const out: [number, number][] = [], ra = R * 1.22, d = Math.asin((R - 0.06) / ra);
        for (let i = 0; i <= 12; i++) { const a = Math.PI + d - (i / 12) * (Math.PI + 2 * d); out.push([cx + ra * Math.cos(a), R + ra * Math.sin(a)]); }
        return out;
      };
      const side: [number, number][] = [
        [-0.5, 0.075], ...arch(-xs), ...arch(xs), [0.47, 0.06], [0.505, 0.085], [0.495, 0.115], [0.36, 0.158], [0.16, 0.19],
        [-0.12, 0.205], [-0.36, 0.2], [-0.49, 0.19], [-0.505, 0.14],
      ];
      slab(side, 0.4, 0.022, paint);
      // the glass canopy and a black roof over it
      slab([[0.17, 0.185], [0.0, 0.272], [-0.16, 0.278], [-0.37, 0.205], [-0.1, 0.2]], 0.3, 0.014, glass);
      slab([[0.02, 0.268], [-0.15, 0.276], [-0.25, 0.25], [-0.04, 0.262]], 0.22, 0.012, fixed("carbon", 0x15171a, 0.5, 0.2));
      // black sills, the front splitter, the rear diffuser
      const carbon = fixed("carbon", 0x15171a, 0.5, 0.2);
      for (const z of [-0.226, 0.226]) add(new THREE.BoxGeometry(0.36, 0.03, 0.02), carbon, [0, 0.076, z]);
      add(new THREE.BoxGeometry(0.06, 0.015, 0.42), carbon, [0.48, 0.055, 0]);
      add(new THREE.BoxGeometry(0.05, 0.05, 0.4), carbon, [-0.49, 0.09, 0]);
      // the rear wing on two struts
      for (const z of [-0.12, 0.12]) add(new THREE.BoxGeometry(0.03, 0.06, 0.015), carbon, [-0.43, 0.225, z]);
      add(new THREE.BoxGeometry(0.11, 0.012, 0.44), carbon, [-0.44, 0.258, 0]);
      // a side air intake behind the doors
      for (const z of [-0.231, 0.231]) add(new THREE.BoxGeometry(0.09, 0.035, 0.01), carbon, [-0.15, 0.165, z]);
      // thin headlights at the nose, a red light bar across the tail
      for (const z of [-0.15, 0.15]) add(new THREE.BoxGeometry(0.05, 0.012, 0.09), light, [0.43, 0.14, z]).rotation.z = -0.3;
      add(new THREE.BoxGeometry(0.012, 0.014, 0.38), fixed("tail", 0xb3121b, 0.4, 0, { emissive: 0xd0161f, emissiveIntensity: 0.5 }), [-0.506, 0.17, 0]);
      const rimMat = fixed("alloy", 0xc3c8cf, 0.3, 0.85);
      for (const x of [-xs, xs]) for (const z of [-0.19, 0.19]) sportWheel(x, z, R, 0.075, rimMat);
    } else if (look === "policebike") {
      // a naked police motorcycle (owner's inspiration, 2026-12-17; no real model copied): exposed engine and frame, a
      // round lamp, a short seat and tail, a white tank and tail with police checks, a red and blue light on the tail;
      // its rider in a dark uniform with a high-visibility vest and a white helmet, hands on the bars, feet on the pegs
      const R = 0.165, frame = fixed("frame", 0x23262b, 0.45, 0.5), chrome = this.metal("chrome");
      const rimMat = fixed("alloy", 0xc3c8cf, 0.3, 0.85);
      for (const x of [-0.34, 0.34]) sportWheel(x, 0, R, 0.065, rimMat);
      // the fork and the swingarm, the frame from the steering head to the swingarm's pivot
      for (const z of [-0.04, 0.04]) bar([0.235, 0.55, z], [0.34, R, z], 0.014, chrome);
      for (const z of [-0.045, 0.045]) bar([-0.06, 0.3, z], [-0.34, R, z], 0.016, frame);
      bar([0.22, 0.52, 0], [-0.07, 0.34, 0], 0.02, frame);
      bar([0.2, 0.46, 0], [0.02, 0.24, 0], 0.016, frame);
      // the engine block with cooling fins, its exhaust down under it
      add(new THREE.BoxGeometry(0.2, 0.15, 0.13), fixed("engine", 0x4a4f57, 0.4, 0.7), [0.03, 0.27, 0]);
      for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.15, 0.008, 0.14), chrome, [0.04, 0.32 + i * 0.018, 0]);
      bar([0.1, 0.24, 0.05], [-0.06, 0.15, 0.06], 0.018, chrome);
      add(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 14).rotateZ(Math.PI / 2), chrome, [-0.12, 0.15, 0.06]);
      // the tank, the seat, the short tail (the tank and the tail carry the paint: police white)
      const police = fixed("police", 0xf4f6f8, 0.3, 0.1);
      add(new THREE.SphereGeometry(1, 20, 14), police, [0.09, 0.48, 0]).scale.set(0.15, 0.065, 0.085);
      add(new THREE.BoxGeometry(0.22, 0.035, 0.11), fixed("seat", 0x1b1d21, 0.8), [-0.12, 0.47, 0]);
      add(new THREE.BoxGeometry(0.16, 0.05, 0.1), police, [-0.29, 0.5, 0]).rotation.z = 0.18;
      add(new THREE.BoxGeometry(0.2, 0.09, 0.15), police, [-0.15, 0.4, 0]);
      // police checks (blue and high-visibility yellow) along the tank's side
      const checks = this.checksMat();
      for (const z of [-1, 1]) { const c = add(new THREE.PlaneGeometry(0.2, 0.05), checks, [0.09, 0.47, z * 0.087]); if (z < 0) c.rotation.y = Math.PI; }
      // the round lamp, the bars, the mirrors, the police lights on the tail
      add(new THREE.SphereGeometry(0.045, 16, 12), light, [0.29, 0.57, 0]).scale.set(0.6, 1, 1);
      add(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 16).rotateZ(Math.PI / 2), frame, [0.27, 0.57, 0]);
      bar([0.2, 0.63, -0.15], [0.2, 0.63, 0.15], 0.011, frame);
      for (const z of [-0.13, 0.13]) { bar([0.19, 0.63, z], [0.17, 0.72, z * 1.1], 0.006, frame); add(new THREE.BoxGeometry(0.02, 0.03, 0.05), frame, [0.17, 0.73, z * 1.1]); }
      add(new THREE.BoxGeometry(0.03, 0.03, 0.035), fixed("lampRed", 0xd51d24, 0.4, 0, { emissive: 0xe0242b, emissiveIntensity: 0.8 }), [-0.36, 0.56, -0.02]);
      add(new THREE.BoxGeometry(0.03, 0.03, 0.035), fixed("lampBlue", 0x2463eb, 0.4, 0, { emissive: 0x2d6cf0, emissiveIntensity: 0.8 }), [-0.36, 0.56, 0.02]);
      // the rider
      const uniform = fixed("uniform", 0x26324a, 0.8), vest = fixed("vest", 0xd8f23a, 0.7), boot = fixed("boot", 0x16181c, 0.7);
      for (const z of [-0.06, 0.06]) {
        bar([-0.1, 0.52, z], [0.07, 0.44, z * 1.3], 0.032, uniform, 0.028);
        bar([0.07, 0.44, z * 1.3], [-0.02, 0.27, z * 1.4], 0.026, uniform, 0.022);
        add(new THREE.BoxGeometry(0.07, 0.035, 0.04), boot, [0.0, 0.255, z * 1.4]);
        bar([-0.03, 0.74, z * 1.6], [0.09, 0.66, z * 2], 0.022, uniform);
        bar([0.09, 0.66, z * 2], [0.19, 0.63, z * 2.2], 0.02, uniform);
      }
      bar([-0.1, 0.5, 0], [-0.03, 0.75, 0], 0.075, vest, 0.068);
      add(new THREE.SphereGeometry(0.068, 20, 14), white, [0.0, 0.81, 0]);
      add(new THREE.BoxGeometry(0.06, 0.03, 0.11), glass, [0.05, 0.8, 0]);
    } else if (look === "car") {
      for (const x of [-0.31, 0.31]) for (const z of [-0.18, 0.18]) wheel(x, z, 0.085, 0.07);
      add(new THREE.BoxGeometry(1, 0.15, 0.42), paint, [0, 0.135, 0]);
      add(new THREE.BoxGeometry(0.5, 0.13, 0.38), glass, [-0.04, 0.27, 0]);
      add(new THREE.BoxGeometry(0.46, 0.025, 0.39), paint, [-0.05, 0.345, 0]);
      for (const x of [-0.27, 0.19]) add(new THREE.BoxGeometry(0.035, 0.13, 0.385), paint, [x, 0.27, 0]);
      for (const z of [-0.14, 0.14]) add(new THREE.BoxGeometry(0.02, 0.04, 0.08), light, [0.5, 0.15, z]);
      add(new THREE.BoxGeometry(1.02, 0.03, 0.43), dark, [0, 0.07, 0]);
    } else if (look === "truck") {
      // a modern truck in the spirit of the owner's photos (2026-12-17; no real model copied): a cab with a sloping
      // windshield, a chrome grille and an exhaust stack, a box trailer with a dark stripe and silver side skirts, and
      // five-spoke silver wheels. The cab and the trailer carry the strong paint (the item's tone)
      const alloy = fixed("alloy", 0xc3c8cf, 0.3, 0.85), chrome = fixed("chrome", 0xdfe3e8, 0.15, 1);
      for (const x of [-0.42, -0.3, 0.1, 0.4]) for (const z of [-0.1, 0.1]) sportWheel(x, z, 0.05, 0.05, alloy);
      add(new THREE.BoxGeometry(1, 0.03, 0.22), dark, [0, 0.075, 0]);
      add(new THREE.BoxGeometry(0.7, 0.23, 0.24), paint, [-0.15, 0.215, 0]);
      add(new THREE.BoxGeometry(0.705, 0.014, 0.245), dark, [-0.15, 0.118, 0]);
      add(new THREE.BoxGeometry(0.28, 0.035, 0.235), chrome, [-0.12, 0.085, 0]);
      slab([[0.23, 0.09], [0.495, 0.09], [0.505, 0.2], [0.455, 0.305], [0.23, 0.305]], 0.22, 0.008, paint);
      const ws = add(new THREE.BoxGeometry(0.004, 0.105, 0.2), glass, [0.485, 0.255, 0]); ws.rotation.z = Math.atan2(0.05, 0.105);
      for (const z of [-0.119, 0.119]) add(new THREE.BoxGeometry(0.1, 0.06, 0.004), glass, [0.4, 0.25, z]);
      add(new THREE.BoxGeometry(0.012, 0.075, 0.16), chrome, [0.51, 0.14, 0]);
      add(new THREE.BoxGeometry(0.02, 0.03, 0.235), dark, [0.505, 0.095, 0]);
      for (const z of [-0.085, 0.085]) add(new THREE.BoxGeometry(0.012, 0.025, 0.04), light, [0.512, 0.125, z]);
      bar([0.245, 0.2, 0.09], [0.245, 0.34, 0.09], 0.01, chrome);
    } else if (look === "motorcycle") {
      // a police motorcycle and its rider (dark uniform, white helmet)
      for (const x of [-0.33, 0.33]) wheel(x, 0, 0.16, 0.07);
      add(new THREE.BoxGeometry(0.56, 0.12, 0.14), paint, [0, 0.3, 0]);
      add(new THREE.BoxGeometry(0.2, 0.1, 0.16), paint, [0.12, 0.38, 0]);
      add(new THREE.BoxGeometry(0.22, 0.05, 0.16), dark, [-0.12, 0.38, 0]);
      add(new THREE.BoxGeometry(0.06, 0.14, 0.2), white, [0.34, 0.47, 0]);
      add(new THREE.BoxGeometry(0.02, 0.02, 0.3), rim, [0.27, 0.5, 0]);
      add(new THREE.BoxGeometry(0.04, 0.04, 0.05), light, [0.38, 0.37, 0]);
      const uniform = fixed("uniform", 0x26324a, 0.8);
      const torso = add(new THREE.CylinderGeometry(0.075, 0.09, 0.3, 14), uniform, [-0.06, 0.55, 0]); torso.rotation.z = -0.35;
      add(new THREE.SphereGeometry(0.075, 20, 14), white, [0.0, 0.74, 0]);
      add(new THREE.BoxGeometry(0.07, 0.03, 0.12), glass, [0.06, 0.73, 0]);
      for (const z of [-0.06, 0.06]) {
        const arm = add(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), uniform, [0.12, 0.56, z]); arm.rotation.z = -1.05;
        const leg = add(new THREE.CylinderGeometry(0.035, 0.03, 0.3, 8), uniform, [0.0, 0.33, z * 1.5]); leg.rotation.z = 0.6;
      }
    } else if (look === "cart") {
      for (const x of [-0.33, 0.33]) for (const z of [-0.2, 0.2]) wheel(x, z, 0.08, 0.05);
      add(new THREE.BoxGeometry(1, 0.2, 0.46), paint, [0, 0.2, 0]);
      add(new THREE.BoxGeometry(0.96, 0.02, 0.42), dark, [0, 0.31, 0]);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 10).rotateZ(Math.PI / 2), rim, [-0.54, 0.22, 0]);
    } else if (look === "boat") {
      // a small motorboat (2013 q1): a painted hull with a pointed bow, a white deck, a cabin with a windshield and an
      // outboard motor at the stern; the waterline is at y = 0 (the model's point is the middle of the hull there)
      const hull = slab([[-0.5, -0.04], [0.28, -0.04], [0.5, 0.16], [-0.5, 0.16]], 0.3, 0.02, paint);
      hull.castShadow = true;
      add(new THREE.BoxGeometry(0.8, 0.02, 0.3), white, [-0.08, 0.17, 0]);
      add(new THREE.BoxGeometry(0.26, 0.1, 0.22), white, [-0.12, 0.23, 0]);
      const shield = add(new THREE.BoxGeometry(0.02, 0.09, 0.24), glass, [0.03, 0.24, 0]); shield.rotation.z = -0.5;
      add(new THREE.BoxGeometry(0.06, 0.12, 0.07), dark, [-0.53, 0.12, 0]);
      add(new THREE.BoxGeometry(0.03, 0.12, 0.03), dark, [-0.53, 0.01, 0]);
    } else if (look === "drone") {
      // a toy quadcopter (2023 q3): a painted body with a dark camera pod and a ball hatch under it, four arms in an X,
      // four rotors (they turn with the distance flown) and two landing skids; it stands on y = 0, centered in x and z
      add(new THREE.BoxGeometry(0.34, 0.1, 0.26), paint, [0, 0.14, 0]);
      add(new THREE.BoxGeometry(0.2, 0.04, 0.16), dark, [0, 0.21, 0]);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 18), dark, [0, 0.075, 0]);
      for (const z of [-0.1, 0.1]) { add(new THREE.BoxGeometry(0.42, 0.015, 0.02), dark, [0, 0.008, z]); for (const x of [-0.12, 0.12]) add(new THREE.BoxGeometry(0.015, 0.08, 0.015), dark, [x, 0.05, z]); }
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const arm = add(new THREE.BoxGeometry(0.5, 0.025, 0.035), dark, [x * 0.17, 0.17, z * 0.17]); arm.rotation.y = -Math.atan2(z, x);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 14), dark, [x * 0.34, 0.19, z * 0.34]);
        const rotor = new THREE.Group(); rotor.name = "rotor"; rotor.position.set(x * 0.34, 0.225, z * 0.34);
        for (const a of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.006, 0.035), white); b.rotation.y = a; rotor.add(b); }
        rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.003, 32), fixed("disc", 0xdfe6ea, 0.4, 0, { transparent: true, opacity: 0.25, depthWrite: false })));
        g.add(rotor);
      }
    } else if (look === "rocket") {
      add(new THREE.CylinderGeometry(0.065, 0.07, 0.68, 28), white, [0, 0.43, 0]);
      add(new THREE.ConeGeometry(0.065, 0.22, 28), paint, [0, 0.88, 0]);
      add(new THREE.CylinderGeometry(0.066, 0.066, 0.04, 28), paint, [0, 0.62, 0]);
      add(new THREE.CylinderGeometry(0.045, 0.06, 0.09, 20), dark, [0, 0.045, 0]);
      for (let i = 0; i < 4; i++) {
        const fin = add(new THREE.BoxGeometry(0.1, 0.16, 0.012).translate(0.09, 0, 0), paint, [0, 0.17, 0]);
        fin.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
      }
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 16).rotateX(Math.PI / 2), glass, [0, 0.55, 0.068]);
      // the engines' flame: bright yellow-white (never the orange of what is asked), shown only while they work
      const flame = new THREE.Group(); flame.name = "flame";
      const hot = opacity ? this.ghost(opacity) : fixed("flame", 0xffe9a8, 0.5, 0, { emissive: 0xffd36b, emissiveIntensity: 1.2 });
      const core = opacity ? this.ghost(opacity) : fixed("flameCore", 0xffffff, 0.5, 0, { emissive: 0xfff6dd, emissiveIntensity: 1.5 });
      add(new THREE.ConeGeometry(0.05, 0.34, 20).rotateX(Math.PI), hot, [0, -0.17, 0], flame);
      add(new THREE.ConeGeometry(0.028, 0.18, 16).rotateX(Math.PI), core, [0, -0.09, 0], flame);
      g.add(flame);
    } else {
      // a cat: dark grey fur, a white chest, legs, ears and a raised tail
      const fur = fixed("fur", 0x4d4a47, 0.95), chest = fixed("chest", 0xece8e2, 0.95);
      const body = add(new THREE.SphereGeometry(1, 24, 16), fur, [-0.02, 0.33, 0]); body.scale.set(0.34, 0.14, 0.12);
      add(new THREE.SphereGeometry(0.11, 22, 16), fur, [0.36, 0.47, 0]);
      add(new THREE.SphereGeometry(0.07, 16, 12), chest, [0.27, 0.34, 0]);
      for (const z of [-0.055, 0.055]) {
        add(new THREE.ConeGeometry(0.035, 0.08, 10), fur, [0.36, 0.59, z]);
        add(new THREE.SphereGeometry(0.016, 10, 8), glass, [0.455, 0.49, z * 0.8]);
      }
      for (const x of [-0.24, 0.2]) for (const z of [-0.06, 0.06]) add(new THREE.CylinderGeometry(0.032, 0.028, 0.26, 10), fur, [x, 0.13, z]);
      const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.32, 0.36, 0), new THREE.Vector3(-0.46, 0.44, 0), new THREE.Vector3(-0.5, 0.58, 0), new THREE.Vector3(-0.45, 0.62, 0)]);
      add(new THREE.TubeGeometry(tail, 20, 0.025, 8), fur, [0, 0, 0]);
    }
    return g;
  }

  /**
   * Metals (not recolored by the theme, and never the floor's tone): polished chrome (springs, rails, axles), brushed
   * galvanized steel (platforms, towers, brackets), dark anodized aluminium (the pulley wheel), graphite (a track's surface).
   */
  private metal(kind: "chrome" | "galv" | "anodized" | "graphite") {
    const key = `metal:${kind}`;
    let m = this.extra.get(key);
    if (!m) {
      const p = { chrome: [0xe3e7ec, 0.16, 1], galv: [0xaab2bb, 0.42, 0.75], anodized: [0x2a3442, 0.32, 0.8], graphite: [0x2f3640, 0.55, 0.35] }[kind];
      m = metallic(p[0], p[1], p[2], { side: THREE.FrontSide });
      this.rm?.dress(kind, m as THREE.MeshStandardMaterial);
      this.extra.set(key, m);
    }
    return m;
  }

  /** A rough stretch of track that looks rough (a coarse, matte surface), in the realistic look. */
  private roughTrack() {
    let m = this.extra.get("track:rough");
    if (!m) { m = this.rm!.dress("rough", new THREE.MeshStandardMaterial()); this.extra.set("track:rough", m); }
    return m;
  }

  /** Police checks: two rows of blue and high-visibility yellow squares, drawn once on a canvas. */
  private checksMat() {
    let m = this.extra.get("fixed:checks");
    if (!m) {
      const c = document.createElement("canvas"); c.width = 128; c.height = 32;
      const g = c.getContext("2d")!;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? "#1f4fbf" : "#d8f23a"; g.fillRect(i * 16, j * 16, 16, 16); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0 });
      this.extra.set("fixed:checks", m);
    }
    return m;
  }

  /** A fixed material that does not follow the theme (a vehicle's tyres and glass, a pin's stem and rim), made once per key. */
  private fixedMat(key: string, color: number, rough: number, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
    let m = this.extra.get(`fixed:${key}`);
    if (!m) {
      m = metallic(color, rough, metal, extra); this.extra.set(`fixed:${key}`, m);
      const kind = ({ glass: "glass", rim: "steel", tyre: "rubber" } as const)[key];
      if (this.rm && kind) this.rm.dress(kind, m as THREE.MeshStandardMaterial);
    }
    return m;
  }

  /**
   * Fixed surfaces that are not bodies (the same in both themes): dark or medium grey asphalt, bright road paint, a pale gravel
   * shoulder, a paper tape. They never flicker because each layer lies a real gap above the one under it (`road()`'s
   * `ROAD_LIFT`) and the renderer has a logarithmic depth buffer (no polygon offset: it does not act on that buffer).
   */
  private surface(kind: "road" | "asphalt" | "marking" | "shoulder" | "paper") {
    const key = `surface:${kind}`;
    let m = this.extra.get(key);
    if (!m) {
      // asphalt: a lighter, medium grey country road (owner, 2026-12-17), so a strong body color and the white paint read on it
      const p = { road: [0x2c2f34, 0.92], asphalt: [0x64676c, 0.95], marking: [0xf7f6f0, 0.55], shoulder: [0x9d978a, 1], paper: [0xfbf8ef, 0.85] }[kind];
      m = new THREE.MeshStandardMaterial({ color: p[0], roughness: p[1], metalness: 0 });
      if (kind === "road" || kind === "asphalt") this.rm?.dress(this.rm.world === "lab" ? "rough" : "road", m as THREE.MeshStandardMaterial);
      this.extra.set(key, m);
    }
    return m;
  }

  /** Skating ice: bright blue-white, glassy, with faint skate scratches (never a body's or a floor's color). */
  private ice() {
    let m = this.extra.get("fixed:ice");
    if (!m) {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const g = c.getContext("2d")!;
      const grad = g.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#d4eefd"); grad.addColorStop(1, "#a8d8f6");
      g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
      let s = 13;
      const rnd = () => ((s = (s * 16807) % 2147483647) % 1000) / 1000;
      for (let i = 0; i < 60; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.35 + rnd() * 0.4})`; g.lineWidth = 0.5 + rnd();
        const x = rnd() * 256, y = rnd() * 256, a = rnd() * 0.6 - 0.3, l = 30 + rnd() * 90;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + Math.sin(a) * 20, x + l, y + Math.sin(a) * l * 0.2); g.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.08, metalness: 0.05, color: 0xffffff });
      this.rm?.dress("ice", m as THREE.MeshStandardMaterial);
      this.extra.set("fixed:ice", m);
    }
    return m;
  }

  /** A lab bench of warm, light oiled wood (never a crate's darker planks or a floor's tone). */
  private wood() {
    let m = this.extra.get("fixed:wood");
    if (!m) {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const g = c.getContext("2d")!;
      g.fillStyle = "#d9b27c"; g.fillRect(0, 0, 256, 256);
      let s = 19;
      const rnd = () => ((s = (s * 16807) % 2147483647) % 1000) / 1000;
      for (let j = 0; j < 70; j++) {
        g.strokeStyle = `rgba(150,100,50,${0.08 + rnd() * 0.16})`; g.lineWidth = 0.6 + rnd() * 1.4;
        const y0 = rnd() * 256, a = 1 + rnd() * 4, f = 0.01 + rnd() * 0.02;
        g.beginPath();
        for (let x = 0; x <= 256; x += 8) { const y = y0 + a * Math.sin(x * f + j); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 });
      this.rm?.dress("wood", m as THREE.MeshStandardMaterial);
      this.extra.set("fixed:wood", m);
    }
    return m;
  }

  /** A rink board: glossy white, with a soft grey-blue cap (never an arrow's color). */
  private boardMat(cap = false) {
    const key = cap ? "fixed:boardcap" : "fixed:board";
    let m = this.extra.get(key);
    if (!m) { m = new THREE.MeshStandardMaterial({ color: cap ? 0x8fa6ba : 0xfafcff, roughness: 0.3, metalness: 0 }); this.extra.set(key, m); }
    return m;
  }

  /** The deck under a track's surface (both faces drawn; it never touches a body): galvanized steel, or packed snow-white under ice. */
  private deck(ice: boolean) {
    const key = ice ? "fixed:deck-ice" : "fixed:deck";
    let m = this.extra.get(key);
    if (!m) { m = ice ? new THREE.MeshStandardMaterial({ color: 0xc9d6df, roughness: 0.8, side: THREE.DoubleSide }) : metallic(0xaab2bb, 0.42, 0.75, { side: THREE.DoubleSide }); if (!ice) this.rm?.dress("galv", m as THREE.MeshStandardMaterial); this.extra.set(key, m); }
    return m;
  }

  /** A see-through copy of a body (the "what if" outcomes): every copy looks the same, so none is hinted as the right one. */
  private ghost(opacity: number) {
    const key = `ghost:${opacity}`;
    let m = this.extra.get(key);
    if (!m) { m = metallic(0xd4dbe2, 0.3, 0.6, { transparent: true, opacity, depthWrite: false }); this.extra.set(key, m); }
    return m;
  }

  /** A wooden crate: planks inside a darker frame with iron corner brackets (warm oak, or darker walnut for the second body). */
  private crate(tone: Tone3) {
    const key = `crate:${tone}`;
    const hit = this.extra.get(key);
    if (hit) return hit;
    // a second body is dark walnut; a body that takes another's place is stained green, so the exchange is seen
    const green = tone === "paint2", dark = tone === "b2";
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const base = green ? [74, 128, 88] : dark ? [112, 66, 36] : [190, 132, 70];
    let s = dark ? 7 : 11;
    const rnd = () => ((s = (s * 16807) % 2147483647) % 1000) / 1000;
    for (let i = 0; i < 4; i++) {
      const k = 0.88 + rnd() * 0.2;
      g.fillStyle = `rgb(${base.map((v) => Math.round(v * k)).join(",")})`;
      g.fillRect(0, i * 64, 256, 64);
      for (let j = 0; j < 26; j++) {
        // wood grain: thin wavy streaks along each plank
        g.strokeStyle = `rgba(${green ? "18,48,28" : dark ? "40,20,8" : "90,58,26"},${0.1 + rnd() * 0.18})`;
        g.lineWidth = 0.6 + rnd() * 1.2;
        const y0 = i * 64 + 4 + rnd() * 56, a = 1 + rnd() * 3, f = 0.01 + rnd() * 0.03;
        g.beginPath();
        for (let x = 0; x <= 256; x += 8) { const y = y0 + a * Math.sin(x * f + j); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
      }
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillRect(0, i * 64, 256, 2);
    }
    // the frame and a diagonal brace, with nails
    const frame = green ? "#2f5c40" : dark ? "#4a2a14" : "#8a5a2b";
    g.fillStyle = frame;
    g.fillRect(0, 0, 256, 26); g.fillRect(0, 230, 256, 26); g.fillRect(0, 0, 26, 256); g.fillRect(230, 0, 26, 256);
    g.save(); g.translate(128, 128); g.rotate(-Math.PI / 4); g.fillRect(-170, -11, 340, 22); g.restore();
    g.strokeStyle = "rgba(0,0,0,0.45)"; g.lineWidth = 2;
    g.strokeRect(1, 1, 254, 254); g.strokeRect(26, 26, 204, 204);
    g.fillStyle = "#2b2b2b";
    for (const [x, y] of [[128, 13], [128, 243], [13, 128], [243, 128]]) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
    // iron corner brackets with bolts
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [256, 0, -1, 1], [0, 256, 1, -1], [256, 256, -1, -1]]) {
      const grad = g.createLinearGradient(cx, cy, cx + sx * 46, cy + sy * 46);
      grad.addColorStop(0, "#4b5058"); grad.addColorStop(1, "#2c3036");
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sx * 50, cy); g.lineTo(cx + sx * 50, cy + sy * 16); g.lineTo(cx + sx * 16, cy + sy * 16); g.lineTo(cx + sx * 16, cy + sy * 50); g.lineTo(cx, cy + sy * 50); g.closePath(); g.fill();
      g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = "#9aa1a9";
      for (const [bx, by] of [[8, 8], [38, 8], [8, 38]]) { g.beginPath(); g.arc(cx + sx * bx, cy + sy * by, 3, 0, 7); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0 });
    this.rm?.dress("crate", m);
    this.extra.set(key, m);
    return m;
  }

  /** A concrete building: floors of windows with frames and a darker roof edge. */
  private building() {
    const hit = this.extra.get("building"), top = this.extra.get("building:roof");
    if (hit && top) return [hit, hit, top, top, hit, hit];
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#c9c4bb"; g.fillRect(0, 0, 256, 256);
    let s = 5;
    const rnd = () => ((s = (s * 16807) % 2147483647) % 1000) / 1000;
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + rnd() * 0.05})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    g.fillStyle = "#8f8a82"; g.fillRect(0, 0, 256, 10);
    for (let f = 0; f < 8; f++) {
      g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 14 + f * 30 + 24, 256, 3);
      for (let w = 0; w < 7; w++) {
        const x = 10 + w * 35, y = 18 + f * 30;
        const lit = rnd() < 0.18;
        const grad = g.createLinearGradient(x, y, x + 24, y + 20);
        grad.addColorStop(0, lit ? "#f6e7b0" : "#5d7f99"); grad.addColorStop(1, lit ? "#e8cf86" : "#2f4a60");
        g.fillStyle = grad; g.fillRect(x, y, 24, 20);
        g.strokeStyle = "#6b665e"; g.lineWidth = 2; g.strokeRect(x, y, 24, 20);
        g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 12, y + 20); g.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const wall = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x9c978f, roughness: 0.95 });
    this.extra.set("building", wall); this.extra.set("building:roof", roof);
    // box faces: +x, -x, +y (roof), -y, +z, -z
    return [wall, wall, roof, roof, wall, wall];
  }

  /** Polished metal for balls: steel, or copper for the second body, so two balls stay apart. */
  private steel(tone: Tone3) {
    const copper = tone === "b2", key = copper ? "copper" : "steel";
    let m = this.extra.get(key);
    if (!m) { m = metallic(copper ? 0xd08a58 : 0xd4dbe2, 0.22, 0.9); this.rm?.dress("steel", m as THREE.MeshStandardMaterial); this.extra.set(key, m); }
    return m;
  }

  /** A space station, about 2 units wide: pressurised modules along x, a truss along z, four solar wings and radiators. */
  private station() {
    const g = new THREE.Group();
    const hull = metallic(0xe6e8ea, 0.45, 0.35);
    const metal = metallic(0x9aa3ad, 0.4, 0.7);
    const gold = metallic(0xc8a04a, 0.35, 0.8);
    const c = document.createElement("canvas");
    c.width = 64; c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#b9c8ea"; x.fillRect(0, 0, 64, 256); // silver-blue wings: dark ones vanished in the night sky
    x.strokeStyle = "#54658f"; x.lineWidth = 1;
    for (let i = 0; i <= 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
    for (let j = 0; j <= 256; j += 8) { x.beginPath(); x.moveTo(0, j); x.lineTo(64, j); x.stroke(); }
    const cells = new THREE.CanvasTexture(c); cells.colorSpace = THREE.SRGBColorSpace;
    const panel = metallic(0xffffff, 0.3, 0.6, { map: cells, side: THREE.DoubleSide });
    const radiator = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7, side: THREE.DoubleSide });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], rot?: [number, number, number]) => {
      const o = new THREE.Mesh(geo, m); o.position.set(...p); if (rot) o.rotation.set(...rot); o.castShadow = true; g.add(o); return o;
    };
    const tube = (r: number, l: number) => new THREE.CylinderGeometry(r, r, l, 20).rotateZ(Math.PI / 2);
    add(tube(0.16, 0.9), hull, [0, 0, 0]);
    add(tube(0.13, 0.5), hull, [0.68, 0, 0]);
    add(tube(0.13, 0.45), hull, [-0.64, 0, 0]);
    add(new THREE.SphereGeometry(0.17, 20, 14), hull, [0.1, 0, 0]);
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 16).rotateX(Math.PI / 2), hull, [0.1, 0, 0.24]);
    add(tube(0.06, 0.12), gold, [0.96, 0, 0]);
    add(new THREE.BoxGeometry(0.07, 0.07, 2.3), metal, [-0.05, 0.22, 0]);
    add(new THREE.BoxGeometry(0.05, 0.22, 0.05), metal, [-0.05, 0.11, 0]);
    for (const z of [-1, 1]) for (const dx of [-0.2, 0.2]) add(new THREE.BoxGeometry(0.3, 0.008, 0.95), panel, [-0.05 + dx, 0.22, z * 1.55]);
    for (const z of [-1, 1]) add(new THREE.BoxGeometry(0.008, 0.26, 0.42), radiator, [-0.05, 0.05, z * 0.62]);
    return g;
  }

  /** A football (2017 q1): white with the twelve black pentagons of a real ball, drawn once on an equirectangular map. */
  private footballMat?: THREE.MeshStandardMaterial;
  private football() {
    if (this.footballMat) return this.footballMat;
    const W = 256, H = 128, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d")!, img = g.createImageData(W, H);
    // the twelve vertices of an icosahedron: the centers of the black patches
    const p = (1 + Math.sqrt(5)) / 2, vs = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]]
      .map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
    const d = new THREE.Vector3();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const lon = (i / W) * 2 * Math.PI, lat = Math.PI * (j / H);
      d.set(-Math.cos(lon) * Math.sin(lat), Math.cos(lat), Math.sin(lon) * Math.sin(lat));
      let best = 0;
      for (const v of vs) best = Math.max(best, d.dot(v));
      const a = Math.acos(Math.min(1, best)), k = (j * W + i) * 4;
      const v = a < 0.3 ? 28 : a > 0.545 && a < 0.565 ? 150 : 246;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    this.footballMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0 });
    return this.footballMat;
  }

  /** Mowed grass (2017 q1): light and dark bands across the pitch, about 5 m each, over the grain. The ground's tone
   * gives the color, so both themes keep their green. */
  private pitchTexture(len: number) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d")!;
    g.drawImage(this.grainTexture().image as HTMLCanvasElement, 0, 0, 256, 256);
    g.fillStyle = "rgba(0,0,0,0.13)";
    g.fillRect(0, 0, 128, 256);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 10, 1); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  private grainTexture() {
    if (this.grain) return this.grain;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
    let s = 3;
    for (let i = 0; i < 2600; i++) {
      s = (s * 16807) % 2147483647;
      const x = s % 128; s = (s * 16807) % 2147483647; const y = s % 128; s = (s * 16807) % 2147483647;
      g.fillStyle = `rgba(0,0,0,${0.05 + (s % 100) / 1000})`;
      g.fillRect(x, y, 1 + (s % 2), 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); t.colorSpace = THREE.SRGBColorSpace;
    this.grain = t;
    return t;
  }
}

/** Where each label sits: its anchor in the world, the direction it prefers (world), or a pixel offset. */
/**
 * `plate`: the name is also painted on the body, `plate` world units tall: the HTML label shows only while the painted
 * plate is too small on the screen to read (a phone, far away), as a small body keeps its name beside it.
 */
export type LabelSpec = { id: string; tex?: string; heb?: string; texAfter?: string; tone: Tone3; anchor: V3; dir?: V3; offsetPx?: [number, number]; body?: number; perp?: [V3, V3]; plate?: number };

export function labelSpecs(items: Item[]): LabelSpec[] {
  const out: LabelSpec[] = [];
  for (const it of items) {
    if (it.kind === "dim") { if (it.text) out.push({ id: it.id, tex: it.text, tone: it.tone ?? "data", anchor: [(it.from[0] + it.to[0]) / 2, (it.from[1] + it.to[1]) / 2, (it.from[2] + it.to[2]) / 2], perp: [it.from, it.to] }); continue; }
    if (!("label" in it) || !it.label) continue;
    const L = it.label, tone = L.tone ?? ("tone" in it ? it.tone : "text");
    const base = { id: it.id, tone, ...("tex" in L ? { tex: L.tex } : { heb: L.heb, texAfter: L.texAfter }) };
    // an arrow too short to draw has no label either
    if (it.kind === "arrow") { if (Math.hypot(...it.vec) > 1e-9) out.push({ ...base, anchor: [it.from[0] + it.vec[0], it.from[1] + it.vec[1], it.from[2] + it.vec[2]], dir: it.vec }); }
    else if (it.kind === "label") out.push({ ...base, anchor: it.at, offsetPx: it.offsetPx ?? [0, 0] });
    else if (it.kind === "sphere") out.push({ ...base, anchor: it.at, body: it.r });
    // a name on the body is painted on the box's front face (see SceneGraph), not an HTML label
    else if (it.kind === "box" && L.onBody) continue;
    else if (it.kind === "box") out.push({ ...base, anchor: it.at, body: Math.max(it.size[0], it.size[1]) / 2 });
    // a vehicle's name: just above its roof (or a rocket's nose)
    else if (it.kind === "vehicle" && L.onBody === "only") continue;
    else if (it.kind === "vehicle") { const H = vehicleBox(it.look, it.len)[1], spot = VEHICLE_PLATE[it.look]; out.push({ ...base, anchor: [it.at[0], it.at[1] + H, it.at[2]], body: H * 0.08, ...(L.onBody && spot ? { plate: spot.h * it.len } : {}) }); }
    // a pin's name: in its own lane right under the pin's foot
    else if (it.kind === "pin") out.push({ ...base, anchor: it.at, offsetPx: [0, 16] });
  }
  return out;
}

/** Draws a craft over the bulge of the planet (radius R, about the origin) unless it is truly behind it (see `over`). */
function overPlanet(g: THREE.Object3D, R: number) {
  let first = true;
  const p = new THREE.Vector3(), eye = new THREE.Vector3(), d = new THREE.Vector3();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.renderOrder = 5;
    for (const m of [o.material].flat() as THREE.Material[]) m.transparent = true;
    if (!first) return;
    first = false;
    o.renderOrder = 4; // drawn first of the craft: it opens the way for the rest
    o.onBeforeRender = (renderer, _scene, camera) => {
      if (renderer.getRenderTarget()) return;
      g.getWorldPosition(p); camera.getWorldPosition(eye); d.copy(p).sub(eye);
      const far = d.length(), along = -eye.dot(d.normalize());
      const miss = eye.addScaledVector(d, along).length();
      if (along > far || miss > 0.86 * R) renderer.clearDepth();
    };
  });
}
