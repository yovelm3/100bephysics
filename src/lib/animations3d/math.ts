import type { Hold } from "../animations/engine";
import { vehicleBox, type Item, type Scene3D, type V3 } from "./types";

/** Small vector helpers (no three.js, so tests run in node). */
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => { const l = len(a); return l > 1e-12 ? mul(a, 1 / l) : [0, 0, 0]; };

/**
 * Points of a helical spring from `from` to `to`, around a center line that is straight, or bent sideways by `slack`
 * (a quadratic curve in the plane of the axis and z). The number of coils and the radius never change, so stretching
 * changes only the pitch: the wire keeps its thickness. Starts and ends exactly at the two points (short straight leads).
 */
export function helixPoints(from: V3, to: V3, o: { coils: number; radius: number; slack?: number; perCoil?: number; lead?: number; side?: V3 }): V3[] {
  const axis = sub(to, from), L = len(axis);
  if (L < 1e-9) return [from, to];
  const t0 = unit(axis);
  // sideways direction for the bend: `side` without its part along the axis, else in the xy plane, perpendicular to
  // the axis (for a vertical spring: +x)
  let side: V3 = o.side ? sub(o.side, mul(t0, dot(o.side, t0))) : cross(t0, [0, 0, 1]);
  if (len(side) < 1e-6) side = len(cross(t0, [0, 0, 1])) > 1e-6 ? cross(t0, [0, 0, 1]) : [1, 0, 0];
  side = unit(side);
  const lead = Math.min(o.lead ?? 0.06 * L, 0.2 * L);
  const a = add(from, mul(t0, lead)), b = sub(to, mul(t0, lead));
  const ctrl = add(mul(add(a, b), 0.5), mul(side, o.slack ?? 0));
  const center = (u: number): V3 => add(add(mul(a, (1 - u) * (1 - u)), mul(ctrl, 2 * u * (1 - u))), mul(b, u * u));
  const tangent = (u: number): V3 => unit(add(mul(sub(ctrl, a), 2 * (1 - u)), mul(sub(b, ctrl), 2 * u)));
  const n = Math.max(8, Math.round(o.coils * (o.perCoil ?? 24)));
  const pts: V3[] = [from];
  for (let i = 0; i <= n; i++) {
    const u = i / n, c = center(u), tg = tangent(u);
    let nrm = cross(tg, [0, 0, 1]);
    if (len(nrm) < 1e-6) nrm = [1, 0, 0];
    nrm = unit(nrm);
    const bin = unit(cross(tg, nrm));
    // a point on the coil: the radius never changes, only the spacing along the center line (the pitch)
    const phi = 2 * Math.PI * o.coils * u;
    pts.push(add(c, add(mul(nrm, o.radius * Math.cos(phi)), mul(bin, o.radius * Math.sin(phi)))));
  }
  pts.push(to);
  return pts;
}

/**
 * How far the middle control point of a loose spring's bend must be from the straight line, so that the bent center
 * line (a quadratic curve over `chord`) is exactly `length` long. Found by halving the interval.
 */
