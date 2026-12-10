import type { AnimSpec, Hold, Model } from "../animations/engine";

/**
 * The 3D layer of the animated figures (owner's rules, see CLAUDE.md, "הנפשות תלת-ממד").
 * A scene is a pure description: for each moment it returns a list of items (bodies, springs, arrows, labels…).
 * Every position comes from the verified model of the 2D spec (`base.formula()`, checked against the step-by-step
 * simulation in tests), so the 3D picture shows exactly the same physics, the same events and the same part windows.
 * This file has no DOM and no three.js code, so the scenes run in tests.
 */

export type V3 = [number, number, number];

/** Colors come from CSS variables (`--d-*`), so the host page decides them (light and dark). */
export type Tone3 = "body" | "b2" | "ask" | "data" | "force" | "vel" | "acc" | "line" | "soft" | "text" | "runner" | "ground";

/** A label is math (KaTeX, always left to right) or Hebrew (right to left), never both in one string. */
export type Label3 = { tex: string; tone?: Tone3 } | { heb: string; tone?: Tone3 };

export type Item =
  /** A ball (radius in world units). `look`: a steel ball, or a space station drawn about `r` in size, its modules along `dir` (the velocity). */
  | { kind: "sphere"; id: string; at: V3; r: number; tone: Tone3; label?: Label3; look?: "ball" | "station"; dir?: V3 }
  /** A box: center, size, rotation about the z axis (the angle of an incline, radians). */
  | { kind: "box"; id: string; at: V3; size: V3; rotZ?: number; tone: Tone3; label?: Label3; opacity?: number; look?: "crate" | "building" }
  /**
   * A helical spring between two points. The coil count and the wire thickness never change: only the pitch does,
   * so the wire is not stretched or squashed. `slack` bends the center line sideways (a loose spring, in world units).
   */
  | { kind: "spring"; id: string; from: V3; to: V3; coils: number; radius: number; wire: number; tone: Tone3; slack?: number }
  /** A polyline; dashed for trails and markers. */
  | { kind: "line"; id: string; pts: V3[]; tone: Tone3; dashed?: boolean; width?: number }
  /**
   * An arrow from a point; `vec` is in world units. An arrow in proportion has `per` (which scale of the scene) and
   * `mag`, the physical size it stands for (N, m/s, m/s²): its length is exactly scale × mag, in the exact direction.
   * An arrow of a quantity that the question asks has the exact direction and a fixed length (no `per`, no `mag`),
   * so its length never gives the answer away.
   */
  | { kind: "arrow"; id: string; from: V3; vec: V3; tone: Tone3; label?: Label3; per?: "force" | "vel" | "acc"; mag?: number }
  /** A floating label at a point (offset in screen pixels). */
  | { kind: "label"; id: string; at: V3; label: Label3; offsetPx?: [number, number] }
  /** A dimension line with end ticks and a data label (given data only, never a computed value). */
  | { kind: "dim"; id: string; from: V3; to: V3; text: string; tone?: Tone3 }
  /** Ground/floor: a horizontal surface at height y, centered at (x, z). Rough surfaces look matte and grainy. */
  | { kind: "ground"; id: string; y: number; center: [number, number]; size: [number, number]; rough: boolean; grid?: number }
  /** A pulley: a disk in the xy plane, turned by `angle` (it rolls with the string). */
  | { kind: "pulley"; id: string; at: V3; r: number; angle: number }
  /** A track along a curve in the xy plane, `width` deep in z. Smooth tracks are glossy. */
  | { kind: "track"; id: string; pts: V3[]; width: number; smooth: boolean }
  /** A planet with latitude and longitude lines; the equator is in the xz plane. */
  | { kind: "planet"; id: string; r: number; spin: number }
  /** A ring (circle) around a center, in the plane normal to `normal`. */
  | { kind: "ring"; id: string; center: V3; r: number; normal: "x" | "y" | "z"; tone: Tone3; dashed?: boolean }
  /** A simplified person: feet at `at`, facing +x or −x; `reach` is where the hand is (or none). */
  | { kind: "figure"; id: string; at: V3; facing: 1 | -1; reach?: V3; height: number; tone: Tone3 };

export type Item3Kind = Item["kind"];

/**
 * A camera pose: where it looks, the direction from the target to the camera, and how much it must show (world units).
 * The camera's up is always +y (a view from straight above is given with a tiny z in `dir`: then −z is up on screen).
 */
export type View3 = { target: V3; dir: V3; span: [number, number] };

/** One part (סעיף): the window, pace, caption and holds come from the 2D spec; the 3D scene may add holds. */
export type Part3 = { holds?: (m: Model) => Hold[] };

/** The world around the scene: a sky and grass outside, a lab room with a wooden floor, or space with stars. */
export type World3 = "outdoor" | "indoor" | "space";

export type Scene3D = {
  id: string;
  /** The surroundings (default: a plain studio in the page's colors). */
  world?: World3;
  /** The verified 2D spec: its model, its part windows, captions and key moments are used as they are. */
  base: AnimSpec;
  /** World units per meter (one scale for the whole scene). */
  k: number;
  /** World units per newton, per m/s and per m/s² for the arrows that are drawn in proportion. */
  scale: { force?: number; vel?: number; acc?: number };
  /** The classic textbook cross-section ("מבט צד") and the 3D view the scene opens with. */
  views: { flat: View3; persp: View3; flatLabel?: string };
  /** Items that do not change (ground, building, track…). */
  setting: (m: Model) => Item[];
  /** Items at time t of the given part. */
  frame: (m: Model, t: number, part: number) => Item[];
  /** Extra key moments per part (added to the 2D spec's). */
  parts?: Part3[];
  /** Numbers that labels may show beyond the question's own data (e.g. the origin of an axis, "y* = 0"). */
  allowNumbers?: string[];
};
