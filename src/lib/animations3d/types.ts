import type { AnimSpec, Hold, Model } from "../animations/engine";

/**
 * The 3D layer of the animated figures (owner's rules, see CLAUDE.md, "הנפשות תלת-ממד").
 * A scene is a pure description: for each moment it returns a list of items (bodies, springs, arrows, labels…).
 * Every position comes from the verified model of the 2D spec (`base.formula()`, checked against the step-by-step
 * simulation in tests), so the 3D picture shows exactly the same physics, the same events and the same part windows.
 * This file has no DOM and no three.js code, so the scenes run in tests.
 */

export type V3 = [number, number, number];

/**
 * Colors come from CSS variables (`--d-*`), so the host page decides them (light and dark). A mature, high-contrast
 * palette (owner, 2026-12-10): `force` crimson for applied and net forces, `weight` amber for gravity and its components,
 * `contact` teal for normal, tension and spring forces, `vel` cobalt, `acc` violet, `ask` orange (asked arrows are also
 * drawn segmented, so they never look like a known force).
 */
export type Tone3 = "body" | "b2" | "paint" | "paint2" | "ask" | "data" | "force" | "weight" | "contact" | "vel" | "acc" | "line" | "soft" | "text" | "runner" | "ground";

/**
 * A label is math (KaTeX, always left to right) or Hebrew (right to left), never both in one string. A Hebrew label may
 * end with a separate piece of math (`texAfter`), drawn after the words in its own left-to-right span.
 */
/**
 * `onBody`: a body's name written on the body itself (the front face of a box, the side of a vehicle that faces the
 * viewer), not beside it. Latin names and short Hebrew words both work (a wider plate for Hebrew).
 */
export type Label3 = { tex: string; tone?: Tone3; onBody?: OnBody } | { heb: string; texAfter?: string; tone?: Tone3; onBody?: OnBody };
/**
 * `true`: the name is painted on the body, and a vehicle whose plate is too small on the screen shows it beside it instead;
 * `"only"`: painted only, never beside it (the scene names the body elsewhere, e.g. a legend in the body's color).
 */
export type OnBody = boolean | "only";

