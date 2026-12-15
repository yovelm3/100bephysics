import * as THREE from "three";
import type { World3 } from "@/lib/animations3d/types";

/**
 * The world around a scene: a real sky with clouds (outdoors), a lab room (indoors) or stars (space),
 * and real floors (grass, wooden parquet). Everything is drawn once on a canvas: no image files except the Earth.
 */
export type Surface = "grass" | "concrete" | "tile" | "rock";

/** The color where the sky meets the ground (fog fades the far floor into it). */
export const HORIZON: Record<World3, number> = { outdoor: 0xdfe6ea, workshop: 0x4a4e54, lab: 0xe9ecef, space: 0x02040a, planet: 0x141018 };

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

/** A bright physics lab: pale walls, a green chalkboard band and shelves, a light floor at the bottom. */
function lab() {
  const [c, g] = canvas(2048, 1024);
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#f7f8fa"); grad.addColorStop(0.48, "#eceff3"); grad.addColorStop(0.5, "#c9ced6"); grad.addColorStop(0.53, "#e2e6eb"); grad.addColorStop(1, "#e9ecef");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 1024);
  // a chalkboard with faint chalk lines, and shelves
  for (const x0 of [180, 1200]) {
    g.fillStyle = "#2f4a3c"; g.fillRect(x0, 300, 560, 170);
    g.strokeStyle = "#8b6b45"; g.lineWidth = 8; g.strokeRect(x0, 300, 560, 170);
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + 40, 340 + k * 30); g.lineTo(x0 + 200 + k * 60, 340 + k * 30); g.stroke(); }
  }
  for (const x0 of [860, 1880]) {
    g.fillStyle = "#b9c0c9";
    for (let k = 0; k < 3; k++) g.fillRect(x0, 300 + k * 60, 260, 6);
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
    // light grey vinyl lab tiles with a faint fleck and thin dark seams
    for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
      const k = 0.96 + r() * 0.05;
      g.fillStyle = `rgb(${Math.round(214 * k)},${Math.round(218 * k)},${Math.round(223 * k)})`;
      g.fillRect(col * 256, row * 256, 256, 256);
    }
    for (let i = 0; i < 7000; i++) { const k = r(); g.fillStyle = k > 0.5 ? `rgba(255,255,255,${0.2 * k})` : `rgba(80,88,98,${0.12 * k})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
    g.fillStyle = "rgba(70,78,88,0.55)";
    for (const v of [0, 256]) { g.fillRect(v, 0, 2, 512); g.fillRect(0, v, 512, 2); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export const TILE_M: Record<Surface, number> = { grass: 2, concrete: 4, tile: 1.2, rock: 400 };