export function slackFor(chord: number, length: number): number {
  if (chord >= length) return 0;
  const arc = (s: number) => {
    let L = 0, px = 0, py = 0;
    for (let i = 1; i <= 200; i++) {
      const u = i / 200, x = chord * u, y = 2 * s * u * (1 - u);
      L += Math.hypot(x - px, y - py); px = x; py = y;
    }
    return L;
  };
  let lo = 0, hi = length;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (arc(mid) < length) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/**
 * A screen rectangle of a label, and where it would like to be: on the outside of its arrow's tip. `at`: a label
 * already placed, at that center (it stays where it is; only the others move away from it).
 */
export type LabelBox = { id: string; ax: number; ay: number; w: number; h: number; dir: [number, number]; gap?: number; at?: [number, number] };
/** A round obstacle on the screen; `owner` is the label that may touch it (an arrow's own label at its tip). */
export type Obstacle = { x: number; y: number; r: number; owner?: string };

/** Where a label would like to be (its center): just outside its anchor, in its direction. */
/** The distance from a w×h box's center to its edge along the unit direction `d`. */
export const edgeReach = (w: number, h: number, d: [number, number]) =>
  Math.min(Math.abs(d[0]) > 1e-9 ? w / 2 / Math.abs(d[0]) : Infinity, Math.abs(d[1]) > 1e-9 ? h / 2 / Math.abs(d[1]) : Infinity);

export function preferredCenter(b: LabelBox): [number, number] {
  const m = Math.hypot(b.dir[0], b.dir[1]), d: [number, number] = m > 1e-9 ? [b.dir[0] / m, b.dir[1] / m] : [0, -1];
  // from the anchor to the box's edge along the direction, so the label starts right outside the tip
  const g = (b.gap ?? 6) + edgeReach(b.w, b.h, d);
  return [b.ax + d[0] * g, b.ay + d[1] * g];
}

/**
 * Places labels on the screen so they never cover each other or the bodies: each label starts just outside its anchor
 * (an arrow's tip) in the direction of the arrow, then overlapping labels and bodies push it away, step by step.
 * Pinned labels (with `at`) do not move. Returns the center of each label, in pixels.
 * The viewport runs this only when the picture changes (a new part, the student turns the camera, a new label), never
 * on every frame of the playback, so labels ride with their bodies and never jump (skill, Pillar 3).
 */
export function layoutLabels(boxes: LabelBox[], obstacles: Obstacle[] = [], bounds?: { w: number; h: number }, pad = 3): Record<string, [number, number]> {
  const pos = boxes.map((b) => (b.at ? ([...b.at] as [number, number]) : preferredCenter(b)));
  // a push of `amt` along an axis, shared between two labels, or all of it on the one that is free to move
  const push = (i: number, j: number, ax: 0 | 1, amt: number) => {
    const pi = !!boxes[i].at, pj = !!boxes[j].at;
    if (pi && pj) return;
    if (pi) pos[j][ax] -= amt * 2; else if (pj) pos[i][ax] += amt * 2; else { pos[i][ax] += amt; pos[j][ax] -= amt; }
  };
  for (let it = 0; it < 80; it++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const A = boxes[i], B = boxes[j];
        const ox = (A.w + B.w) / 2 + pad - Math.abs(pos[i][0] - pos[j][0]);
        const oy = (A.h + B.h) / 2 + pad - Math.abs(pos[i][1] - pos[j][1]);
        if (ox > 0 && oy > 0) {
          moved = true;
          // push apart along the axis that needs the smaller move
          if (ox < oy) { const s = pos[i][0] < pos[j][0] || (pos[i][0] === pos[j][0] && i < j) ? -1 : 1; push(i, j, 0, (s * ox) / 2); }
          else { const s = pos[i][1] < pos[j][1] || (pos[i][1] === pos[j][1] && i < j) ? -1 : 1; push(i, j, 1, (s * oy) / 2); }
        }
      }
      if (boxes[i].at) continue;
      for (const o of obstacles) {
        const B = boxes[i];
        if (o.owner === B.id) continue;
        // nearest point of the box to the circle's center
        const nx = Math.max(pos[i][0] - B.w / 2, Math.min(o.x, pos[i][0] + B.w / 2));
        const ny = Math.max(pos[i][1] - B.h / 2, Math.min(o.y, pos[i][1] + B.h / 2));
        const dx = nx - o.x, dy = ny - o.y, d = Math.hypot(dx, dy);
        if (d < o.r + pad) {
          moved = true;
          const ux = d > 1e-9 ? dx / d : pos[i][0] - o.x || 1, uy = d > 1e-9 ? dy / d : pos[i][1] - o.y;
          const ul = Math.hypot(ux, uy) || 1;
          pos[i][0] += (ux / ul) * (o.r + pad - d + 0.5); pos[i][1] += (uy / ul) * (o.r + pad - d + 0.5);
        }
      }
      if (bounds) {
        const B = boxes[i];
        pos[i][0] = Math.min(Math.max(pos[i][0], B.w / 2 + 2), bounds.w - B.w / 2 - 2);
        pos[i][1] = Math.min(Math.max(pos[i][1], B.h / 2 + 2), bounds.h - B.h / 2 - 2);
      }
    }
    if (!moved) break;
  }
  return Object.fromEntries(boxes.map((b, i) => [b.id, pos[i]]));
}