export type Item =
  /**
   * `over`: a craft in a low orbit about the origin (the planet's radius): drawn over the planet's near bulge, which would
   * hide it from above, but not when it is really behind the planet.
   */
  /** A ball (radius in world units). `look`: a steel ball, or a space station drawn about `r` in size, its modules along `dir` (the velocity). */
  | { kind: "sphere"; id: string; at: V3; r: number; tone: Tone3; label?: Label3; look?: "ball" | "football" | "station" | "shuttle" | "apollo"; dir?: V3; opacity?: number; over?: number }
  /** A box: center, size, rotation about the z axis (the angle of an incline, radians), or about the vertical (`rotY`, a turning arm). */
  | { kind: "box"; id: string; at: V3; size: V3; rotZ?: number; rotY?: number; tone: Tone3; label?: Label3; opacity?: number; look?: "crate" | "building" | "steel" | "wood" | "road" | "asphalt" | "marking" | "shoulder" | "paper" | "water" | "rover" }
  /**
   * A helical spring between two points. The coil count and the wire thickness never change: only the pitch does,
   * so the wire is not stretched or squashed. `slack` bends the center line sideways (a loose spring, in world units),
   * toward `side` when given (e.g. down, so a loose spring sags).
   */
  | { kind: "spring"; id: string; from: V3; to: V3; coils: number; radius: number; wire: number; tone: Tone3; slack?: number; side?: V3 }
  /**
   * A polyline; dashed for trails and markers. `pulse` (a string of width 2 whose tension is asked): it glows and swells
   * smoothly, about once a second, so the student sees at once that the question is about this string.
   */
  /** `faint`: a nearly invisible dashed hint (see-through), e.g. the circle that a circular stretch of track belongs to. */
  | { kind: "line"; id: string; pts: V3[]; tone: Tone3; dashed?: boolean; width?: number; pulse?: boolean; faint?: boolean }
  /**
   * An arrow from a point; `vec` is in world units. An arrow in proportion has `per` (which scale of the scene) and
   * `mag`, the physical size it stands for (N, m/s, m/s²): its length is exactly scale × mag, in the exact direction.
   * An arrow of a quantity that the question asks has the exact direction and a fixed length (no `per`, no `mag`),
   * so its length never gives the answer away. `grows` (owner, 2026-12-28): a velocity whose size is asked still grows and
   * shrinks with the model's speed, relative to the fastest moment of the part, with no scale or number (`moving` in _kit).
   * `over`: drawn over what stands before it (a pull that points into a planet, 2020 q6).
   */
  | { kind: "arrow"; id: string; from: V3; vec: V3; tone: Tone3; label?: Label3; per?: "force" | "vel" | "acc"; mag?: number; fixed?: boolean; grows?: boolean; over?: boolean }
  /** A floating label at a point (offset in screen pixels). */
  | { kind: "label"; id: string; at: V3; label: Label3; offsetPx?: [number, number] }
  /** A dimension line with end ticks and a data label (given data only, never a computed value). */
  | { kind: "dim"; id: string; from: V3; to: V3; text: string; tone?: Tone3 }
  /** Ground/floor: a horizontal surface at height y, centered at (x, z). Rough surfaces look matte and grainy. */
  | { kind: "ground"; id: string; y: number; center: [number, number]; size: [number, number]; rough: boolean; grid?: number; look?: "pitch" }
  /** A pulley: a disk in the xy plane, turned by `angle` (it rolls with the string). */
  | { kind: "pulley"; id: string; at: V3; r: number; angle: number }
  /**
   * A track along a curve in the xy plane, `width` deep in z: a solid deck whose running surface is exactly the curve
   * (bodies rest on it with no gap and no flicker: the deck has thickness below the surface, on the right-hand side of
   * the direction of `pts`). Smooth tracks are glossy; `floorY`: posts down to the floor. `look: "ice"`: a skating
   * track of ice between low white boards (2018 q3), instead of a graphite deck with chrome rails.
   */
  | { kind: "track"; id: string; pts: V3[]; width: number; smooth: boolean; floorY?: number; look?: "ice" }
  /** A steel lattice tower (four legs and cross braces) from the ground up to `top`, `w` wide. */
  | { kind: "tower"; id: string; at: V3; top: number; w: number }
  /**
   * A planet; the equator is in the xz plane. `look`: the real Earth (default) or the grey, cratered Moon; `at`: its
   * center (default the origin).
   */
  | { kind: "planet"; id: string; r: number; spin: number; look?: "earth" | "moon" | "mars" | "uranus" | "star" | "sun"; at?: V3 }
  /**
   * An amusement-park rotor (2019 q3): an upright open cylinder of radius `r` and height `h`, standing on its axle;
   * `at` is the middle of its floor level. The wall is see-through (the person inside is seen from any side), with steel
   * rims and ribs that turn by `angle` (radians, about +y), so the turning shows. `floorDrop`: how far the floor has
   * been lowered under the wall (0: the floor is in place).
   */
  | { kind: "drum"; id: string; at: V3; r: number; h: number; angle: number; floorDrop?: number }
  /**
   * A round flat body lying level (2012 q5, 2010 q3, 2011 q2): `at` is the middle of its top face, `r` its radius, `h` its
   * thickness, turned by `angle` about the vertical (radians, counterclockwise from above). `turntable`: a dark disk with
   * a white mark (so its turning shows) on a steel axle; `coin`; `puck`: a painted disk with a dark rim, in `tone`;
   * `weight`: a steel cylinder.
   */
  | { kind: "disc"; id: string; at: V3; r: number; h: number; look: "turntable" | "coin" | "puck" | "weight"; angle?: number; tone?: Tone3 }
  /** A smooth see-through cone standing on its tip (2010 q2): `at` is the tip, `r` the radius of its open top, `h` its height. */
  | { kind: "cone"; id: string; at: V3; r: number; h: number }
  /**
   * An electric fan on a stand (2019 q4): `at` is the middle of the rotor (the blades' hub), `r` the blades' radius;
   * the wind blows toward `facing` (−1: to −x). `spin`: the blades' angle (radians), so they turn while it blows.
   */
  | { kind: "fan"; id: string; at: V3; r: number; facing: 1 | -1; spin: number; standY: number }
  /** A ring (circle) around a center, in the plane normal to `normal`. */
  | { kind: "ring"; id: string; center: V3; r: number; normal: "x" | "y" | "z"; tone: Tone3; dashed?: boolean }
  /**
   * A character (see `CharacterActor` in the 3D components): feet at `at`, facing +x, −x or +z (toward the viewer of
   * the side view), `height` tall.
   * `pose`: standing, reaching with both hands to `hands` (it crouches when the hands are low), or falling.
   * With `harness` (bungee) `at` is the harness ring at the waist, where the spring is tied, and `lean` turns the body
   * forward about it. `tilt`: turned about z around the feet (radians), as a skier stands square to the slope. `character` picks the actor (default: a realistic person),
   * so a site mascot can later play every role without changing the scenes.
   */
  | { kind: "actor"; id: string; at: V3; facing: 1 | -1 | "z"; yaw?: number; height: number; pose: ActorPose; hands?: [V3, V3]; harness?: boolean; lean?: number; tilt?: number; phase?: number; character?: string; label?: Label3 }
  /**
   * The body (or part of it) that this part asks about: an orange ring around it, drawn over the picture, never smaller
   * than a finger's width on a phone, so the student sees at once what the question is about (it shows no value).
   */
  | { kind: "halo"; id: string; at: V3; r: number }
  /**
   * A fixed point of the story on the ground or on a board (M, N, P, a recorded GPS place): a map pin standing up from
   * `at` (a dark stem `h` tall, a bright head in `tone` with a light rim, a small foot), crisp from any side and on any
   * background. Its name sits in a fixed lane under `at` (never pushed around while the bodies move).
   */
  | { kind: "pin"; id: string; at: V3; h: number; tone: Tone3; label?: Label3 }
  /**
   * A vehicle or animal that moves along the ground (or a rocket that flies straight up). `at` is the model's point: the
   * middle of the base, where the wheels (or feet, or the nozzle) touch, so meetings, stops and heights are the model's.
   * `len` is its drawn length (a rocket: its height); the other sizes follow from it (see `vehicleBox`). On a road of
   * hundreds of meters a real car would be a few pixels on a phone, so scenes draw vehicles larger than life (owner's
   * rule 2) and say so in the scene; the point that moves is still exactly the model's. `facing`: +1 right, −1 left.
   * `flame`: a rocket's engines are on. `tilt`: turned about z around `at` (radians; a cart on an incline). `tone`: the color of its paint (never a force or velocity color).
   * `stride`: how far an animal gets in one full cycle of its legs (world units); without it the legs stand still.
   * `gait`: 0 it stands, 1 it walks (in between at the first and last step).
   * `yaw`: turned about the vertical (radians, counterclockwise from above; a car on a roundabout, 2020 q3); `travel`: the
   * distance driven that its wheels roll by (default: its x).
   */
  | { kind: "vehicle"; id: string; at: V3; len: number; look: VehicleLook; facing?: 1 | -1; tone: Tone3; label?: Label3; flame?: boolean; opacity?: number; tilt?: number; yaw?: number; travel?: number; stride?: number; gait?: number }
  /**
   * A roundabout (2020 q3), flat on y = 0 around the origin: a grass island up to `r0`, a ring of asphalt from `r0` to
   * `r1` with dashed white circles between the lanes (`marks`, their radii), and four roads that lead to it.
   */
  | { kind: "roundabout"; id: string; r0: number; r1: number; marks: number[] }
  /**
   * The moment two bodies hit (owner, 2026-12-30): a burst of light at the point of contact, always facing the viewer.
   * `s` from 0 (the hit) to 1 (gone), `r` its size in world units. It only marks the moment: it never moves a body.
   */
  | { kind: "impact"; id: string; at: V3; r: number; s: number }
  /** Puffs of dust off a rough surface: place, radius and opacity of each, computed by the scene from the model's own past. */
  | { kind: "dust"; id: string; puffs: { at: V3; r: number; a: number }[] }
  /**
   * Scenery behind a road (owner, 2026-12-17, from his photo of a road through a pine forest): never a body, never in the
   * fixed picture's fit (list its id in `unframed`), drawn the same in both themes. `pines`: a forest of simple pines
   * between x0..x1 and z0..z1 (world units), about `h` tall, on the far side of the road only (a tree on the near side
   * would hide the bodies in the front view). `mountains`: a hazy ridge with snow on the peaks along x at depth `z`,
   * about `h` high. `posts`: white roadside marker posts with a dark band, every `step` along x at depth `z`, `h` tall.
   */
  | { kind: "scenery"; id: string; type: "pines"; x0: number; x1: number; z0: number; z1: number; h: number }
  | { kind: "scenery"; id: string; type: "mountains"; x0: number; x1: number; z: number; h: number }
  /** A goal's net: a flat quad of white mesh (corners in order), `cell` world units per square. Never a body, never framed. */
  | { kind: "net"; id: string; corners: [V3, V3, V3, V3]; cell: number }
  /**
   * A parachute (2014 q1): a dome of radius `r` (world units) whose cords meet at `at` (the jumper's shoulders), the dome's
   * rim `2.4 r` above it. `open` from 0 (packed: a narrow bundle) to 1 (fully open). Racing yellow, never an arrow color.
   */
  | { kind: "canopy"; id: string; at: V3; r: number; open: number }
  | { kind: "scenery"; id: string; type: "posts"; x0: number; x1: number; z: number; step: number; h: number };

