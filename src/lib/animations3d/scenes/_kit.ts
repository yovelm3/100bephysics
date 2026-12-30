import type { Hold, Model } from "../../animations/engine";
import { followPoints, len, mul, structurePoints, unit } from "../math";
import type { Graph3, Item, Label3, Legend3, Scene3D, Tone3, V3 } from "../types";

/** Helpers shared by the 3D scenes. A point of the 2D model (meters, y up) is placed at z = 0 in the scene. */

export const at2 = (k: number, x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
export const tex = (s: string, tone?: Tone3): Label3 => ({ tex: s, tone });
export const heb = (s: string, tone?: Tone3): Label3 => ({ heb: s, tone });

/**
 * An arrow in proportion: `phys` is the physical vector (N, m/s or m/s², in the scene's axes), drawn at the scene's
 * scale for that kind, so its length is exactly scale × |phys| and its direction is exact.
 */
export function exact(sc: Pick<Scene3D, "scale">, id: string, from: V3, phys: V3, per: "force" | "vel" | "acc", tone: Tone3, label?: string): Item {
  const s = sc.scale[per] ?? 1;
  return { kind: "arrow", id, from, vec: mul(phys, s), per, mag: len(phys), tone, label: label ? tex(label, tone) : undefined };
}

/** An arrow of an asked quantity: exact direction, fixed length (never the answer), orange when this part asks it. */
export function asked(id: string, from: V3, dir: V3, length: number, label?: string, tone: Tone3 = "ask"): Item {
  return { kind: "arrow", id, from, vec: mul(unit(dir), length), tone, fixed: true, label: label ? tex(label, tone) : undefined };
}

const tops = new WeakMap<Model, Map<string, number>>();
/** The greatest speed of these bodies (keys of the model's state) in the part's window, from the verified model. */
function topSpeed(sc: Scene3D, m: Model, part: number, keys: string[]): number {
  const of = tops.get(m) ?? tops.set(m, new Map()).get(m)!, id = `${sc.id}:${part}:${keys.join()}`;
  let top = of.get(id);
  if (top === undefined) {
    const [a, b] = partWindow(sc, m, part);
    const times = [...Array.from({ length: 121 }, (_, i) => a + ((b - a) * i) / 120), ...Object.values(m.events).filter((e) => e >= a && e <= b).flatMap((e) => [e - 1e-6, e])];
    top = Math.max(...times.flatMap((t) => { const s = m.state(Math.max(a, t)); return keys.map((k) => Math.hypot(s[k].vx, s[k].vy)); }));
    of.set(id, top);
  }
  return top;
}

/**
 * A velocity that grows and shrinks with the body (owner, 2026-12-28: the arrow must get shorter as the body slows down),
 * where the speed itself is asked: `length` at the part's fastest moment and in proportion before and after it. There is
 * no scale and no number, so it gives no value away. Not for a part that asks to compare speeds or to name the kind of
 * motion (there the length would be the answer: `asked`). `keys`: the bodies that share one scale. `floor`: an arrow
 * that would sink into the ground slides back along itself, so its tip ends on the ground (as approved in 2026 q3 ג).
 */
export function moving(sc: Scene3D, m: Model, part: number, keys: string[], id: string, from: V3, v: V3, length: number, o: { label?: string; tone?: Tone3; floor?: number } = {}): Item | null {
  const top = topSpeed(sc, m, part, keys), share = top > 0 ? Math.min(1, len(v) / top) : 0;
  if (share < 0.02) return null;
  const vec = mul(unit(v), length * share), under = o.floor === undefined ? 0 : o.floor - (from[1] + vec[1]);
  const back = under > 0 && vec[1] < 0 ? mul(vec, Math.min(1, under / -vec[1])) : ([0, 0, 0] as V3);
  const tone = o.tone ?? "vel";
  return { kind: "arrow", id, from: [from[0] - back[0], from[1] - back[1], from[2] - back[2]], vec, tone, fixed: true, grows: true, label: o.label ? tex(o.label, tone) : undefined };
}

/**
 * An arrow that starts at the body and never sinks into the ground: near the ground it slides back along itself, so its
 * tip stays on the ground and is always seen (owner, 2026-12-30: a falling ball's arrow leaves the ball, downward).
 */
export function aboveGround(it: Item, floor = 0): Item {
  if (it.kind !== "arrow" || it.vec[1] >= 0) return it;
  const under = floor - (it.from[1] + it.vec[1]);
  if (under <= 0) return it;
  const b = Math.min(1, under / -it.vec[1]);
  return { ...it, from: [it.from[0] - it.vec[0] * b, it.from[1] - it.vec[1] * b, it.from[2] - it.vec[2] * b] };
}

/**
 * The burst of light of a hit at `at`, from the model's own moment `hit`, for about `secs` real seconds (the part's
 * pace), so it is seen however short the hit is. Nothing before the hit, and nothing when it has faded.
 */
export function impact(sc: Scene3D, m: Model, part: number, id: string, at: V3, t: number, hit: number, r: number, secs = 1): Item | null {
  const s = ((t - hit) * playPace(sc, m, part)) / secs;
  return s < -1e-6 || s > 1 ? null : { kind: "impact", id, at, r, s: Math.max(0, s) };
}

/** An arrow that a planet's bulge would hide from above: drawn over it. */
export const over = (a: Item): Item => (a.kind === "arrow" ? { ...a, over: true } : a);

/** What a part asks, in orange, next to a point (offset in screen pixels). */
export const ask = (id: string, at: V3, s: string, offsetPx: [number, number] = [18, -18]): Item => ({ kind: "label", id, at, label: tex(s, "ask"), offsetPx });

/** A dashed trail of a body from the start of the part's window to now (sampled from the model). */
export function trail(id: string, m: Model, key: string, from: number, t: number, map: (x: number, y: number) => V3, n = 80, tone: Tone3 = "line"): Item | null {
  if (t <= from + 1e-9) return null;
  const pts: V3[] = [];
  for (let i = 0; i <= n; i++) { const tt = from + ((t - from) * i) / n, b = m.state(tt)[key]; pts.push(map(b.x, b.y)); }
  return { kind: "line", id, pts, tone, dashed: true };
}

export const partFrom = (sc: Scene3D, m: Model, part: number) => sc.base.parts[part].from?.(m) ?? 0;

/** The time window of a part: the 2D spec's, unless the 3D scene plays longer (`to`), or a single moment (`still`). */
export function partWindow(sc: Scene3D, m: Model, part: number): [number, number] {
  const P3 = sc.parts?.[part];
  if (P3?.still !== undefined) return [P3.still, P3.still];
  return [partFrom(sc, m, part), P3?.to ? P3.to(m) : sc.base.parts[part].to(m)];
}

/** The key moments of a part: the 2D spec's (unless the part plays without stopping) and the scene's own. */
export function partHolds(sc: Scene3D, m: Model, part: number): Hold[] {
  const P3 = sc.parts?.[part];
  if (P3?.still !== undefined) return [];
  return [...(P3?.continuous ? [] : sc.base.parts[part].holds?.(m) ?? []), ...(P3?.holds?.(m) ?? [])];
}

/** The camera of a part, and its pace (real seconds per story second). */
export const partViews = (sc: Scene3D, part: number) => sc.parts?.[part]?.views ?? sc.views;
/**
 * The camera of a part (owner, 2026-12-13): "fit" is the default, a fixed picture that holds the whole case from start to
 * end; "follow" only where the owner asked for it (the smallest picture, in world units); "fixed": the authored views.
 */
export type PartCamera = { mode: "fit" } | { mode: "follow"; min: number } | { mode: "fixed" };
export function partCamera(sc: Scene3D, part: number): PartCamera {
  const P3 = sc.parts?.[part];
  if (P3?.follow) return { mode: "follow", min: P3.follow.min };
  if (P3?.follow === false || P3?.views || sc.follow === false) return { mode: "fixed" };
  if (sc.follow) return { mode: "follow", min: sc.follow.min };
  return { mode: "fit" };
}
/** The smallest picture the following camera keeps for this part, or null when it does not follow. */
export const partFollow = (sc: Scene3D, part: number): number | null => { const c = partCamera(sc, part); return c.mode === "follow" ? c.min : null; };

/**
 * Every point the fixed picture of a part must hold: the structures of the setting, and the bodies and arrows at every
 * moment of the window (the scene's `fitWindow`, else the part's own), sampled finely enough for a smooth motion.
 */
export function fitPoints(sc: Scene3D, m: Model, part: number, n = 60): V3[] {
  const [a, b] = sc.fitWindow?.(m) ?? partWindow(sc, m, part);
  const pts = structurePoints(sc.setting(m).filter((i) => !sc.unframed?.includes(i.id)));
  const steps = b > a ? n : 0;
  for (let i = 0; i <= steps; i++) pts.push(...followPoints(sc.frame(m, steps ? a + ((b - a) * i) / steps : a, part)));
  if (sc.framed?.length) pts.push(...structurePoints(sc.frame(m, a, part).filter((i) => sc.framed!.includes(i.id))));
  // (realistic scenes) a person standing on the ground needs no room under it, so the case is drawn larger
  const ground = sc.fx && sc.setting(m).find((i) => i.kind === "ground");
  // and has a body's width, not a line's: the picture never cuts them in half on a phone
  if (sc.fx) for (const i of sc.frame(m, a, part)) if (i.kind === "actor" && !sc.unframed?.includes(i.id)) for (const s of [-0.17, 0.17]) pts.push([i.at[0] + s * i.height, i.at[1] + i.height / 2, i.at[2]]);
  if (ground) for (const p of pts) p[1] = Math.max(p[1], ground.y);
  return pts;
}

/** The vectors that the "hide the arrows" button hides: forces, velocities, accelerations (in proportion or asked), not axes or marks. */
export const isVector = (it: Item) => it.kind === "arrow" && (it.per !== undefined || it.fixed === true);

/** An orange ring around what this part asks about (a body, or a point of it), `r` in world units. */
export const halo = (id: string, at: V3, r: number): Item => ({ kind: "halo", id, at, r });
/** The scales of a part's arrows in proportion: its own (`Part3.scale`), else the scene's. */
export const partScale = (sc: Scene3D, part: number): Scene3D["scale"] => sc.parts?.[part]?.scale ?? sc.scale;
export const partPace = (sc: Scene3D, part: number) => sc.parts?.[part]?.pace ?? sc.base.parts[part].pace;

/** A graph's time marker means something only when the graph's axis is the time, or the scene says where it stands (`at`). */
export const liveCursor = (g: Graph3) => g.cursor !== false && (!!g.x.at || /^t\b/.test(g.x.label));
/** How long a part plays, in real seconds (owner, 2026-12-28: a short animation was missed, a marker on a graph ran too fast). */
export const PLAY_SECONDS = { min: 5, graph: 8, max: 20 };
/** The pace that is really played: the part's own, slowed (or quickened) evenly so the part is comfortable to watch. */
export function playPace(sc: Scene3D, m: Model, part: number): number {
  const [a, b] = partWindow(sc, m, part), pace = partPace(sc, part), g = sc.parts?.[part]?.panel?.graph;
  if (b - a < 1e-9) return pace;
  return Math.min(PLAY_SECONDS.max, Math.max(g && liveCursor(g) ? PLAY_SECONDS.graph : PLAY_SECONDS.min, (b - a) * pace)) / (b - a);
}
/** A list of arrows only for what is not plain: a velocity alone (always blue, along the motion) needs none (owner, 2026-12-28). */
export const shownLegend = (l: Legend3[] | undefined) => (l && l.some((r) => r.tone !== "vel") ? l : []);

/** A body's name, written large on the body itself (m₁, A, …). */
export const name = (s: string): Label3 => ({ tex: s, tone: "text" });
export const compact = (xs: (Item | null | false | undefined)[]): Item[] => xs.filter(Boolean) as Item[];

/**
 * A straight asphalt road along x (world units), between z0 and z1, with a dashed white center line, solid white edge
 * lines and a gravel shoulder on each side. Set the road's ids in the scene's `unframed` (`roadIds`), so the fixed
 * picture holds the motion, not the asphalt.
 * No flicker (skill, Pillar 3): every flat layer is lifted above the one under it by a margin in proportion to the road's
 * width (never a fixed millimetre), so the ground, the shoulders, the asphalt and the paint never share a plane, on a
 * 50 m road or a 180 km one. With the renderer's logarithmic depth buffer (depth steps about a millionth of the camera's
 * distance, itself some ten road widths) a lift of 0.3 % of the width is a wide margin. The asphalt's top is at
 * `y + lift`; a vehicle standing at `y` sinks by 0.3 % of the road's width, which no one can see.
 */
export function road(id: string, x0: number, x1: number, z0: number, z1: number, y = 0, dash?: number, asphalt: "road" | "asphalt" = "road"): Item[] {
  const W = z1 - z0, lift = W * ROAD_LIFT, th = W * 0.02, zm = (z0 + z1) / 2, sh = W * 0.14, paint = lift * 0.8;
  const slab = (pid: string, top: number, h: number, zc: number, dz: number, look: "road" | "asphalt" | "marking" | "shoulder", xa = x0, xb = x1): Item =>
    ({ kind: "box", id: pid, at: [(xa + xb) / 2, top - h / 2, zc], size: [xb - xa, h, dz], tone: "soft", look });
  const out: Item[] = [
    // the gravel shoulders: just above the ground, a little wider than the road on each side
    slab(`${id}Shoulder0`, y + lift * 0.5, th, z0 - sh / 2 + W * 0.01, sh, "shoulder"),
    slab(`${id}Shoulder1`, y + lift * 0.5, th, z1 + sh / 2 - W * 0.01, sh, "shoulder"),
    // the asphalt
    slab(id, y + lift, th, zm, W, asphalt),
    // the edge lines: solid, a little inside each edge
    slab(`${id}Edge0`, y + lift + paint, paint, z0 + W * 0.05, W * 0.025, "marking"),
    slab(`${id}Edge1`, y + lift + paint, paint, z1 - W * 0.05, W * 0.025, "marking"),
  ];
  const d = dash ?? W * 0.6;
  for (let x = x0 + d / 2, i = 0; x + d < x1; x += 2 * d, i++) out.push(slab(`${id}Dash${i}`, y + lift + paint, paint, zm, W * 0.03, "marking", x, x + d));
  return out;
}
/**
 * A country road through a pine forest (owner, 2026-12-17, from his photo): the road on medium grey asphalt (`road(...,
 * "asphalt")`), white marker posts and a grass verge on the far side, then pines and, far behind, a hazy mountain ridge.
 * Nothing on the near side, so nothing ever stands between the camera and the bodies. All in world units: the road
 * from z0 (far edge) to z1, along x0..x1; `scale` sizes the posts and trees to the scene's enlarged vehicles (the
 * scenery is not data, so its size is a picture choice; it is never framed: list `sceneryIds` in `unframed`).
 */
export function forestRoad(id: string, x0: number, x1: number, z0: number, z1: number, scale: number, dash?: number): Item[] {
  const W = z1 - z0, L = x1 - x0;
  return [
    ...road(id, x0, x1, z0, z1, 0, dash, "asphalt"),
    { kind: "scenery", id: `${id}Posts`, type: "posts", x0, x1, z: z0 - W * 0.32, step: 14 * scale, h: 3.2 * scale },
    { kind: "scenery", id: `${id}Pines`, type: "pines", x0: x0 - L * 0.15, x1: x1 + L * 0.15, z0: z0 - W * 3.2, z1: z0 - W * 1.3, h: 14 * scale },
    { kind: "scenery", id: `${id}Ridge`, type: "mountains", x0: x0 - L * 2, x1: x1 + L * 2, z: z0 - L * 3.5, h: L * 0.55 },
  ];
}
/** Ids of the scenery items (for the scene's `unframed`). */
export const sceneryIds = (items: Item[]) => items.filter((i) => i.kind === "scenery").map((i) => i.id);

/** How high the asphalt's top stands above the ground, as a share of the road's width (see `road`). */
export const ROAD_LIFT = 0.003;

/** What a part asks about a distance: an orange dashed line between two points and its badge ("d = ?"). */
export function measure(id: string, from: V3, to: V3, text: string, offsetPx: [number, number] = [0, -16]): Item[] {
  return [
    { kind: "line", id, pts: [from, to], tone: "ask", dashed: true },
    { kind: "label", id: `${id}L`, at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], label: tex(text, "ask"), offsetPx },
  ];
}

