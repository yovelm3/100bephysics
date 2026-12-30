import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Item, World3 } from "@/lib/animations3d/types";

/**
 * The world around a scene: a real sky with clouds (outdoors), a lab room (indoors) or stars (space),
 * and real floors (grass, wooden parquet). Everything is drawn once on a canvas: no image files except the Earth.
 */
export type Surface = "grass" | "concrete" | "tile" | "rock";

/** The color where the sky meets the ground (fog fades the far floor into it). */
export const HORIZON: Record<World3, number> = { outdoor: 0xdfe6ea, workshop: 0x4a4e54, lab: 0xeef6f1, space: 0x02040a, planet: 0x141018 };

/** The floor of each world: never the tone of the bodies, pulleys, tracks or springs that stand on it. */
export const FLOOR: Record<World3, Surface | null> = { outdoor: "grass", workshop: "concrete", lab: "tile", space: null, planet: "rock" };

/** Seeded random numbers, so the sky and floors look the same every time. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) % 100000) / 100000;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function equirect(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A blue sky: deep at the top, pale at the horizon, with soft clouds a little above the horizon. */
function sky() {
  const [c, g] = canvas(2048, 1024);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#47729f"); grad.addColorStop(0.55, "#9dbad3"); grad.addColorStop(1, "#dfe6ea");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 512);
  g.fillStyle = "#dfe6ea"; g.fillRect(0, 512, 2048, 512);
  const r = rng(29);
  for (let i = 0; i < 46; i++) {
    // a cloud: a cluster of soft white puffs, flatter near the horizon
    const cx = r() * 2048, cy = 250 + r() * 230, n = 5 + Math.floor(r() * 7), size = 22 + r() * 40;
    for (let j = 0; j < n; j++) {
      const x = cx + (r() - 0.5) * size * 4, y = cy + (r() - 0.5) * size * 0.8, rad = size * (0.6 + r() * 0.8);
      const p = g.createRadialGradient(x, y, 0, x, y, rad);
      p.addColorStop(0, "rgba(255,255,255,0.85)"); p.addColorStop(0.6, "rgba(255,255,255,0.35)"); p.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = p;
      g.beginPath(); g.ellipse(x, y, rad * 1.6, rad * 0.7, 0, 0, Math.PI * 2); g.fill();
    }
  }
  return equirect(c);
}

/** A workshop hall: dark brick-red walls with tall steel-framed windows high up, a darker band at the floor. */
function workshop() {
  const [c, g] = canvas(2048, 1024);
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#3a3f46"); grad.addColorStop(0.3, "#5a4a42"); grad.addColorStop(0.5, "#4f433d"); grad.addColorStop(0.52, "#3c3f44"); grad.addColorStop(1, "#4a4e54");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 1024);
  const r = rng(41);
  // brick courses on the wall
  for (let y = 300; y < 512; y += 14) for (let x = (y / 14) % 2 ? 0 : 20; x < 2048; x += 40) { g.fillStyle = `rgba(${90 + r() * 40},${55 + r() * 20},${45 + r() * 15},0.35)`; g.fillRect(x + 1, y + 1, 38, 12); }
  // tall windows with steel frames (soft daylight)
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 225, w = g.createLinearGradient(0, 160, 0, 330);
    w.addColorStop(0, "rgba(235,242,248,0.95)"); w.addColorStop(1, "rgba(190,205,218,0.85)");
    g.fillStyle = w; g.fillRect(x, 160, 120, 170);
    g.strokeStyle = "#23272c"; g.lineWidth = 5; g.strokeRect(x, 160, 120, 170);
    g.lineWidth = 3;
    for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(x + k * 40, 160); g.lineTo(x + k * 40, 330); g.stroke(); }
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x, 160 + k * 42.5); g.lineTo(x + 120, 160 + k * 42.5); g.stroke(); }
  }
  // roof trusses
  g.strokeStyle = "rgba(20,22,26,0.6)"; g.lineWidth = 4;
  for (let x = 0; x < 2048; x += 128) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 64, 120); g.lineTo(x + 128, 40); g.stroke(); }
  g.beginPath(); g.moveTo(0, 120); g.lineTo(2048, 120); g.moveTo(0, 40); g.lineTo(2048, 40); g.stroke();
  return equirect(c);
}

