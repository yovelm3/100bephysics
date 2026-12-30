---
name: physics-3d-scenes
description: The single authoritative standard for every 3D physics scene in "100 בפיזיקה" (the pilot, batch 1 fixes and the remaining questions of the 198). Use this skill whenever you create, fix, review, test or screenshot anything under src/lib/animations3d/ or src/components/animation3d/, add a question to /demo/3d, write a 3D batch, answer an owner note about a 3D animation, or touch arrows, labels, cameras, apparatus, worlds or colors of a 3D scene, even if the request only says "animation", "הנפשה", "תלת-ממד", "batch 2" or names a question like "2016 ש1 ד".
---

# Physics 3D scenes: the project standard

This skill turns the owner's decisions about 3D animations into one working standard. A 3D scene here is a teaching
tool for a high-school student preparing for the bagrut exam: it must show **what really happens** in the question,
**what this part asks**, and **never the answer**. Everything below follows from those three goals.

**Precedence.** `CLAUDE.md` (the bullet "הנפשות תלת-ממד" and the top rule "הנפשה נגזרת מהמתמטיקה") is the live
decision log and wins over this file. If you find a conflict, follow `CLAUDE.md`, tell the owner, and update this skill
in the same commit. Owner-approved questions (the pilot: 1999 q2, 2009 q1, 2015 q5, 2005 q5, 2007 q4) are frozen:
change them only on the owner's request.

**Owner feedback is the global standard (owner, 2026-12-16).** Every visual or teaching fix the owner asks for on one
question is a rule for ALL remaining questions (of the 198), not a one-off tweak. When you apply such a fix, write it
here as a rule in the same commit, add a test that enforces it for every new batch, and check the next batch against
it before showing it.

**Who you are talking to.** The owner is a physics teacher, not a developer. In chat with him: simple Hebrew, no code,
no HTML tags. Reports for other AIs (`docs/ai-handoff.md`) are in English.

Reference files (read when relevant):
- `references/part-checklist.md` – the per-part checklist to run before calling any scene done. Read it for every new
  scene and every fix.
- `references/code-map.md` – where each building block lives (types, kit helpers, renderer, tests) and the known gaps
  between this standard and today's code. Read it before writing code.

---

## Pillar 1 – Strict mathematical grounding (zero visual faking)

**Why:** students use the animation to build intuition. A peak drawn "by eye" 5 % too high teaches the wrong physics,
and the owner treats that as a bug, not a style choice.

1. **One source of truth.** Every scene is built on the verified 2D spec of the same question (`base`, from
   `src/lib/animations/q/<id>.ts`). Positions, velocities, peaks, meeting points, stopping heights and event times
   come from `base.formula()`, which `verifySpec` already checks against an independent step-by-step simulation.
   Part windows, holds, captions and the story clock come from the 2D spec too (`partWindow`, `partHolds`,
   `stepPlayback`). Never invent a trajectory, a time or a number inside a scene file.
2. **The engine stays pure.** `src/lib/animations/engine.ts` and everything in `src/lib/animations3d/` must not touch
   the DOM, the browser, auth or the database (a test checks the engine). Rendering lives only in
   `src/components/animation3d/`.
3. **One length scale per scene** (`k`, metres → scene units). A visual enlargement of a body (a person, a car, a
   rocket) is allowed only to make it visible on a phone, only when it does not change anything the question states,
   and only when documented in the scene file comment **and** in `CLAUDE.md`. The model's point (usually the body's
   middle, the rocket's nozzle bottom, a person's feet when a height above ground is given) must still sit exactly at
   the model position, and a test must prove it. A height the question gives ("2 m above the ground") must look right:
   the feet stop there, with a dashed measure line from the ground.
4. **Arrow lengths never spoil the answer.**
   - Known or given quantities: `exact(...)` – proportional to the physical value (N, m/s, m/s²) in the exact direction.
   - Quantities the question asks for (in any part): `asked(...)` – exact direction, **fixed length**, drawn dashed,
     with a steady orange `= ?` badge (`ask(...)`). Fixed length is the whole point: a proportional arrow would reveal
     the number.
   - Equilibrium or force-comparison parts may set a per-part `scale` (forces big, velocity small), still exact.
   - **Velocity vectors on moving bodies (strict, owner 2026-12-16, 2002 q1).** A body's velocity is shown by ONE
     vector that starts at the body (just above it for a vehicle), points along the motion and grows or shrinks in
     exact proportion as the body accelerates (`exact`, tone `vel`, listed in `Scene3D.growing`). Never a separate
     arrow that grows upward, sideways or anywhere else to stand for the speed. It stays blue in every part, also where
     the speed is asked: the steady orange `= ?` badge marks what is asked. Fixed length (`asked`) only where the
     length would give the asked number away (2015 q1 ה: the speed ratio), and then the fixed arrow sits in a still
     place, not on the moving body (see Pillar 3.3).