// ───────────── playback: the same timing rules as the 2D player ─────────────

export type Playback = { t: number; playing: boolean; passed: number[]; holdLeft: number; holding: number | null };
export type PlayWindow = { start: number; end: number; pace: number; holds: Hold[] };

/** The key moments inside a part's window, in order (as the 2D player keeps them). */
export const windowHolds = (holds: Hold[], start: number, end: number) =>
  holds.filter((h) => h.at > start + 1e-9 && h.at <= end + 1e-9).sort((a, b) => a.at - b.at);

export const startPlayback = (w: PlayWindow): Playback => ({ t: w.start, playing: false, passed: [], holdLeft: 0, holding: null });

/**
 * Advances the clock by `dt` real seconds: story time runs at 1/pace (2.5 times slower in slow motion), stops exactly
 * at every key moment for its hold time, and stops exactly at the end of the part's window.
 */
export function stepPlayback(p: Playback, dt: number, w: PlayWindow, slow = false): Playback {
  if (!p.playing) return p;
  if (p.holdLeft > 0) {
    const left = p.holdLeft - dt;
    return left > 0 ? { ...p, holdLeft: left } : { ...p, holdLeft: 0, holding: null };
  }
  const next = p.t + dt / (w.pace * (slow ? 2.5 : 1));
  const i = w.holds.findIndex((h) => !p.passed.includes(h.at) && h.at > p.t - 1e-12 && h.at <= Math.min(next, w.end));
  if (i >= 0) return { ...p, t: w.holds[i].at, passed: [...p.passed, w.holds[i].at], holdLeft: (w.holds[i].secs ?? 1.4) * (slow ? 1.5 : 1), holding: i };
  if (next >= w.end) return { ...p, t: w.end, playing: false };
  return { ...p, t: next };
}

// ───────────── the camera that follows the whole case ─────────────

/**
 * The points the camera keeps in the picture: every moving body (balls, blocks, people, pulleys) and both ends of
 * every arrow. Lines, springs, labels and the fixed setting (ground, building, track) are not followed.
 */