/**
 * A bright, sunny physics lab in the site's "mint and sun" feel (owner, 2026-12-21: lively, never flat grey): soft mint
 * walls, tall windows with warm sunlight, a green chalkboard, shelves with colorful flasks, a mint-teal wainscot band.
 */
function lab() {
  const [c, g] = canvas(2048, 1024);
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#f4fbf7"); grad.addColorStop(0.45, "#e3f4ec"); grad.addColorStop(0.49, "#9fd3c1"); grad.addColorStop(0.51, "#7cc2ad"); grad.addColorStop(0.53, "#eef6f1"); grad.addColorStop(1, "#f1ede4");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 1024);
  // tall windows with warm sunlight
  for (const x0 of [40, 860, 1560]) {
    const w = g.createLinearGradient(0, 150, 0, 440);
    w.addColorStop(0, "#fff7d6"); w.addColorStop(1, "#ffe8a3");
    g.fillStyle = w; g.fillRect(x0, 150, 150, 290);
    g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(x0, 150, 150, 290);
    g.lineWidth = 4; g.beginPath(); g.moveTo(x0 + 75, 150); g.lineTo(x0 + 75, 440); g.moveTo(x0, 295); g.lineTo(x0 + 150, 295); g.stroke();
    // the sun's glow around the window
    const glow = g.createRadialGradient(x0 + 75, 300, 40, x0 + 75, 300, 260);
    glow.addColorStop(0, "rgba(255,226,140,0.35)"); glow.addColorStop(1, "rgba(255,226,140,0)");
    g.fillStyle = glow; g.fillRect(x0 - 200, 60, 550, 480);
  }
  // a chalkboard in a wooden frame, with faint chalk lines
  for (const x0 of [260, 1100]) {
    g.fillStyle = "#2f5a48"; g.fillRect(x0, 280, 520, 190);
    g.strokeStyle = "#b88a52"; g.lineWidth = 9; g.strokeRect(x0, 280, 520, 190);
    g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + 40, 320 + k * 32); g.lineTo(x0 + 200 + k * 60, 320 + k * 32); g.stroke(); }
  }
  // shelves with colorful flasks (sun yellow, mint, coral, sky)
  const r = rng(53), flask = ["#ffc83d", "#34b88f", "#ff8a65", "#7cc6ee", "#f6a8c8"];
  for (const x0 of [1660, 1820]) for (let k = 0; k < 2; k++) {
    const y = 470 - k * 0;
    g.fillStyle = "#c9a173"; g.fillRect(x0 - 40 + k * 0, y + k * -60 - 20, 200, 7);
    for (let f = 0; f < 4; f++) { g.fillStyle = flask[Math.floor(r() * flask.length)]; const fx = x0 - 30 + f * 46, fy = y + k * -60 - 20; g.fillRect(fx, fy - 26, 18, 26); g.beginPath(); g.arc(fx + 9, fy - 26, 7, 0, Math.PI * 2); g.fill(); }
  }
  return equirect(c);
}

/** Stars as points on a unit sphere around the camera (sharp at any size, no stretching near the poles). */
export function starField() {
  const r = rng(7), pos: number[] = [], col: number[] = [];
  for (let i = 0; i < 2400; i++) {
    const z = 2 * r() - 1, a = 2 * Math.PI * r(), q = Math.sqrt(1 - z * z), b = 0.35 + 0.65 * r() ** 2;
    pos.push(q * Math.cos(a), z, q * Math.sin(a));
    const warm = r();
    col.push(b * (warm > 0.8 ? 1 : 0.85), b * 0.9, b * (warm < 0.2 ? 1 : 0.95));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false, fog: false }));
  pts.renderOrder = -1;
  return pts;
}

/**
 * A soft, fairly bright spiral galaxy far behind a space scene (owner, 2026-12-30: on plain black the planets and the
 * spacecraft were hard to see). Drawn once in code. Space scenes look straight down, so its middle is under the camera.
 * It is violet and blue, never as bright as a sunlit body, and it never moves.
 */