5. **The animation explains and never solves.** No computed value on screen, ever, not even after the student
   answers. A number in a label or in the side panel must appear in the question text (or the scene's documented
   `allowNumbers`); a test enforces this. An answer of one part may be marked only in later parts.
6. **Each part tells its own story.** Do not replay the same animation for every part. Isolate what the part is
   about: the displacement segment (`measure`), the time interval (the window `to`, `holds`), the force (an `exact`
   arrow on the right body, at its point of action), or the mechanism (a flashing rope when tension is asked,
   see-through "both options" copies for a "will it happen?" part). Show **what** to look at, never **which formula**
   to use. Every part gets a different, honest, teen-friendly caption (tested for duplicates).

7. **What turns, turns the model's way (owner, 2026-12-30, 2019 q3).** A drum turns with the person in it, a pulley's rim
   moves with its string, an arm or a vehicle turns with its orbit. Seen from above, a turn by `+θ` about y takes +x toward
   −z. `src/components/animation3d/turning.test.ts` measures it on the drawn objects of every scene.

8. **Feet, corners, planets (owner's audit, 2026-12-30).** A person's feet stay on the floor and never slide
   (`feet.test.ts`). A body passing a corner of its track turns bit by bit with `cornerPose` (`_kit.ts`), never in one
   picture. A planet turns with what stands on it (2021 q6). "In another case" in the question means another start in the
   scene too (2026 q3 ד1 is released from H1, not from A).

## Pillar 2 – Mechanical clarity and lightweight apparatus ("anatomy" mindset)

**Why:** a student who sees how the rope wraps the pulley, how the tape is pulled through the ticker-timer, or where
the spring scale hooks on understands how the force travels through the system.

1. Build apparatus that is **recognisable and structurally right**: a grooved pulley on an axle with the rope in the
   groove; a ticker-timer with paper tape pulled by the cart and dots spaced by the model; a spring scale with hook and
   body; carts with wheels on axles that roll with distance; a rocket with a nozzle and a flame only while the engine
   burns; a real spring (fixed coil count and wire thickness, only the pitch changes, `slackFor` when slack). Later:
   electrical components (wires, a battery, a resistor) with the same honesty.
2. **Model only what functions and is visible.** No hidden internals, no decorative bolts that cost triangles. Prefer
   shared geometries and materials, low segment counts and canvas textures drawn once. The target is smooth playback in
   a mid-range phone browser (WebGL), next to KaTeX labels.
3. **Every force has a visible point of action** on the apparatus (rope attachment, contact face, hook). When a
   body is too low and an arrow would sink into the floor, start it at the body's face, in front of the floor or track.
   The full force diagram belongs to the solution only (owner, 2026-12-28; the raised see-through copy of 2016 q1 ד is
   withdrawn).
4. **People** use the realistic `actor` (the site mascot is cancelled by the owner). Never a halo ring around a person.

## Pillar 3 – 3D rendering quality and anti-artifact rules

**Why:** flicker, jumping text or a toy-like green floor make the scene look broken or childish, and students stop
trusting what they see.

1. **No z-fighting.** Roads, lane markings, tracks, measure lines and ground must never flicker while orbiting, even
   in very long scenes (a 180 km road). Use clean elevation layering (each flat layer lifted by a margin proportional
   to the scene size, not a fixed millimetre) plus real gaps for decals (no `polygonOffset` under the log depth buffer), and a sensible camera
   near/far ratio; enable `logarithmicDepthBuffer` on the renderer if layering alone is not enough. Anything that must
   be seen (axes, measure lines) sits above the ground, never under it.
   **No environment maps (strict, owner 2026-12-16).** Never use `PMREMGenerator`, `RoomEnvironment`, `scene.environment`
   or `envMap`. With `logarithmicDepthBuffer` their blur shaders (SphericalGaussianBlur, PMREMGGXConvolution) fail to
   validate on Windows (ANGLE): `Shader Error 0 - VALIDATE_STATUS false` and `Shader Error 1282` in the console. Metal
   is lit by direct studio lights instead (a warm key from the front and a cool rim from behind in `Viewport3D.tsx`)
   and built with `metallic(color, rough, metal)` in `primitives.ts` (metalness scaled by `SHINE`). The log depth
   buffer stays: the road must never flicker again. A page with any console error is not done (`npm run e2e:3d`).
2. **Mature environments.** No flat neon or "green-screen" greens. Use muted, refined palettes with soft horizon
   blending (fog or a gradient to the sky). Floors, walls and sky never share a color or material with bodies,
   pulleys, tracks or springs. Worlds: `outdoor`, `workshop`, `lab`, `space`, `planet`. Track points (`M`, `N`, `P` …)
   get clear, high-contrast 3D pins or markers, not floating text alone.
   **The background tells the question's own story (owner, 2026-12-30).** Outdoors with `fx`: a real sunny panorama
   chosen from the question's text (`fx.place`: `stadium`, `snow`, `city`, `fair`; none: the green hills he loved), plus
   built decor where it helps (`funfair` behind the rides, `town` around the roundabout). Decor stands still, behind the
   bodies, never in an arrow's color. Arrows have a light rim outdoors; a thin body gets a dark outline; a ball is painted (yellow, the second green) with a dark rim, never grey steel. Add the scene to
   `STORY` in `places.test.ts`. Photos: Poly Haven CC0, credited in `public/ground/CREDITS.md`, under 400 kB.
3. **Text never moves while a part plays (strict, non-negotiable, owner 2026-12-16, 2015 q1).** No label, badge,
   reading or name may drift, jump or shift while the bodies move. Only the 3D bodies, their arrows and painted
   plates move. Concretely:
   - no label on an arrow that rides on a moving body: the vector is unlabeled and named in the side panel's legend
     (`panel.legend`, "החצים": a colored arrow, its symbol and a Hebrew line saying where it is);
   - vehicle names painted on the body only (`onBody: "only"`), never an HTML name that follows the vehicle;
   - `= ?` badges, readings (like 2002 א's `t = 2 s: v_M = 8 m/s`) and equalities at fixed places in the picture;
   - a fixed-length (asked) arrow that must stay readable sits in a still place (2015 q1: on each truck's board row);
   - every new batch adds its scene ids to `STILL_TEXT` in `scenes.test.ts`, which proves every label anchor
     (`labelSpecs`) stays put over the whole part. A meeting equality that shows only around the passing (`MEET_SHOW`)
     appears and disappears in place; it never moves.
   The approved scenes from before this rule (the pilot and the rest of batch 1) still have riding labels; change
   them only on the owner's word.
   **Labels do not jump either.** No frame-by-frame repulsion while playing. Use fixed lanes:
   - body names painted on the body (`onBody: true`: a light plate with a bold dark letter on the front face of crates
     and vehicles; small bodies like a ball keep one fixed side label);
   - track-point labels anchored consistently below or beside the path;
   - vector labels at the arrow tip, in a lane above the bodies.
   Overlap avoidance may run once per part (or when the camera is changed by hand), not every frame.
4. **Bounded label scaling.** Labels must never shrink when the student zooms in. Scale them gently with zoom inside a
   min/max cap so text stays legible on a phone and proportional on a desktop.
5. **Ink on bright worlds.** A world that stays bright on a dark page too (`outdoor`, `lab`) keeps the light-page ink
   (`line`, `text`, `data`) for lines drawn into the 3D scene (`readPalette(el, bright)`), or board lines and measures
   vanish against the sky in dark mode. HTML labels still follow the theme, with their halo.
6. **Colors only from CSS variables** (`var(--d-...)`). Fixed palette (light/dark): crimson for applied and net
   force, cobalt for velocity, teal for normal/tension/spring, amber for weight, violet for acceleration, orange for
   what is asked. Labels: transparent background with a high-contrast halo (`--d-halo`); a colored pill only for
   the asked `= ?`.

## Pillar 4 – Camera, phone and standalone player (B-Master)

**Why:** most students watch on a phone, and the player must later ship to the partner site with no login.

1. **Default camera `fit`:** static, level, from the front (from above for a flat orbit), holding the whole path and
   every structure from the start to the end of the part from the first frame. No automatic pan or zoom; the student
   may still rotate and zoom by hand. It refits on a screen-shape change until touched.
2. **Close-ups and follow cameras only with explicit owner approval** (today: `follow` in 2009 q1 ב and all of
   2007 q4; a per-part `views` like the spring test in 2005 q5 א). If a close-up is approved, the part starts only once
   the body is already in frame. Note: the owner **rejected** a close-up that started late for 2005 q5 ג and chose the
   whole-tower view instead.
3. **Phone first (375 px, 4:5).** Every body and the whole path visible in the first picture. The bottom 64 px stay
   free for the view buttons in every camera mode. Enlarge bodies only per Pillar 1.3.
4. **Every part has the arrows button** ("הסתרת החצים" / "הצגת החצים", the owner's wording; rename only on his
   word). It hides force, velocity and acceleration arrows and their labels (`isVector`); axes, "+" and rings stay.
5. **One positive direction per scene** (`axis` in the margin, a corner arrow for horizontal motion, or one curved
   arrow over a pulley). Never "+" next to every body.
6. **Targeted highlights only.** Orange plus a steady `= ?` badge for what is asked. Extra highlight only when it helps
   to tell things apart (two balls, two crates) or to show a mechanism (flashing rope). Never a ring around a person
   or the only body in the scene, never a ring over a measure line or a ground clearance.
7. **Light and dark.** High contrast in both (`data-theme="dark"`), desktop and phone; side panel on `--d-paper` /
   `--d-label`. A part with bodies at rest is a `still` picture. A part not about a moment is `continuous`.
8. **Standalone.** No auth, no database, no fetch of answers. The scene layer is data in, items out.

## Reusable part patterns (owner, 2026-12-15)

Apply these in every batch, not only where they were first decided.

- **Meeting, catch or passing.** At the moment two bodies are at the same place, show the equality of the places
  (`x_M = x_c`, in orange, not a pill since it is not asked) over the meeting point, and give the part
  `note: meetNote(a, b)` (under the picture: "at that moment both are at the same place; equate the two position
  equations"). No algebra, no time value. When the part asks *how many times* they pass, the equality shows only for a
  moment around each passing (`MEET_SHOW`, with a hold on each passing), never on the part's last frame, so the count
  never stays on the screen (2002 q1 ד, 2008 q1 ד).
- **Graph sketch.** Every part that asks to sketch a graph ("שרטטו גרף") gets `note: SKETCH_NOTE` (mark every critical
  time and value on the axes). Tested: the note appears exactly on the sketch parts (2002 ה, 2016 א, 1988 א).
- **Definition parts with per-second readings (owner, 2002 q1 א only so far).** When a part asks what a constant
  acceleration *means*, the body's own velocity vector grows in exact proportion (Pillar 1.4), with no number on it,
  and a fixed reading at the top of the picture shows the speed at the last whole second (`t = 2 s: v_M = 8 m/s`),
  stepping 0, 4, 8 … over the first few seconds only (`to`, so the fixed picture is close), with holds at the first
  seconds and the numbers listed in `allowNumbers` with a comment. Use it elsewhere only with the owner's word, and
  never when the stepped numbers are another part's answer.
- **Displacement and elapsed time (average-speed parts).** Mark what to look at, not the formula: a `dim` along the
  road for the displacement (`\Delta x`, orange), the records that bound the time interval in orange plus a short
  orange segment (`\Delta t`), next to the asked `\bar v = ?` (2015 q1 ג). Never print the distance or time values that
  give the answer.
- **Places on a track** (`M`, `N`, `P`): `{ kind: "pin" }` at the road's near edge, the name in a fixed lane under the
  foot. Records in a table or board (GPS points) are pins whose foot sits on their row. No dashed guide lines.
- **Names on vehicles:** `label: { tex | heb, onBody: true }` paints the name on a plate on the vehicle's side
  (`VEHICLE_PLATE` per look); when the plate is under 15 px on the screen the HTML name shows instead. A rocket or a
  cart alone in its scene needs no name; an animal keeps a side label.
- **Vehicles and roads (owner, 2026-12-17, from his inspiration photos; sample on 2002 q1, then 2008, 2015, 2016 and
  every new batch).** Take the style, never copy a real model, logo or brand name. Cars: `sportscar` (low, wide wedge,
  glass canopy, rear wing, black sills, big five-spoke alloy wheels). Police motorcycle: `policebike` (naked: exposed
  engine and frame, round lamp, white tank and tail with blue and high-visibility checks, red and blue tail lights, a
  rider in a dark uniform, a high-visibility vest and a white helmet). **Body paint is one strong color that is never
  an arrow's color** (tone `paint`, racing yellow `--d-paint`; the owner chose strong colors over black, which vanished
  on the asphalt and the trees). Roads: `forestRoad(...)` in `_kit.ts`: medium grey asphalt (`asphalt`), white marker
  posts and a grass verge on the far side, pines behind them and a hazy ridge with snow far behind (`scenery` items,
  instanced, listed in `unframed` via `sceneryIds`). **Nothing on the near side of the road**, so nothing stands
  between the camera and the bodies (tested). **Approved for every scene (owner, 2026-12-20):** 2002, 2008, 2015 (trucks:
  a sloped cab, chrome grille and stack, box trailer, alloy wheels), 2016 (the toys are small racing cars) and every new
  batch. Two vehicles that must be told apart: `paint` and `paint2` (racing green `--d-paint2`), never an arrow color;
  a board or graph legend uses the same tones (graph lines in a paint are mixed toward the text color to stay legible).
  A force diagram's see-through copy stays a plain block (a see-through car is a flat smear).
- **Rulers, given measures and space lines (batch 4, 2026-12-22).** A ruler drawn in the scene prints only the numbers
  that do not fall under a pin's name (2018 q5: 10, 20, 30; plain ticks elsewhere), so names and numbers never pile up.
  A given measure (60R, 0.1 m, 2.44 m) is a plain `dim` or a dashed line with a data-tone label, never the orange
  `measure`, which is kept for what is asked. A space scene with two bodies on a line (2017 q8, Earth and Moon) is seen
  from above like an orbit (the camera test requires it). A satellite drawn in a space scene is enlarged (documented)
  and its asked arrows are long enough to read on a phone.
- **Force-diagram parts (batch 2, 2026-12-20).** A part that asks the student to draw the force diagram, or to pick the
  right one from the question's figures, shows no force arrow at all (the arrows would be the answer): 2019 q3 א,
  2018 q2 א, 2018 q3 א. Likewise a part that asks *whether* there is a net force (2019 q6 ב) or about the direction of
  the acceleration (2018 q3 ב1, ב2) draws none: give drawing aids instead (the tangent and the radius at the point).
- **Speeds that are asked anywhere are fixed everywhere (replaced on 2026-12-28, see "Owner rules of 2026-12-28").** If any part asks a speed (or a quantity that a speed gives
  away, like the kinetic energy right after a hit), that body's velocity is a fixed-length arrow in every part
  (2018 q3, 2018 q4, 2019 q6), with the legend saying "the length does not show the size".
- **A part outside the verified model** (air friction in 2018 q1 ה, a not-modelled path GL in 2018 q3 ה): never
  invent the motion. Use a still picture at the moment the model still covers, or draw the unmodelled piece dashed with
  only the question's data on it (L at 36 m).
- **A schematic distance from the question's sketch** (2019 q6 ד–ה, Earth–Moon): the true radii, the distance between
  the centers drawn shorter, documented in the scene and said in a `note` under the picture, only when the question
  gives no number for that distance.
- **Batch 6 rules (2026-12-25).** A scene with `forestRoad` needs a `ground` item under the road, a little below
  y = 0, or the pale background shows under the road. A part outside the model that only has the question's schematic
  sketch (the satellite orbit in 2013 q5, the floor bounce in 2013 q4 ד) is a `still` with a note. An asked orbit radius
  (2014 q5 א1) is an orange ring over the orbit. A true/false statement part gets the badge "היגד N: נכון או לא נכון?",
  with no hint.
- **Batch 7 rules (2026-12-27).** A `still` part frames the same picture as the running parts (a fixed level view
  of the whole path: `views` + `follow: false`), never a close-up of its one moment (2023 q2 ה, ו; 2023 q3 ד; 2023 q5 ג). A bench, gantry or stage that only carries the
  apparatus is listed in `unframed`, so the bodies fill the fixed picture (2023 q1, 2023 q2). Furniture never stands
  between the camera and a body: a track on legs rather than a bench in front of it (2022 q2). A circle on a horizontal
  table (2022 q3) uses a fixed level view from a little above the table top (`follow: false` + `views`, d.y ≤ 0.1), since
  at the top's height the circle hides behind the near edge; its 2D button looks straight down. A force that is the
  answer of an earlier part (the friction of 2022 q3 ג) is drawn in proportion only in the parts after it.
- **Batch 8 rules (2026-12-27).** A long drop that starts at the top of the picture (2020 q1, a lander from 105 m) gets
  a fixed level view with room above the body (`views` + `follow: false` on every part); the fit leaves no margin
  there. A pick's dots (`Pick3.dots[].tex`) are plain letters or digits, never KaTeX commands (they render as text). A
  ball that is thrown and caught or bounces (2022 q5) has its bottom as the model point, like a ball on a floor. A
  collision part whose answer is the speeds after it ends at the hit (`to`), and the next part is a still at the hit.
- **Batch 9 rules (2026-12-29).** An arrow that points into a planet or a moon is drawn over it (`over: true`), or the
  sphere hides it (2020 q6). "Who finishes first?" (2020 q3 ו) is a still of the start with the given speeds, never the
  race itself. A contact of a few milliseconds plays in slow motion around the contact, with the marker on the force
  graph (2020 q4). An apparatus wall or stand is `steel`, never `look: "building"` (it gets house windows). A graph with
  a negative horizontal half uses `x.min`. Vehicles on a curve: `yaw` from the model's velocity, `travel` for the wheels.
- **Batch 10 rules (2026-12-30).** A long rail that only carries small bodies is `unframed`, so the bodies fill the fixed
  picture; places the part is about are held with pins (a line or a label is never held by the fit). A part that
  happens somewhere else (a satellite's orbit after the launch, 2013 q5) sets `Part3.world`: `sceneOf` then drops the
  scene's setting, place and axis. Low boards of an ice track hide a body of real size: use a flat sheet (2014 q2 ב).
  Print on a moving tape (2011 q1) is the only text that travels, because it is part of the body.
- **A graph whose x is not the time** (a force against the distance, 2019 q4): the side graph's cursor uses
  `x.at(t)` from the verified model, never the time.
- **Batch 3 rules (2026-12-22).** A motion in a horizontal plane that the question draws from above (2026 q5) sets
  `plan: true` on the scene and opens from above (tested, y/l > 0.85). Name experiments or cases in the panel in words
  ("הניסוי הראשון"), never with a number the question does not print. When the 2D story holds a body in place after its
  last phase (2025 q4: B after the release), end the 3D part at the moment it asks about (`to`), never show a still body
  with a velocity arrow. "On the verge of moving" means a zero net force: a definition, so 0 may sit in `allowNumbers`.
- **Label stability:** never add per-frame label logic in a scene. The viewport lays labels out once per camera or size
  change and keeps each label's correction while playing, clamped inside the picture; labels scale with zoom within
  0.85 to 1.45. The corner positive-direction badge is an obstacle for the layout, and a label clamped onto the edge
  steps down past the badge and past any other label, so labels anchored above the picture (high lanes) never pile
  up in the corner.

- **Walking animals, ready models and exchanged bodies (owner, 2026-12-28, 2016 q1 and q4).** A body that walks takes
  real steps: the clip's time comes from the distance of the verified model, never from a clock. Measure how far the clip's
  planted paws push back per cycle (`CAT_STRIDE`), use whole cycles between the two rest points and derive the drawn
  length from them, so a paw never slides (`living.test.ts`). It stands where the model is at rest. Ready models come only
  from free sources with a clear license, credited in a `CREDITS.md` beside the files; CC BY also needs a `fine` line under
  the picture. Furniture stays behind the lanes. A body that replaces another gets a different color and its own name with
  the prime (M′). Its shadow fades with it. When a question repeats one motion in all its parts, give every part its own
  story (2016 q4), and check the last frames of each part by eye, not only the first.

## Owner rules of 2026-12-30 (every existing and future scene; `owner-2026-12-30.test.ts`)

- **Falling bodies:** the velocity arrow leaves the ball downward; near the ground it slides back (`aboveGround`) so its
  tip never sinks. A part about the landing stops a little above the ground (`to`), with a note, so the arrow's end shows.
- **Collisions:** `impact(...)` draws a short burst from the model's hit on, never before it. Bodies big enough to see it:
  a fixed close view of the hit (`views` + `follow: false`) when the whole track makes them small.
- **Flashing strings** alternate crimson and near-black, never pale colors.
- **Space:** a soft galaxy behind, craft and moons enlarged (documented), `over` on a craft and its arrows so the planet's
  bulge never hides them, rock and never chrome for moons.

## Owner rules of 2026-12-21 (every existing and future scene)

- **The 3D scene IS the figure.** On the question page a question with a 3D scene never shows the static drawing of the
  original exam: the 3D scene replaces it (and the 2D animation). Build every scene as a rich, faithful picture of the
  story in the question text (its setting, gear and people), so it is what sets this site apart.
- **Lively, brand-feel worlds.** Warm sunlight and a mint-tinted bounce light; the lab has soft mint walls, sunny
  windows, a cream-and-mint tiled floor and oiled-wood benches (`look: "wood"`). Never a flat grey box for furniture.
- **Story fidelity.** Match the setting and gear exactly: 2018 q3 is a skier (owner, 2026-12-30, replacing the figure
  skater) in a light-blue jacket with helmet, goggles, skis and poles (`character: "skater"`, `tilt` along the slope)
  on an ice track (`track` with `look: "ice"`), in the snow.
- **No flicker, ever.** A body never shares a plane with a paper-thin, double-sided surface: tracks are solid decks
  (one-sided running surface exactly on the curve, thickness below it), so a crate resting on a slope never flickers.
  Check every new scene for z-fighting, shadow acne, near/far clipping and jitter while orbiting.
- **Tables never break.** A data table in the side panel is one `table` row (`Row3.table`): one line per quantity, all
  columns, no split halves; it scrolls sideways on a narrow phone instead of wrapping.
- **Positive-direction badge color is chosen per scene** from the pixels really behind it (`pickAxisColor`): a bright
  color whose hue is far from every arrow color, with the best contrast. Never hard-coded.
- **Only the arrows the part is about.** A part shows and names only the vectors that matter to what it asks. A part
  about the acceleration (2018 q3 ב1, ב2) shows no velocity arrow and its legend never names one; a part about forces
  shows the forces; a part about motion may show the velocity.
- **Circle hint.** On a circular stretch of track (2018 q3 ב1, ב2: the dip CG) the part draws a faint, see-through
  dashed outline of that path's own circle (`Part3.circle`: its center and radius). Never a ring around the moving body.
- **Graph after a correct answer.** `Part3.afterGraph`: the graph of the answer (data points, trend line, v–t…), drawn
  beside the 3D picture and animated, only once the part is answered correctly (`solved` on the player). Never before.
- **The caption under the picture is a teaching hint for ages 15–18** (warm, clear Hebrew, "you" in plural): it points
  to the recurring way of thinking (the positive direction, the area under v–t, which force "wins" on an axis, where the
  kinetic energy is largest, reuse an earlier part's result), never the answer or a formula to plug in. Approved
  examples: "שימו לב לכיוון החיובי שסומן. כשגוף נע נגדו, איך זה נראה בגרף מהירות-זמן — מעל הציר או מתחת?";
  "עצרו שנייה לפני שאתם מחשבים: איזה חלק בגרף מהירות-זמן שווה למרחק שהגוף עבר?"; "אל תנחשו את הכיוון של התאוצה —
  תסתכלו מי מהכוחות 'מנצח' במשיכה על הציר הזה."; "טריק קטן לבגרות: לפני שמתחילים נוסחה חדשה, בדקו מה שכבר מצאתם
  בסעיפים הקודמים — כנראה שהתשובה מחכה שם."
- **Full solution beside the animation.** Every 3D player on the question page has a "לפתרון המלא" button that opens
  the part's full solution under it. The solution shows every algebraic step and rounds only the final answer
  (`docs/solution-rules.md`, rules 23–26).

## Owner rules of 2026-12-28 (his review of Bagrut 2016, for every scene; tested in `owner-2026-12-28.test.ts`)

- **Controls above the picture**, play first from the right. Never below it.
- **A comfortable pace:** every moving part plays for 5 to 20 real seconds, at least 8 with a live marker on a graph
  (`playPace`, `PLAY_SECONDS`). A graph's marker shows only when x is the time or `x.at` gives it a meaning (`liveCursor`).
- **A velocity grows and shrinks with the speed, also when it is asked** (`moving`: relative to the part's fastest moment,
  so no number is given away). Fixed length only where the length itself is the answer (compare two speeds, describe
  the motion), and on orbits and collisions.
- **Friction parts:** the friction arrow in crimson, against the motion, and the word bold in the caption (`stress`).
- **A force-diagram part shows no diagram;** it is in the full solution.
- **Less text:** no name over a body anyone recognises; no arrows list when it would hold only velocities (`shownLegend`).
- **An arrow starts at the body's face, in front of the track,** and never enters the track or the ground (`floor`).

## The realistic look (approved by the owner on 2026-12-28 for Bagrut 2016 to 2026)

- Opt in per scene with `fx` (`Fx3` in `types.ts`); the code is `realism.ts`. Do not add `fx` to a scene older than 2016 before the
  owner approves (tested). It may change surfaces, light and surroundings, never a place, a speed, an arrow or a label.
- No image files, no environment map, no post-processing pass. Noise, normal and roughness maps are computed once per
  visit (`keep`); a room's reflection is a formula in the material (`studio`); contact darkness is one soft spot per body.
- The floor's mirror (one half-size extra picture) only on `high`. Vectors, measures and guide lines sit on the
  `NO_MIRROR` layer. Motion blur is rejected: it smears positions the student reads.
- Particles come from the scene (`dust`), computed from the model's own past, only where a rough surface makes them.
- A wide, low case in a room stands low in the picture, under the wall (`roomLift`), never over an empty floor; the
  positive-direction badge keeps one color over the wall and the windows. Before showing an exam, photograph every part
  on desktop and phone and look for bodies too small to recognise (2016 q1, q3, q5 were).
- Rolled out to all of 2017 to 2026 (2026-12-28), and required on every new scene of these years; not on older ones
  (tested). `lab` and `workshop`: `fx: { room: true, beams: true }` and a `ground` item in `setting`. `outdoor`, `space`
  and `planet`: `fx: {}`. The reflections follow the world (`ENVS`); grass, concrete and rock get `ground()` (no tile
  pattern) and never a mirror.
- A track's surface tells the truth about friction: `smooth: false` (a coarse surface) only where the question has
  friction, also when it changes between parts (draw the track in `frame`, listed in `framed`). Add the scene to `ROUGH`
  in `realism-pilot.test.ts`.
- Files that arrive late (a person, the Earth) must call `rm.ready()`, or a still picture stays without them.
- `?fx=off|low|medium|high` holds one quality for comparisons; check phone, dark and `npm run e2e:3d` as always.

## Pillar 5 – Mandatory verification and companion skills

Run this workflow for every new scene and every fix. Stop at the end and show the owner.

1. **Plan from the question text.** Every sentence becomes an event with a time. For each part write down: what is
   asked, what is highlighted, the camera, the caption.
2. **Write the scene** on `base.formula()` with the kit helpers (`references/code-map.md`).
3. **Tests in `src/lib/animations3d/scenes.test.ts`**, a `describe` block per batch: position equals the model at
   sampled moments in every part; meetings, stops and peaks equal the question's values; known arrows proportional,
   asked arrows fixed and dashed; fit camera holds every body, arrow and structure on 4:5 and 4:3; no forbidden halos;
   at most one "+"; an orange ask in every part; panel and graph numbers from the question; unique captions.
4. **Companion skills, invoked explicitly:**
   - `hebrew-rtl-writing` – every Hebrew label, caption and panel line mixed with math, English or numbers (math in
     KaTeX left-to-right, Hebrew right-to-left, never in one string; `texAfter` for a formula after words).
   - `design:design-system` – keep new materials, colors and labels consistent with the `--d-*` tokens and shared
     primitives.
   - `design:design-critique` – review the screenshots for hierarchy, clutter and legibility before reporting.
   - `dataviz` – any graph in the side panel (`panel.graph`): printed ticks only, a time cursor, both themes.
   - `run` – start the dev server (port 3123) and take Playwright screenshots of **every part** in desktop light,
     dark mode and phone 375 px. Look at them; a passing test is not a visual check.
   - `simplify` – after edits to shared files (`types.ts`, `math.ts`, `_kit.ts`, `primitives.ts`, `Viewport3D.tsx`,
     `Player3D.tsx`), to keep the shared components clean.
5. **Gate before commit:** `npm test` and `npm run build` pass (prebuild runs content and animation checks), and
   `npm run e2e:3d -- <ids>` (server on port 3123) reports zero console, page and WebGL errors on every part.
6. **Decisions go through the chief-of-staff skill (owner, 2026-12-17).** Any choice that is put to the owner or that
   changes a standing rule (a new visual rule, an exception, a camera approval, scope of a batch) runs through
   `chief-of-staff:chief-of-staff` first; log it in `docs/decisions/` (see `CLAUDE.md`).
7. **Report:** update `CLAUDE.md` (new rules, enlargements, batch bullet), `docs/ai-handoff.md` (English), a new
   `docs/status-reports/YYYY-MM-DD-NN.md` (simple Hebrew, no code). Commit with the session trailers and push only to
   the active 3D branch (`claude/3d-animations-pilot` today). Never merge to `main` without the owner.