/** Ids of the road pieces made by `road` (for the scene's `unframed`). */
export const roadIds = (items: Item[], id: string) => items.filter((i) => i.id === id || /^(Dash|Edge|Shoulder)\d+$/.test(i.id.slice(id.length)) && i.id.startsWith(id)).map((i) => i.id);

/**
 * Meeting rule (owner, 2026-12-15): a part about a meeting, a catch or a passing shows the equality of the two places
 * (`x_1 = x_2`) at that moment, and this note under the picture points to the method without any algebra.
 */
export const meetNote = (a: string, b: string) =>
  `ברגע של השגה או עקיפה, ${a} ו${b} נמצאים באותו מקום. כדי למצוא את הרגע הזה, משווים בין משוואת המקום של ${a} לבין משוואת המקום של ${b}.`;

/** Graph-sketch rule (owner, 2026-12-15): every part that asks to sketch a graph carries this note under the picture. */
export const SKETCH_NOTE = "בשרטוט הגרף, סמנו על הצירים כל זמן חשוב וכל ערך חשוב.";

/**
 * Only the arrows a part is about (owner, 2026-12-21): `drop[p]` lists the item ids that part `p` leaves out (e.g. the
 * velocity in a part about the acceleration or the forces). Wraps the scene's `frame` once; returns the scene.
 */
