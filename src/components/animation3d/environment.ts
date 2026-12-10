import * as THREE from "three";
import type { World3 } from "@/lib/animations3d/types";

/**
 * The world around a scene: a real sky with clouds (outdoors), a lab room (indoors) or stars (space),
 * and real floors (grass, wooden parquet). Everything is drawn once on a canvas: no image files except the Earth.
 */
export type Surface = "grass" | "wood";

/** The color where the sky meets the ground (fog fades the far floor into it). */
export const HORIZON: Record<World3, number> = { outdoor: 0xd7e9f5, indoor: 0xe8e2d8, space: 0x02040a };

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
  grad.addColorStop(0, "#2f6db5"); grad.addColorStop(0.55, "#7fb2e0"); grad.addColorStop(1, "#d7e9f5");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 512);
  g.fillStyle = "#d7e9f5"; g.fillRect(0, 512, 2048, 512);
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

/** A bright lab room: light walls, a darker band at the floor. */
function room() {
  const [c, g] = canvas(1024, 512);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#f4f1ec"); grad.addColorStop(0.45, "#ebe5dc"); grad.addColorStop(0.5, "#cfc6b8"); grad.addColorStop(1, "#e8e2d8");
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
  // a few tall windows of soft light
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 170;
    const w = g.createLinearGradient(0, 110, 0, 230);
    w.addColorStop(0, "rgba(255,255,255,0.9)"); w.addColorStop(1, "rgba(220,235,245,0.7)");
    g.fillStyle = w; g.fillRect(x, 110, 70, 120);
    g.strokeStyle = "rgba(150,140,125,0.6)"; g.lineWidth = 3; g.strokeRect(x, 110, 70, 120);
    g.beginPath(); g.moveTo(x + 35, 110); g.lineTo(x + 35, 230); g.stroke();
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
  return w === "outdoor" ? sky() : w === "indoor" ? room() : null;
}

/** A floor texture that repeats every `tile` meters (grass: 2 m, parquet: 1 m). */
export function floorTexture(s: Surface) {
  const [c, g] = canvas(512, 512);
  const r = rng(s === "grass" ? 13 : 17);
  if (s === "grass") {
    g.fillStyle = "#79a94f"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      // patches of lighter and darker grass
      const x = r() * 512, y = r() * 512, rad = 20 + r() * 60, light = r() > 0.5;
      const p = g.createRadialGradient(x, y, 0, x, y, rad);
      p.addColorStop(0, light ? "rgba(160,195,95,0.3)" : "rgba(70,110,40,0.18)"); p.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = p; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 16000; i++) {
      // blades
      const x = r() * 512, y = r() * 512, k = r();
      g.strokeStyle = k > 0.5 ? `rgba(165,205,105,${0.25 + k * 0.4})` : `rgba(60,100,35,${0.15 + k * 0.3})`;
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 5); g.stroke();
    }
  } else {
    // parquet: rows of planks with grain and seams
    const rows = 8, ph = 512 / rows;
    for (let row = 0; row < rows; row++) {
      let x = -r() * 200;
      while (x < 512) {
        const len = 140 + r() * 120, k = 0.85 + r() * 0.25;
        g.fillStyle = `rgb(${Math.round(176 * k)},${Math.round(128 * k)},${Math.round(82 * k)})`;
        g.fillRect(x, row * ph, len, ph);
        for (let j = 0; j < 9; j++) {
          g.strokeStyle = `rgba(90,55,25,${0.08 + r() * 0.15})`; g.lineWidth = 0.8 + r();
          const y0 = row * ph + 4 + r() * (ph - 8);
          g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + len / 3, y0 + (r() - 0.5) * 6, x + (2 * len) / 3, y0 + (r() - 0.5) * 6, x + len, y0); g.stroke();
        }
        g.fillStyle = "rgba(60,35,15,0.55)"; g.fillRect(x, row * ph, 1.5, ph);
        x += len;
      }
      g.fillStyle = "rgba(60,35,15,0.55)"; g.fillRect(0, row * ph, 512, 1.5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export const TILE_M: Record<Surface, number> = { grass: 2, wood: 1 };