/**
 * `sportscar` and `policebike` (owner, 2026-12-17, from his inspiration photos): a low, wide, wedge-shaped sports car
 * with big wheels, and a naked police motorcycle (exposed engine, round lamp) with its rider. Strong, plain body colors
 * that always stand out from the road and the scenery (the owner chose this over black bodies).
 */
export type VehicleLook = "car" | "sportscar" | "motorcycle" | "policebike" | "truck" | "cart" | "rocket" | "cat" | "boat" | "drone";

/** The drawn size of a vehicle of length `len` (a rocket: height): [length along x, height, depth along z]. */
export function vehicleBox(look: VehicleLook, len: number): V3 {
  switch (look) {
    case "car": return [len, 0.36 * len, 0.42 * len];
    case "sportscar": return [len, 0.3 * len, 0.46 * len];
    case "policebike": return [len, 0.86 * len, 0.34 * len];
    case "truck": return [len, 0.34 * len, 0.24 * len];
    case "motorcycle": return [len, 0.78 * len, 0.3 * len];
    case "cart": return [len, 0.38 * len, 0.5 * len];
    case "cat": return [len, 0.65 * len, 0.37 * len];
    case "rocket": return [0.16 * len, len, 0.16 * len];
    case "boat": return [len, 0.34 * len, 0.36 * len];
    case "drone": return [len, 0.24 * len, len];
  }
}

