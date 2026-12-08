import * as THREE from "three";
import { helixPoints } from "@/lib/animations3d/math";
import type { Item, Tone3, V3 } from "@/lib/animations3d/types";

/**
 * three.js objects for the items of a 3D scene. Each item id keeps one object; every frame only its transform (or, for
 * a spring, its geometry) is updated. Materials remember their tone, so a theme change recolors everything.
 */

export const TONE_VARS: Record<Tone3 | "paper", [string, string]> = {
  body: ["--d-body", "#0f766e"],
  b2: ["--d-b2", "#7c3aed"],
  ask: ["--d-ask", "#c2410c"],
  data: ["--d-dim", "#5f7d72"],
  force: ["--d-force", "#1d4ed8"],
  vel: ["--d-vel", "#047857"],
  acc: ["--d-acc", "#be185d"],
  line: ["--d-line", "#48665a"],
  soft: ["--d-fill", "#e8f4ef"],
  text: ["--d-label", "#133328"],
  runner: ["--d-runner", "#2563eb"],
  ground: ["--d-ground", "#dcefe6"],
  paper: ["--d-paper", "#ffffff"],
};

export type Palette = Record<Tone3 | "paper", THREE.Color>;

/** Reads the `--d-*` colors from the element (light or dark, as the host page sets them). */
export function readPalette(el: Element): Palette {
  const cs = getComputedStyle(el);
  return Object.fromEntries(Object.entries(TONE_VARS).map(([k, [v, d]]) => [k, new THREE.Color(cs.getPropertyValue(v).trim() || d)])) as Palette;
}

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

export class SceneGraph {
  readonly root = new THREE.Group();
  private nodes = new Map<string, Node>();
  private mats = new Map<string, THREE.Material>();
  private grain: THREE.CanvasTexture | null = null;

  /** `unit`: a hundredth of the scene's size, for line thickness, arrow heads and dashes. */
  constructor(private palette: Palette, private unit: number) {}

