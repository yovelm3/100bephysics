import type { Hold } from "../animations/engine";
import type { V3 } from "./types";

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

/** A screen rectangle of a label, and where it would like to be: on the outside of its arrow's tip. */
export type LabelBox = { id: string; ax: number; ay: number; w: number; h: number; dir: [number, number]; gap?: number };
/** A round obstacle on the screen; `owner` is the label that may touch it (an arrow's own label at its tip). */
export type Obstacle = { x: number; y: number; r: number; owner?: string };

/**
 * Places labels on the screen so they never cover each other or the bodies: each label starts just outside its anchor
 * (an arrow's tip) in the direction of the arrow, then overlapping labels and bodies push it away, step by step.
 * Returns the center of each label, in pixels.
 */
export function layoutLabels(boxes: LabelBox[], obstacles: Obstacle[] = [], bounds?: { w: number; h: number }, pad = 3): Record<string, [number, number]> {
  const pos = boxes.map((b) => {
    const d = Math.hypot(b.dir[0], b.dir[1]) > 1e-9 ? [b.dir[0] / Math.hypot(b.dir[0], b.dir[1]), b.dir[1] / Math.hypot(b.dir[0], b.dir[1])] : [0, -1];
    // distance from the anchor to the box's edge along the direction, so the label starts right outside the tip
    const reach = Math.min(Math.abs(d[0]) > 1e-9 ? b.w / 2 / Math.abs(d[0]) : Infinity, Math.abs(d[1]) > 1e-9 ? b.h / 2 / Math.abs(d[1]) : Infinity);
    const g = (b.gap ?? 6) + reach;
    return [b.ax + d[0] * g, b.ay + d[1] * g] as [number, number];
  });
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
          if (ox < oy) { const s = pos[i][0] < pos[j][0] || (pos[i][0] === pos[j][0] && i < j) ? -1 : 1; pos[i][0] += (s * ox) / 2; pos[j][0] -= (s * ox) / 2; }
          else { const s = pos[i][1] < pos[j][1] || (pos[i][1] === pos[j][1] && i < j) ? -1 : 1; pos[i][1] += (s * oy) / 2; pos[j][1] -= (s * oy) / 2; }
        }
      }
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