/** How far the cat gets in one cycle of its legs, for a cat of length 1: exactly what its planted paws push back (tested). */
export const CAT_STRIDE = 0.3108;

/** `kick`: a footballer's kick, timed by `phase` (seconds since the foot meets the ball). */
export type ActorPose = "stand" | "reach" | "fall" | "kick";

/**
 * Where a bungee harness ties to the spring, in the actor's own units (feet at the origin, facing +x, height 1): just in
 * front of the waist. With a harness `at` is this point, and `lean` turns the whole body about it (radians, forward).
 */
export const ACTOR_WAIST: V3 = [0.1, 0.57, 0];

export type Item3Kind = Item["kind"];

/**
 * A camera pose: where it looks, the direction from the target to the camera, and how much it must show (world units).
 * The camera's up is always +y (a view from straight above is given with a tiny z in `dir`: then −z is up on screen).
 */
export type View3 = { target: V3; dir: V3; span: [number, number] };

/** A row of the side panel: Hebrew words, then math (KaTeX, left to right), then more words; never mixed in one string. */
export type Row3 = { heb?: string; tex?: string; then?: string; table?: Table3 };
/**
 * A data table from the question (owner, 2026-12-21: tables never wrap or break into halves). Each row is one
 * quantity: its name with its unit (KaTeX) and its values. Drawn as one compact table, left to right, on one line per
 * quantity; on a narrow panel it scrolls sideways instead of wrapping.
 */
export type Table3 = { rows: { head: string; cells: (string | number)[] }[] };
/** The side panel of a part: the question's data, and what this part asks. The 3D picture keeps only bodies and arrows. */
/**
 * `graphs`: several small graphs from the question side by side (the option graphs 1 to 4 of a "which graph" part,
 * owner 2026-12-22), with no time cursor. `drawOn`: empty axes for a part that asks to sketch a graph, with only the
 * question's numbers on them: the student's sheet, never the answer (the answer's graph is `Part3.afterGraph`).
 */