  private mat(tone: Tone3, kind: "solid" | "glossy" | "matte" | "line" | "dash" | "ghost" = "solid"): THREE.Material {
    const key = `${tone}:${kind}`;
    let m = this.mats.get(key);
    if (!m) {
      const color = this.palette[tone].clone();
      if (kind === "line") m = new THREE.LineBasicMaterial({ color });
      else if (kind === "dash") m = new THREE.LineDashedMaterial({ color, dashSize: this.unit * 1.4, gapSize: this.unit * 0.9 });
      else if (kind === "ghost") m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false });
      else m = new THREE.MeshStandardMaterial({ color, roughness: kind === "glossy" ? 0.18 : kind === "matte" ? 1 : 0.55, metalness: kind === "glossy" ? 0.25 : 0.02, side: THREE.DoubleSide });
      m.userData.tone = tone;
      this.mats.set(key, m);
    }
    return m;
  }

  setPalette(p: Palette) {
    this.palette = p;
    for (const m of this.mats.values()) (m as THREE.MeshStandardMaterial).color?.copy(p[m.userData.tone as Tone3]);
  }

  /** Makes the objects match the items: creates new ones, updates the others, removes the ones that are gone. */
  sync(items: Item[]) {
    const seen = new Set<string>();
    for (const it of items) {
      seen.add(it.id);
      let n = this.nodes.get(it.id);
      if (n && n.kind !== it.kind) { this.drop(it.id); n = undefined; }
      if (!n) { n = { kind: it.kind, obj: this.create(it) }; this.nodes.set(it.id, n); this.root.add(n.obj); }
      this.update(n, it);
    }
    for (const id of [...this.nodes.keys()]) if (!seen.has(id)) this.drop(id);
  }

  private drop(id: string) {
    const n = this.nodes.get(id);
    if (!n) return;
    this.root.remove(n.obj);
    n.obj.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) g.dispose(); });
    this.nodes.delete(id);
  }

  dispose() {
    for (const id of [...this.nodes.keys()]) this.drop(id);
    for (const m of this.mats.values()) m.dispose();
    this.grain?.dispose();
  }

  /** Screen obstacles for the labels: the bodies (center and a radius in world units). */
  bodies(): { at: THREE.Vector3; r: number }[] {
    const out: { at: THREE.Vector3; r: number }[] = [];
    for (const n of this.nodes.values()) if ((n.kind === "sphere" || n.kind === "box") && n.obj.visible) out.push({ at: n.obj.position.clone(), r: n.obj.userData.r ?? 0 });
    return out;
  }

  private create(it: Item): THREE.Object3D {
    const u = this.unit;
    switch (it.kind) {
      case "sphere": {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), this.mat(it.tone));
        m.castShadow = true;
        return m;
      }
      case "box": {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), it.opacity ? this.mat(it.tone, "ghost") : this.mat(it.tone));
        m.castShadow = true; m.receiveShadow = true;
        return m;
      }
      case "spring": {
        const m = new THREE.Mesh(new THREE.BufferGeometry(), this.mat(it.tone, "glossy"));
        m.castShadow = true;
        return m;
      }
      case "line": {
        if ((it.width ?? 1) >= 2 && it.pts.length === 2) return new THREE.Mesh(new THREE.CylinderGeometry(u * 0.12, u * 0.12, 1, 8).translate(0, 0.5, 0), this.mat(it.tone));
        const l = new THREE.Line(new THREE.BufferGeometry(), this.mat(it.tone, it.dashed ? "dash" : "line"));
        return l;
      }
      case "arrow": {
        const g = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(u * 0.32, u * 0.32, 1, 12).translate(0, 0.5, 0), this.mat(it.tone));
        const head = new THREE.Mesh(new THREE.ConeGeometry(u * 0.95, 1, 18).translate(0, -0.5, 0), this.mat(it.tone));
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
        const mat = it.rough ? (this.mat("ground", "matte") as THREE.MeshStandardMaterial).clone() : this.mat("ground", "glossy");
        if (it.rough) { (mat as THREE.MeshStandardMaterial).map = this.grainTexture(); mat.userData.tone = "ground"; this.mats.set(`ground:rough:${it.id}`, mat); }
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
        const g = new THREE.Group();
        const disk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.22, 48).rotateX(Math.PI / 2), this.mat("line", "glossy"));
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 16).rotateX(Math.PI / 2), this.mat("text"));
        g.add(disk, hub);
        for (let i = 0; i < 3; i++) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 0.26), this.mat("soft"));
          spoke.rotation.z = (i * Math.PI) / 3;
          g.add(spoke);
        }
        disk.castShadow = true;
        return g;
      }
      case "track": {
        const g = new THREE.Group();
        const pts = it.pts.map(v3), half = it.width / 2;
        const pos: number[] = [], idx: number[] = [];
        pts.forEach((p, i) => { pos.push(p.x, p.y, -half, p.x, p.y, half); if (i > 0) { const a = 2 * (i - 1); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const ribbon = new THREE.Mesh(geo, it.smooth ? this.mat("soft", "glossy") : this.mat("soft", "matte"));
        ribbon.receiveShadow = true;
        g.add(ribbon);
        for (const z of [-half, half]) {
          const rail = new THREE.Mesh(new THREE.TubeGeometry(new PolyCurve(pts.map((p) => new THREE.Vector3(p.x, p.y, z))), pts.length * 2, u * 0.25, 8), this.mat("line", "glossy"));
          rail.castShadow = true;
          g.add(rail);
        }
        return g;
      }
      case "planet": {
        const g = new THREE.Group();
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(it.r, 64, 48), this.mat("soft"));
        sphere.receiveShadow = true;
        g.add(sphere);
        const seg: number[] = [], eq: number[] = [], R = it.r * 1.002;
        const circle = (f: (a: number) => V3, out: number[]) => { for (let i = 0; i < 96; i++) { const a = f((2 * Math.PI * i) / 96), b = f((2 * Math.PI * (i + 1)) / 96); out.push(...a, ...b); } };
        for (let lat = -60; lat <= 60; lat += 30) {
          const la = (lat * Math.PI) / 180;
          circle((a) => [R * Math.cos(la) * Math.cos(a), R * Math.sin(la), R * Math.cos(la) * Math.sin(a)], lat === 0 ? eq : seg);
        }
        for (let lon = 0; lon < 180; lon += 30) {
          const lo = (lon * Math.PI) / 180;
          circle((a) => [R * Math.cos(a) * Math.cos(lo), R * Math.sin(a), R * Math.cos(a) * Math.sin(lo)], seg);
        }
        const mk = (arr: number[], tone: Tone3) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); return new THREE.LineSegments(geo, this.mat(tone, "line")); };
        g.add(mk(seg, "line"), mk(eq, "b2"));
        return g;
      }
      case "ring": {
        const pts: number[] = [];
        for (let i = 0; i <= 160; i++) { const a = (2 * Math.PI * i) / 160; pts.push(Math.cos(a), Math.sin(a), 0); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        const l = new THREE.Line(geo, this.mat(it.tone, it.dashed ? "dash" : "line"));
        return l;
      }
      case "figure": {
        // a simple person, 1 unit tall, feet at the origin, scaled to its height
        const g = new THREE.Group(), m = this.mat(it.tone, "matte");
        const add = (geo: THREE.BufferGeometry, x: number, y: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); o.castShadow = true; g.add(o); return o; };
        add(new THREE.CylinderGeometry(0.045, 0.04, 0.48, 10), -0.06, 0.24);
        add(new THREE.CylinderGeometry(0.045, 0.04, 0.48, 10), 0.06, 0.24);
        add(new THREE.CapsuleGeometry(0.11, 0.26, 6, 12), 0, 0.64);
        add(new THREE.SphereGeometry(0.1, 20, 14), 0, 0.92);
        add(new THREE.CylinderGeometry(0.035, 0.03, 0.36, 8), -0.15, 0.62).name = "armRest";
        const arm = add(new THREE.CylinderGeometry(0.035, 0.03, 1, 8).translate(0, 0.5, 0), 0, 0.8); arm.name = "arm";
        const rod = add(new THREE.CylinderGeometry(0.014, 0.014, 1, 8).translate(0, 0.5, 0), 0, 0); rod.name = "rod";
        rod.material = this.mat("line", "glossy");
        return g;
      }
    }
  }

  private update(n: Node, it: Item) {
    const o = n.obj, u = this.unit;
    switch (it.kind) {
      case "sphere": o.position.set(...it.at); o.scale.setScalar(it.r); o.userData.r = it.r; break;
      case "box": o.position.set(...it.at); o.scale.set(...it.size); o.rotation.z = it.rotZ ?? 0; o.userData.r = Math.max(it.size[0], it.size[1]) / 2; break;
      case "spring": {
        const key = JSON.stringify([it.from, it.to, it.slack ?? 0, it.coils, it.radius, it.wire]);
        if (n.key === key) break;
        n.key = key;
        const pts = helixPoints(it.from, it.to, { coils: it.coils, radius: it.radius, slack: it.slack }).map(v3);
        const mesh = o as THREE.Mesh;
        mesh.geometry.dispose();
        mesh.geometry = new THREE.TubeGeometry(new PolyCurve(pts), pts.length * 2, it.wire, 8);
        break;
      }
      case "line": {
        if (o instanceof THREE.Mesh) {
          const a = v3(it.pts[0]), b = v3(it.pts[1]), d = b.clone().sub(a);
          o.position.copy(a); o.scale.set(1, Math.max(d.length(), 1e-6), 1);
          o.quaternion.setFromUnitVectors(Y, d.normalize());
          break;
        }
        const key = JSON.stringify(it.pts);
        if (n.key === key) break;
        n.key = key;
        const l = o as THREE.Line;
        l.geometry.dispose();
        l.geometry = new THREE.BufferGeometry().setFromPoints(it.pts.map(v3));
        if (it.dashed) l.computeLineDistances();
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
      case "label": o.position.set(...it.at); break;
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
      case "pulley": o.position.set(...it.at); o.scale.setScalar(it.r); o.rotation.z = it.angle; break;
      case "track": break;
      case "planet": o.rotation.y = it.spin; break;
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
      case "figure": {
        o.position.set(...it.at); o.scale.setScalar(it.height); o.rotation.y = it.facing === 1 ? 0 : Math.PI;
        const arm = o.getObjectByName("arm")!, rod = o.getObjectByName("rod")!, rest = o.getObjectByName("armRest")!;
        arm.visible = !!it.reach; rest.visible = !it.reach; rod.visible = false;
        if (it.reach) {
          // the hand reaches toward the point; a longer reach is made with a rod held in the hand
          const target = v3(it.reach).sub(v3(it.at)).divideScalar(it.height);
          target.x *= it.facing; target.z *= it.facing;
          const d = target.clone().sub(new THREE.Vector3(0.12, 0.8, 0)), dist = d.length(), armL = Math.min(dist, 0.4);
          const dir = d.normalize();
          arm.position.set(0.12, 0.8, 0); arm.scale.set(1, armL, 1); arm.quaternion.setFromUnitVectors(Y, dir);
          if (dist > armL + 1e-6) {
            rod.visible = true;
            rod.position.set(0.12 + dir.x * armL, 0.8 + dir.y * armL, dir.z * armL);
            rod.scale.set(1, dist - armL, 1); rod.quaternion.setFromUnitVectors(Y, dir);
          }
        }
        break;
      }
    }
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
export type LabelSpec = { id: string; tex?: string; heb?: string; tone: Tone3; anchor: V3; dir?: V3; offsetPx?: [number, number]; body?: number; perp?: [V3, V3] };

export function labelSpecs(items: Item[]): LabelSpec[] {
  const out: LabelSpec[] = [];
  for (const it of items) {
    if (it.kind === "dim") { out.push({ id: it.id, tex: it.text, tone: it.tone ?? "data", anchor: [(it.from[0] + it.to[0]) / 2, (it.from[1] + it.to[1]) / 2, (it.from[2] + it.to[2]) / 2], perp: [it.from, it.to] }); continue; }
    if (!("label" in it) || !it.label) continue;
    const L = it.label, tone = L.tone ?? ("tone" in it ? it.tone : "text");
    const base = { id: it.id, tone, ...("tex" in L ? { tex: L.tex } : { heb: L.heb }) };
    if (it.kind === "arrow") out.push({ ...base, anchor: [it.from[0] + it.vec[0], it.from[1] + it.vec[1], it.from[2] + it.vec[2]], dir: it.vec });
    else if (it.kind === "label") out.push({ ...base, anchor: it.at, offsetPx: it.offsetPx ?? [0, 0] });
    else if (it.kind === "sphere") out.push({ ...base, anchor: it.at, body: it.r });
    else if (it.kind === "box") out.push({ ...base, anchor: it.at, body: Math.max(it.size[0], it.size[1]) / 2 });
  }
  return out;
}