export function galaxy() {
  const N = 1024, [c, g] = canvas(N, N), r = rng(41), M = N / 2;
  g.fillStyle = "#141a3c"; g.fillRect(0, 0, N, N);
  const blob = (x: number, y: number, R: number, col: string, a: number) => {
    const q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  };
  g.globalCompositeOperation = "lighter";
  // clouds of gas all around, then two arms that wind around a warm heart
  for (let i = 0; i < 60; i++) blob(r() * N, r() * N, 90 + 170 * r(), r() < 0.5 ? "70,60,150" : "35,85,140", 0.13);
  const TILT = 0.62;
  for (let i = 0; i < 1500; i++) {
    const s = r(), arm = i % 2 ? Math.PI : 0, a = arm + 0.5 + s * 5.2 + (r() - 0.5) * (0.75 - 0.3 * s), d = 26 + 400 * s ** 1.05 + (r() - 0.5) * 46;
    const x = M + d * Math.cos(a), y = M + d * Math.sin(a) * TILT, cx = M + (x - M) * 0.92 + (y - M) * 0.38, cy = M - (x - M) * 0.38 + (y - M) * 0.92;
    const pick = r(), col = pick < 0.5 ? "105,130,225" : pick < 0.82 ? "150,105,205" : "215,120,165";
    blob(cx, cy, 9 + 30 * r(), col, 0.034 * (1.15 - s));
  }
  blob(M, M, 190, "150,125,170", 0.2); blob(M, M, 80, "235,200,170", 0.24);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(235,238,255,${0.2 + 0.6 * r() ** 2})`; const q = 0.6 + 1.1 * r() ** 3; g.beginPath(); g.arc(r() * N, r() * N, q, 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-over";
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  // a sphere around the camera; the picture is spread from straight down (its middle) outward, finest in the middle
  const geo = new THREE.SphereGeometry(1, 64, 48), p = geo.getAttribute("position"), uv = geo.getAttribute("uv");
  for (let i = 0; i < p.count; i++) {
    const down = Math.acos(Math.max(-1, Math.min(1, -p.getY(i)))), a = Math.atan2(p.getZ(i), p.getX(i)), q = 0.5 * Math.min(1, 1.25 * (1 - Math.exp(-down / 0.55)) / 1.2);
    uv.setXY(i, 0.5 + q * Math.cos(a), 0.5 + q * Math.sin(a));
  }
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  m.renderOrder = -2; m.frustumCulled = false;
  return m;
}

/** The background picture (space has a black background and a separate star field). */
export function background(w: World3) {
  return w === "outdoor" ? sky() : w === "workshop" ? workshop() : w === "lab" ? lab() : null;
}

/** A floor texture that repeats every `tile` meters (grass: 2 m, concrete slabs: 2 m, lab tiles: 0.6 m). */
export function floorTexture(s: Surface) {
  const [c, g] = canvas(512, 512);
  const r = rng(s === "grass" ? 13 : 17);
  if (s === "grass") {
    // a muted, mown field (owner, 2026-12-15: no bright "green-screen" green): olive-sage with soft patches and fine,
    // low-contrast blades, so the dark road, the bodies and the colored arrows stand out on it
    g.fillStyle = "#7d8f6a"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = r() * 512, rad = 20 + r() * 60, light = r() > 0.5;
      // each patch also drawn across the tile's edges, so the repeated texture shows no seams (no grid on a long road)
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        const cx = x + dx, cy = y + dy;
        if (cx + rad < 0 || cx - rad > 512 || cy + rad < 0 || cy - rad > 512) continue;
        const p = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
        p.addColorStop(0, light ? "rgba(156,172,128,0.24)" : "rgba(78,94,64,0.2)"); p.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = p; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
    }
    for (let i = 0; i < 16000; i++) {
      // blades
      const x = r() * 512, y = r() * 512, k = r();
      g.strokeStyle = k > 0.5 ? `rgba(160,176,134,${0.18 + k * 0.25})` : `rgba(74,90,60,${0.12 + k * 0.22})`;
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); g.stroke();
    }
  } else if (s === "concrete") {
    // dark polished concrete: mottled slate grey, fine specks and a joint line at the edge of each slab
    g.fillStyle = "#4b4f55"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 220; i++) {
      const x = r() * 512, y = r() * 512, rad = 18 + r() * 70, light = r() > 0.5;
      const p = g.createRadialGradient(x, y, 0, x, y, rad);
      p.addColorStop(0, light ? "rgba(120,124,130,0.22)" : "rgba(30,32,36,0.22)"); p.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = p; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 9000; i++) { const k = r(); g.fillStyle = k > 0.5 ? `rgba(170,175,182,${0.08 + k * 0.12})` : `rgba(20,22,25,${0.1 + k * 0.2})`; g.fillRect(r() * 512, r() * 512, 1.2, 1.2); }
    g.fillStyle = "rgba(20,22,25,0.75)"; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512);
  } else if (s === "rock") {
    // a bare planet: dusty grey-brown regolith with pebbles and small craters (never the tone of a rocket or an arrow)
    g.fillStyle = "#6e665c"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 240; i++) {
      const x = r() * 512, y = r() * 512, rad = 16 + r() * 70, light = r() > 0.5;
      const p = g.createRadialGradient(x, y, 0, x, y, rad);
      p.addColorStop(0, light ? "rgba(150,140,126,0.25)" : "rgba(40,36,32,0.25)"); p.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = p; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 18; i++) {
      const x = r() * 512, y = r() * 512, rad = 6 + r() * 16;
      g.strokeStyle = "rgba(30,26,22,0.45)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "rgba(170,160,146,0.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(x + 1.5, y + 1.5, rad, 0, Math.PI * 2); g.stroke();
    }
    for (let i = 0; i < 6000; i++) { const k = r(); g.fillStyle = k > 0.5 ? `rgba(190,180,165,${0.1 + k * 0.15})` : `rgba(25,22,20,${0.1 + k * 0.2})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  } else {
    // warm cream lab tiles with a mint tile in the checker (the site's "mint and sun"), a faint fleck and thin seams
    for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
      const k = 0.97 + r() * 0.04, mint = (row + col) % 2 === 1;
      const base = mint ? [204, 232, 219] : [243, 236, 222];
      g.fillStyle = `rgb(${base.map((v) => Math.round(v * k)).join(",")})`;
      g.fillRect(col * 256, row * 256, 256, 256);
    }
    for (let i = 0; i < 7000; i++) { const k = r(); g.fillStyle = k > 0.5 ? `rgba(255,255,255,${0.22 * k})` : `rgba(90,98,88,${0.1 * k})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
    g.fillStyle = "rgba(120,130,120,0.45)";
    for (const v of [0, 256]) { g.fillRect(v, 0, 2, 512); g.fillRect(0, v, 512, 2); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export const TILE_M: Record<Surface, number> = { grass: 2, concrete: 4, tile: 1.2, rock: 400 };

/** One geometry from several, each painted one color (vertex colors), for a single instanced mesh. */
function painted(parts: [THREE.BufferGeometry, number][]) {
  const geos = parts.map(([g, hex]) => {
    const geo = g.index ? g.toNonIndexed() : g, n = geo.getAttribute("position").count, c = new THREE.Color(hex), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.deleteAttribute("uv");
    return geo;
  });
  return mergeGeometries(geos)!;
}

/**
 * Scenery behind a road (owner, 2026-12-17, from his photo of a country road through a pine forest), in world units and
 * the same in both themes: a pine forest, a hazy mountain ridge with snow on the peaks, or white marker posts. Simple
 * shapes repeated with one instanced mesh each, so a long road stays smooth on a phone. Never a body, never framed.
 */
export function scenery(it: Extract<Item, { kind: "scenery" }>): THREE.Object3D {
  const r = rng(it.id.length * 97 + 11), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  if (it.type === "pines") {
    // a pine of height 1: a short brown trunk under three stacked dark-green cones
    const tree = painted([
      [new THREE.CylinderGeometry(0.035, 0.05, 0.3, 6).translate(0, 0.15, 0), 0x5b4633],
      [new THREE.ConeGeometry(0.3, 0.46, 8).translate(0, 0.42, 0), 0x3b5a3a],
      [new THREE.ConeGeometry(0.23, 0.38, 8).translate(0, 0.64, 0), 0x40613e],
      [new THREE.ConeGeometry(0.15, 0.32, 8).translate(0, 0.84, 0), 0x46683f],
    ]);
    const s = it.h * 0.42, spots: [number, number, number][] = [];
    for (let x = it.x0; x <= it.x1; x += s) for (let z = it.z1; z >= it.z0; z -= s * 0.8) {
      if (r() < 0.12) continue;
      spots.push([x + (r() - 0.5) * s * 0.8, z + (r() - 0.5) * s * 0.6, it.h * (0.7 + r() * 0.6)]);
    }
    const mesh = new THREE.InstancedMesh(tree, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true }), spots.length);
    const tint = new THREE.Color();
    spots.forEach(([x, z, h], i) => {
      q.setFromAxisAngle(up, r() * Math.PI * 2);
      mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(h, h, h)));
      const k = 0.85 + r() * 0.3;
      mesh.setColorAt(i, tint.setRGB(k, k * (0.96 + r() * 0.08), k * 0.95));
    });
    return mesh;
  }
  if (it.type === "posts") {
    // a roadside marker post of height 1: white, a dark band near the top, a small light reflector in the band
    const w = 0.13;
    const post = painted([
      [new THREE.BoxGeometry(w, 0.78, w).translate(0, 0.39, 0), 0xf4f4f0],
      [new THREE.BoxGeometry(w * 1.02, 0.17, w * 1.02).translate(0, 0.865, 0), 0x22252a],
      [new THREE.BoxGeometry(w * 0.5, 0.08, w * 1.08).translate(0, 0.87, 0), 0xf6f2e6],
      [new THREE.BoxGeometry(w, 0.05, w).translate(0, 0.975, 0), 0xf4f4f0],
    ]);
    const n = Math.max(1, Math.floor((it.x1 - it.x0) / it.step) + 1);
    const mesh = new THREE.InstancedMesh(post, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 }), n);
    for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m.compose(new THREE.Vector3(it.x0 + i * it.step, 0, it.z), q.identity(), new THREE.Vector3(it.h, it.h, it.h)));
    return mesh;
  }
  // mountains: two ridges, a nearer wooded one and a far, paler one with snow on its highest peaks (aerial haze)
  const g = new THREE.Group();
  const ridge = (z: number, h: number, base: number, snow: boolean, seed: number) => {
    const rr = rng(seed), N = 160, waves = [0, 1, 2, 3].map((i) => ({ f: (2 + i * 3.1 + rr() * 2) * Math.PI, p: rr() * 6, a: 1 / (i + 1.4) }));
    const top = (u: number) => 0.45 + waves.reduce((s, w) => s + w.a * Math.sin(w.f * u + w.p) * 0.32, 0) + (rr() - 0.5) * 0.04;
    const pos: number[] = [], col: number[] = [], rock = new THREE.Color(base), white = new THREE.Color(0xeef2f6);
    const row = (u: number) => { const x = it.x0 + (it.x1 - it.x0) * u, t = Math.max(0.05, top(u)) * h * Math.min(1, 12 * Math.min(u, 1 - u) + 0.02); return { x, t, cap: Math.max(0, t - h * 0.12) }; };
    const pts = Array.from({ length: N + 1 }, (_, i) => row(i / N));
    const push = (x: number, y: number, c: THREE.Color) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); };
    for (let i = 0; i < N; i++) {
      const a = pts[i], b = pts[i + 1];
      const ca = snow && a.t > h * 0.62 ? white : rock, cb = snow && b.t > h * 0.62 ? white : rock;
      // lower band (rock), then the cap band (snow on the high peaks)
      push(a.x, 0, rock); push(b.x, 0, rock); push(b.x, b.cap, rock);
      push(a.x, 0, rock); push(b.x, b.cap, rock); push(a.x, a.cap, rock);
      push(a.x, a.cap, rock); push(b.x, b.cap, rock); push(b.x, b.t, cb);
      push(a.x, a.cap, rock); push(b.x, b.t, cb); push(a.x, a.t, ca);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  };
  ridge(it.z, it.h, 0x9fb0bf, true, 3);
  ridge(it.z * 0.72, it.h * 0.55, 0x7e927f, false, 5);
  return g;
}

/** A goal's net (2017 q1): a quad of white cord, see-through between the cords, the same in both themes. */
export function net(it: Extract<Item, { kind: "net" }>): THREE.Object3D {
  const [a, b, c, d] = it.corners.map((p) => new THREE.Vector3(...p));
  const w = a.distanceTo(b) / it.cell, h = a.distanceTo(d) / it.cell;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...a.toArray(), ...b.toArray(), ...c.toArray(), ...d.toArray()], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, w, 0, w, h, 0, h], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  const cv = document.createElement("canvas");
  cv.width = cv.height = 32;
  const x = cv.getContext("2d")!;
  x.strokeStyle = "#ffffff"; x.lineWidth = 3;
  x.strokeRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf4f6f4, map: t, alphaMap: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false }));
  m.name = it.id;
  return m;
}