export function followPoints(items: Item[]): V3[] {
  const out: V3[] = [];
  for (const it of items) {
    if (it.kind === "sphere") for (const s of [-1, 1]) out.push([it.at[0] + s * it.r, it.at[1] + s * it.r, it.at[2]]);
    else if (it.kind === "box") for (const s of [-1, 1]) out.push([it.at[0] + (s * it.size[0]) / 2, it.at[1] + (s * it.size[1]) / 2, it.at[2]]);
    else if (it.kind === "pulley") for (const s of [-1, 1]) out.push([it.at[0] + s * it.r, it.at[1] + s * it.r, it.at[2]]);
    else if (it.kind === "vehicle") {
      const [L, H] = vehicleBox(it.look, it.len), flame = it.look === "rocket" && it.flame ? 0.35 * it.len : 0;
      const c = Math.cos(it.tilt ?? 0), sn = Math.sin(it.tilt ?? 0);
      if (it.yaw !== undefined) for (const s of [-1, 1]) out.push([it.at[0] + (s * L * Math.cos(it.yaw)) / 2, it.at[1], it.at[2] - (s * L * Math.sin(it.yaw)) / 2]);
      else for (const s of [-1, 1]) for (const y of [-flame, H]) { const x = (s * L) / 2; out.push([it.at[0] + x * c - y * sn, it.at[1] + x * sn + y * c, it.at[2]]); }
    }
    // a rotor's wall and a fan: their outline (they turn in place, so they are framed like structures)
    else if (it.kind === "drum") for (const s of [-1, 1]) out.push([it.at[0] + s * it.r, it.at[1] - (it.floorDrop ?? 0), it.at[2]], [it.at[0] + s * it.r, it.at[1] + it.h, it.at[2]]);
    else if (it.kind === "disc") for (const s of [-1, 1]) out.push([it.at[0] + s * it.r, it.at[1], it.at[2]], [it.at[0] + s * it.r, it.at[1] - it.h, it.at[2]], [it.at[0], it.at[1], it.at[2] + s * it.r]);
    else if (it.kind === "cone") for (const s of [-1, 1]) out.push(it.at, [it.at[0] + s * it.r, it.at[1] + it.h, it.at[2]]);
    else if (it.kind === "fan") for (const s of [-1, 1]) out.push([it.at[0] + s * it.r * 0.6, it.at[1] + s * it.r * 1.2, it.at[2]], [it.at[0], it.standY, it.at[2]]);
    else if (it.kind === "canopy") for (const sx of [-1, 1]) out.push([it.at[0] + sx * it.r, it.at[1] + 2.9 * it.r, it.at[2]], [it.at[0], it.at[1], it.at[2]]);
    else if (it.kind === "actor") out.push([it.at[0], it.at[1] - it.height, it.at[2]], [it.at[0], it.at[1] + it.height, it.at[2]]);
    // arrows of forces and motion; the fixed "+" direction marks are not followed
    else if (it.kind === "arrow" && it.tone !== "text" && len(it.vec) > 1e-12) out.push(it.from, add(it.from, it.vec));
  }
  return out;
}

/**
 * The points the fixed picture holds: the moving bodies and arrows (as above) and the structures of the setting
 * (buildings, beams, towers, tracks, pulleys, an orbit and its planet). The ground and the labels are not held.
 */
export function structurePoints(items: Item[]): V3[] {
  const out = followPoints(items);
  for (const it of items) {
    if (it.kind === "tower") for (const s of [-1, 1]) out.push([it.at[0] + (s * it.w) / 2, it.at[1], it.at[2]], [it.at[0] + (s * it.w) / 2, it.at[1] + it.top, it.at[2]]);
    else if (it.kind === "track") out.push(...it.pts);
    else if (it.kind === "pin") out.push(it.at, [it.at[0], it.at[1] + it.h, it.at[2]]);
    // an orbit (a ring) and the planet: their edge all around, in their plane
    else if (it.kind === "ring") for (let i = 0; i < 16; i++) { const u = (i / 16) * 2 * Math.PI, c = Math.cos(u) * it.r, s = Math.sin(u) * it.r; out.push(it.normal === "y" ? [it.center[0] + c, it.center[1], it.center[2] + s] : it.normal === "x" ? [it.center[0], it.center[1] + c, it.center[2] + s] : [it.center[0] + c, it.center[1] + s, it.center[2]]); }
    else if (it.kind === "roundabout") for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.push([x * it.r1, 0, z * it.r1]);
    else if (it.kind === "planet") { const c = it.at ?? [0, 0, 0]; for (const p of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) out.push([c[0] + p[0] * it.r, c[1] + p[1] * it.r, c[2] + p[2] * it.r]); }
  }
  return out;
}

/** The size of a set of points across (the larger of its width and height), for marks and the key-moment ring. */
export function extentOf(points: V3[]): number {
  if (!points.length) return 0;
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

/**
 * Where the camera looks and how far it stands, seen from direction `dir` (from the target toward the camera), so all
 * the points are in the picture with room around them; the picture is never smaller than `minSpan` across, so the
 * camera does not dive onto a single body.
 */
export function followFit(points: V3[], dir: V3, aspect: number, fovDeg: number, minSpan: number, pad = 1.3): { target: V3; dist: number } | null {
  if (!points.length) return null;
  const d = unit(dir);
  let right = cross([0, 1, 0], d);
  if (len(right) < 1e-9) right = [1, 0, 0];
  right = unit(right);
  const up = unit(cross(d, right));
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of points) {
    const c = [dot(p, right), dot(p, up), dot(p, d)];
    for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i]); hi[i] = Math.max(hi[i], c[i]); }
  }
  const mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const target = add(add(mul(right, mid[0]), mul(up, mid[1])), mul(d, mid[2]));
  const hw = Math.max((hi[0] - lo[0]) / 2, minSpan / 2), hh = Math.max((hi[1] - lo[1]) / 2, minSpan / 2);
  const tan = Math.tan(((fovDeg / 2) * Math.PI) / 180);
  const dist = Math.max(hh / tan, hw / (tan * aspect)) * pad + (hi[2] - lo[2]) / 2;
  return { target, dist };
}