export function relevantOnly<S extends { frame: (m: Model, t: number, part: number) => Item[] }>(scene: S, drop: Record<number, string[]>): S {
  const frame = scene.frame;
  scene.frame = (m, t, part) => {
    const ids = drop[part];
    const items = frame(m, t, part);
    return ids?.length ? items.filter((i) => !ids.includes(i.id)) : items;
  };
  return scene;
}

/**
 * A box (or a cart) passing a corner of its track, from the direction `a0` to `a1` (angles, radians), its middle at
 * distance `d` past the corner `C`. It turns over the corner bit by bit, as a real body does, and never snaps to the new
 * angle in one picture (owner, 2026-12-30). In a dip its two bottom edges rest on the two sides; over an edge its bottom
 * face rests on the corner. Returns the middle of the bottom face, the tilt, and the body's middle `size / 2` above it.
 */
export function cornerPose(C: V3, d: number, size: number, a0: number, a1: number): { foot: V3; tilt: number; center: V3; n: V3 } {
  const h = size / 2, on = (s: number, a: number): V3 => [C[0] + s * Math.cos(a), C[1] + s * Math.sin(a), C[2]];
  let tilt = d < 0 ? a0 : a1, foot = on(d, tilt);
  if (Math.abs(d) < h) {
    if (a1 > a0) {
      const p = on(d - h, a0), q = on(d + h, a1);
      tilt = Math.atan2(q[1] - p[1], q[0] - p[0]);
      foot = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, C[2]];
    } else {
      tilt = a0 + ((a1 - a0) * (d + h)) / size;
      foot = on(d, tilt);
    }
  }
  const n: V3 = [-Math.sin(tilt), Math.cos(tilt), 0];
  return { foot, tilt, center: [foot[0] + n[0] * h, foot[1] + n[1] * h, C[2]], n };
}