/** One of the question's pictures for a choice part, in a 100 × 100 box, y up: dashed guides, dots and one arrow from a point (2026 q3 ב), or several arrows with their own lengths (`arrows`, a force diagram of the question: 2024 q3 א), or a row of dots alone, drawn wide (`wide`, a 100 × 20 strip: the paint traces of 2024 q1 ה). */
export type Pick3 = { title: string; guides?: [number, number, number, number][]; dots?: { at: [number, number]; tex?: string }[]; arrow?: { from: [number, number]; deg: number }; arrows?: { from: [number, number]; to: [number, number] }[]; wide?: boolean };
export type Panel3 = { given: Row3[]; asked: Row3[]; graph?: Graph3; graphs?: Graph3[]; drawOn?: Graph3; picks?: Pick3[]; legend?: Legend3[] };

/**
 * One row of the arrows' legend in the side panel: a short arrow in the tone's color, its name and what it is. Text
 * never moves while a part plays (owner, 2026-12-16), so a vector that rides on a moving body carries no label of its
 * own: it is named here, once.
 */
export type Legend3 = { tone: Tone3; tex: string; heb: string };

/**
 * A graph that the question itself gives (velocity, acceleration…), drawn in the side panel as data, with a thin line
 * at the current moment. Only the question's own graph and the numbers printed on it (`ticks`), never a graph that a
 * part asks the student to draw. `x` is the story time (or `tScale` × story time).
 */
export type Graph3 = {
  /**
   * `at`: where the cursor stands at story time t, for a graph whose x is not the time (e.g. a force against the
   * distance travelled: the body's distance at that moment, from the verified model).
   */
  /** `min`: below zero when the graph has a left half (2020 q5 ה: the displacement); the y axis stands at x = 0. */
  x: { label: string; min?: number; max: number; ticks?: number[]; tScale?: number; at?: (t: number) => number };
  y: { label: string; min: number; max: number; ticks?: number[] };
  /** `dots`: the points alone (measurements), not joined by a line. */
  /** `mark`: a point rides on this line at the current moment; `faint`: the line is there, but this part is not about it. */
  lines: { pts: [number, number][]; tone: Tone3; name?: string; dots?: boolean; mark?: boolean; faint?: boolean }[];
  /** Points or curves that the question names with a letter (2012 q5: A, B, D): plain letters only, `dx`, `dy` in pixels. */
  points?: { at: [number, number]; name: string; dx?: number; dy?: number }[];
  /** A stretch of x that this part is about (e.g. the time of a contact), softly shaded. */
  band?: { from: number; to: number; name: string };
  /** `false`: no line at the current moment (the picture shows two moments at once). */
  cursor?: false;
  /** Hebrew words under the graph (e.g. which graph it is in the question). */
  title?: string;
};

/**
 * One part (סעיף). The window, pace and key moments come from the 2D spec; the 3D scene may:
 * - `caption`: a fresh, plain explanation of the part above the play button (replaces the 2D one);
 * - `still`: the bodies are at rest in this part: a fixed picture at this time (turn and zoom only, no playing);
 * - `continuous`: drop the 2D key moments (the part asks about no single moment, so it plays without stopping); only
 *   this part's own `holds`, if any, are kept;
 * - `to`: a later end than the 2D window (more of the same verified motion, or the "what if" ghosts); `pace`: another pace;
 * - `holds`: extra key moments; `panel`: the side panel; `note`: a reminder under the picture;
 * - `views`: another camera for this part (e.g. a small experiment beside the main scene).
 */
export type Part3 = {
  /** Another world for this part alone (2013 q5: the orbit parts are in space): without the scene's setting and axis. */
  world?: World3;
  holds?: (m: Model) => Hold[];
  /**
   * Other scales for this part's arrows in proportion (still exact: length = scale × size). E.g. a part about equal
   * forces draws the forces large and the velocity small, so the two equal force arrows stand out.
   */
  scale?: Scene3D["scale"];
  caption?: string;
  still?: number;
  continuous?: boolean;
  to?: (m: Model) => number;
  pace?: number;
  panel?: Panel3;
  note?: string;
  /** The word the caption is about (owner, 2026-12-28), e.g. "חיכוך": drawn bold, in the crimson of its arrow. */
  stress?: string;
  views?: Scene3D["views"];
  /**
   * The camera of this part. Default: a fixed picture that holds the whole case (see `Scene3D.follow`).
   * `{ min }`: the camera follows the bodies, only where the owner asked for it (e.g. 2009 ב's zoom on the balls);
   * false: this part keeps its own authored view (`views`, e.g. an experiment set up on its own).
   */
  follow?: false | { min: number };
  /** A short line outside the picture, in small print (e.g. that the animation explains and never gives the answer). */
  fine?: string;
  /**
   * A graph that reinforces the answer of this part, drawn beside the 3D picture and animated (owner, 2026-12-21), only
   * once the student has answered this part correctly (`solved` on the player). Never shown before.
   */
  afterGraph?: Graph3;
  /**
   * A faint dashed outline of the circle that a circular stretch of the track belongs to (owner, 2026-12-21): only the
   * path's own circle (center and radius in world units, in the xy plane), never a ring around a body.
   */
  circle?: { center: V3; r: number };
};