/**
 * How far a level camera may look up (world units) so a low, wide case stands in the lower part of the picture: most of
 * the empty height that is left under it moves above it. Zero when the case already fills the height. The picture's size
 * does not change, and room stays under the case for its marks and names.
 */
export function roomLift(points: V3[], f: { target: V3; dist: number }, fovDeg: number): number {
  const half = f.dist * Math.tan(((fovDeg / 2) * Math.PI) / 180), low = f.target[1] - Math.min(...points.map((p) => p[1]));
  return Math.max(0, 0.62 * half - low);
}

/** Relative luminance of an sRGB color (0–255 channels), as in WCAG. */
export function luminance([r, g, b]: [number, number, number]): number {
  const f = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
/** WCAG contrast ratio between two colors. */
export const contrast = (a: [number, number, number], b: [number, number, number]) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const hue = ([r, g, b]: [number, number, number]) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d === 0) return 0;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};
const rgbOf = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/**
 * The candidates for the positive-direction badge: bright, saturated colors that are not an arrow's color (crimson
 * force, cobalt velocity, teal contact, amber weight, violet acceleration, orange asked) nor a vehicle's paint.
 */
export const AXIS_CANDIDATES = ["#e11d9b", "#be185d", "#a3e635", "#65a30d", "#f0abfc", "#ffffff", "#111827"];
/** The arrows' and paints' colors (light and dark versions): the badge's hue must stay clear of every one of them. */
export const ARROW_HEXES = ["#dc2626", "#ef4444", "#1d4ed8", "#3b82f6", "#0d9488", "#14b8a6", "#d97706", "#f59e0b", "#7c3aed", "#a78bfa", "#ea580c", "#fb923c", "#facc15"];

/**
 * The positive-direction badge's color, chosen per scene from what is behind it (owner, 2026-12-21): a bright color
 * whose hue is far from every arrow's color, with the highest contrast against the background (at least 2.5:1, with a dark outline
 * and a halo, when any candidate reaches it). White and near-black are the last resort. `min`: the contrast a bright color must reach.
 */
export function pickAxisColor(bg: [number, number, number], min = 2.5): string {
  const far = (hex: string) => {
    const c = rgbOf(hex), mx = Math.max(...c), mn = Math.min(...c);
    if (mx - mn < 40) return true; // a grey: no hue to clash with
    const h = hue(c);
    return ARROW_HEXES.every((a) => { const d = Math.abs(hue(rgbOf(a)) - h); return Math.min(d, 360 - d) >= 28; });
  };
  const colored = AXIS_CANDIDATES.filter((c) => far(c) && rgbOf(c).some((v, _, arr) => Math.max(...arr) - Math.min(...arr) >= 40));
  const best = (list: string[]) => list.reduce((p, c) => (contrast(rgbOf(c), bg) > contrast(rgbOf(p), bg) ? c : p));
  const pick = best(colored);
  return contrast(rgbOf(pick), bg) >= min ? pick : best(AXIS_CANDIDATES.filter(far));
}

/** The scene as one part shows it: a part with a world of its own leaves the scene's setting, place and axis behind. */
export function sceneOf(sc: Scene3D, part: number): Scene3D {
  const world = sc.parts?.[part]?.world;
  return world ? { ...sc, world, fx: sc.fx && {}, setting: () => [], axis: undefined } : sc;
}