/**
 * The world around the scene: sky and grass outside, a workshop (dark concrete floor), a bright lab (light tiles),
 * space with stars, or a bare planet (a dusty rock plain under a dark sky with stars, e.g. a rocket on another planet). Floors never share the tone of the bodies, pulleys, tracks or springs on them.
 */
export type World3 = "outdoor" | "workshop" | "lab" | "space" | "planet";

/**
 * The realistic look (pilot on Bagrut 2016, 2026-12-28; `src/components/animation3d/realism.ts`). Only surfaces, light
 * and surroundings: never a place, a speed, an arrow or a label. Weaker devices drop the costly parts by themselves.
 */
/** The place an outdoor case happens in; without one: green hills under a cloudy sky. */
export type Place3 = "stadium" | "snow" | "city" | "fair";

export type Fx3 = {
  /** Outdoors: the background tells the question's own story (owner, 2026-12-30). */
  place?: Place3;
  /** A real room around a lab scene: `true`, `"blur"` for a close-up (the wall out of focus), or `"living"` for a living room (2016 q1). */
  room?: true | "blur" | "living";
  /** Faint light in the air from the windows, behind every body. */
  beams?: boolean;
  /** How strongly the polished floor mirrors, 0 to 1 (default 0.6). */
  floorShine?: number;
};

export type Scene3D = {
  id: string;
  /** The realistic look; without it the scene is drawn as before. */
  fx?: Fx3;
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
  /** Where a key moment of the 2D spec (2D model coordinates) is marked in this scene (default: the same x and y). */
  place?: (x: number, y: number) => V3;
  /**
   * The camera (owner, 2026-12-13). Default: a fixed, level, front-facing picture that holds the whole trajectory and
   * every structure from the start to the end (no panning or zooming by itself while it plays; the student may still turn
   * and zoom). It is fitted to the screen's shape, so on a phone the whole case is in the first picture too.
   * `{ min }`: the camera follows every moving body and its arrows, never narrower than `min` (world units), only where
   * the owner approved it (2007 q4). false: the authored views as they are (e.g. a whole orbit seen from above).
   */
  follow?: { min: number } | false;
  /** The story times the fixed picture holds (default: the part's own window), e.g. both balls up to their highest points. */
  fitWindow?: (m: Model) => [number, number];
  /** Ids of items drawn in `frame` (not in the setting) that the fixed picture holds like structures, e.g. a track that changes between parts (2026 q3). */
  framed?: string[];
  /** Setting items that the fixed picture does not need to hold (e.g. an experiment's stand seen only in one part). */
  unframed?: string[];
  /** The positive direction, drawn once in the side margin of the picture (never on every body). */
  axis?: { dir: V3 };
  /** Numbers that labels may show beyond the question's own data (e.g. the origin of an axis, "y* = 0"). */
  allowNumbers?: string[];
  /**
   * Velocity vectors drawn in exact proportion in every part, even the part that asks about the speed (owner,
   * 2026-12-16: a body's velocity vector starts at the body, points along the motion and grows or shrinks with its
   * acceleration). Only where the length cannot give the asked value: no number or scale on the screen, and not a
   * comparison the lengths would settle (2015's trucks stay fixed: ה asks whether the speeds are ever equal).
   */
  growing?: string[];
  /**
   * A motion in a horizontal plane that the question itself draws from above (2026 q5, "במבט מלמעלה"): the camera looks
   * down on the floor, like an orbit seen from above (rule 1), instead of level and from the front.
   */
  plan?: boolean;
};
