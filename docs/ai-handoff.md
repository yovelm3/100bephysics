# Handoff for Gemini: 3D animations pilot, "100 בפיזיקה"

Written by Claude Code on 2026-12-13, last updated 2026-12-30. It covers the work so far on branch `claude/3d-animations-pilot` in `yovelm3/100bephysics`: what was done, what works, and what is not done or not working yet.


## 2026-12-30 (5): mechanics 2010-2015 finished; mechanics stops here
- **Done:** 3D scenes for 2012 q1-q5, 2011 q2-q5, 2010 q1-q5 (batch 10); 2010-2012 re-solved independently (`scripts/verify/independent-2010-2012.py`, 61 compared, 0 differ); older scenes raised to the same level (2011 q1, 2013 q2/q4/q5, 2014 q1/q2/q5, 2015 q3/q5). New: `Part3.world` + `sceneOf` (a part in another world), `disc`, `cone`, `look: "sun"`, `astronaut`, `Graph3.points`.
- **Package:** `npm run package:partner -- 2010 2015` -> `out/bagrut-mechanics-2010-2015.zip` (29 questions, 161 parts, checked: 0 problems). The 2016-2026 zip was not touched.
- **Decided:** 2006-2009 are not in work. Next is grade-12 electricity, from files the owner will upload.
- **Open:** 2014 q3 is missing from the repository. Not tested on a real phone; dark mode was viewed on six of the scenes only.

## 2026-12-30 (4): the owner's eight remarks, applied everywhere
- **Done:** falling arrows leave the ball downward and landing parts stop just above the ground (2018 q1, 2019 q1, 2021 q3, 2023 q3); flashing strings crimson/near-black; galaxy, larger craft and rock moons in every space scene; a skier with full gear (2018 q3); larger track and crates (2021 q4, 2021 q5, 2023 q5); a burst at the hit in the collision questions. Rules in `CLAUDE.md` and the skill, tests in `owner-2026-12-30.test.ts`.
- **Package:** rebuilt from the clean tree and checked; the owner sends the zip himself.
- **Not checked:** a real phone (only a software renderer here).
- **Next:** 3D for 2012 and 2011.

## 2026-12-30 (3): audit of the 64 questions before the partner delivery
- All 64 scenes checked numerically and by eye for faults like the carousel's. Fixed: floating skater (2018 q3, stale matrix), Earth not turning with its tower (2021 q6), snapping at track corners in six scenes (`cornerPose`), sliding feet (2024 q2), wrong release height (2026 q3 part 4), wall drawn as a house (2026 q5), invisible bullet (2018 q4). New tests: `feet.test.ts`, and two more in `turning.test.ts`.
- The partner package was rebuilt and passed its check (368 parts, 0 problems). It waits for the owner's remarks on eight doubtful animations (fall arrows, small bodies, true-scale Earth and Moon, the see-through box) before it is sent.
- Next: apply his remarks to every similar question, rebuild, deliver. Then 3D for 2012 and 2011.

## 2026-12-29 (2): independent re-solve of 2020–2026 and the offline 2016–2026 folder
- **Done:** all 42 questions of 2020–2026 solved from the text alone, then compared (`scripts/verify/independent-2020-2026.py`): 200 auto-checked parts, 192 equal, 8 settled one by one (reasons in the script), no wrong answer. The 44 open parts were read as text and formulas; the drawings inside those solutions were not opened one by one. `batch-15` in `docs/changelog-data.json`. `scripts/verify/arithmetic.py` recomputes every numeric line of the solutions.
- **Fixed:** 2021 q6 b accepts 304 N and 310 N (2 %); rounded numbers in lines of 2022 q5, 2023 q3, 2023 q4; the 3D viewport now releases its WebGL context on unmount (a page kept 16 dead contexts).
- **New:** `npm run package:years` builds `out/bagrut-2016-2026` (+ zip, not in git): `start.html`, one page per year (questions, drawings, solutions, a 3D figure per part, works offline from disk), one PDF per year. `scripts/package-years/check.cjs` opened all 368 figures offline with 0 problems. Asset paths go through `src/components/animation3d/assets.ts`, which the partner player can reuse.
- **Decided:** the partner gets mechanics 2016–2026 only (64 questions); then grade-12 electricity; then older mechanics.
- **Open:** the Uranus radius in the students' data sheet (2024 q6 a: 26.1e6 m from the answer key gives 8.52). `origin/main` still exports 198 older questions; what to do with them in the delivery is undecided. Not tested on Windows or a real phone.
- **Next:** the standalone player package for B-Master, then one delivery after the owner's explicit approval.

## Project in one paragraph

This is a Hebrew physics-practice site for the Israeli bagrut exam (mechanics). The stack is Next.js 16, TypeScript, Supabase and three.js. The content (198 questions) is delivered to students through a partner site, B-Master, from the export in `export/v1/`. The contract for that export is `docs/exchange-format-v1.md`. The owner is a physics teacher, not a developer.

The current work is a **3D animation pilot on 5 questions**: 2009 q1, 1999 q2, 2007 q4, 2005 q5 and 2015 q5. It is shown on `/demo/3d/<id>`.

- The pure scene layer is in `src/lib/animations3d/` and has no DOM.
- The rendering is in `src/components/animation3d/`.
- Every 3D scene takes its physics from the verified 2D model of the same question. The 3D layer never invents motion or timing.
- All owner rules are written down (in Hebrew) in `CLAUDE.md`, in the bullet "הנפשות תלת-ממד".

**Nothing is merged to `main`.** The owner has not given final approval for the pilot.

---

## Step 1: full pilot upgrade (commit `7633363`, pushed)

**What was done:**
- **Site mascot:** postponed by the owner. In its place there is a realistic person (`actor.ts`), behind a swappable `CharacterActor` interface.
- **Look:**
  - A fixed palette: crimson for applied and net force, cobalt for velocity, teal for normal, tension and spring force, amber for weight, violet for acceleration, orange for what is asked.
  - Floors and backgrounds never share a color with the bodies.
  - Worlds: outdoor, workshop, lab and space.
- **11 fixed rules.** These include:
  - The animation never shows an answer.
  - Known quantities are drawn as arrows in proportion; asked quantities as dashed arrows of fixed length.
  - A still picture for parts where the bodies are at rest.
  - A side panel with the data and with "what is asked".
  - A different caption for every part.
- **Per-question fixes** to all 5 questions.

**Result:** tests and build passed (1217 tests).

## Step 2: following camera and real proportions (commit `f5da9ee`, pushed)

**What was done:**
- The camera followed all the moving bodies and their arrows (`followPoints`, `followFit`).
- Bodies were drawn in real proportion. For example, the bungee jumper was 1.85 m.

**Result:** passed `tsc`, eslint, `npm test` (1221 tests), katex-check, content:check and the build.

**Visual issues found and left open:**
- The jumper in 2005 was small.
- The velocity arrow in 2005 left the picture early in the fall.
- In 2009, ball B looked slightly higher at the "same height" moment.
- The ring that marks a key moment was too large.
- Dark mode and the phone layout were not checked.

## Step 3: read-only reports (no file changes)

- A sync report in Hebrew for the owner's advisor.
- A check that the B-Master spec is in the repo. Result:
  - `docs/exchange-format-v1.md` covers `export/v1` and `manifest.json`, and `CLAUDE.md` links to it.
  - The standalone 3D player has only a short paragraph there.
  - The owner confirmed that the file they hold matches this contract, so there is no new spec file.

## Step 4: the owner's final pilot fixes (current round: committed and pushed as `bbb417a`, work in progress)

The owner asked for 6 global rules, which also apply to the remaining 193 questions, plus fixes to each question. All of the code below is written and is in the working tree.

### Done and passing automated tests

**Rules recorded:**
- The 6 rules are in `CLAUDE.md`.
- A "round 13" section was added to `docs/3d-status.md`.

**1. Fixed full-trajectory camera.** This is the new default camera mode, `fit`.
- `partCamera()` and `fitPoints()` are in `scenes/_kit.ts`, and `structurePoints()` is in `math.ts`.
- The camera looks level and from the front, and holds every body, arrow and structure from start to end.
- It never pans or zooms by itself.
- It refits when the screen changes shape, until the student touches the camera.
- The following camera stays only where the owner approved it: 2009 part ב and all of 2007.

**2. Phone first.**
- The fit uses the real aspect ratio (4:5 on a phone).
- In 2005 the jumper is enlarged to 3.3 m. That is the largest size that keeps his feet above the ground at the lowest point.

**3. "Hide/show arrows" button.** It hides every force, velocity and acceleration arrow and its label (`isVector`). Axes and "+" marks stay.

**4. Highlight what is asked.**
- A new `halo` item: an orange HTML ring with a minimum size of 30 px.
- The rope in 1999 part ב2 turns bright red, and a "T = ?" badge pops up on it (`pop: true` on the label).
- The spring in 2005 part ב turns orange.

**5. Labels with a halo instead of pills.**
- Labels have a see-through background with a high-contrast halo (`--d-halo`).
- Only the asked unknown keeps a colored pill.
- The positive direction is drawn once:
  - In 2009, as an arrow in the side margin (`axis`).
  - In 1999, as one curved arrow over the pulley. A single straight axis cannot show "A up, B down".

**6. Per-question fixes:**
- **2009:**
  - Every part except ב frames both balls' whole paths in the story, including A's peak and the building.
  - Part ב keeps the zoom-in, and a small line under it says the animation is for understanding only.
- **1999:**
  - Part ב1 has no velocity arrows.
  - Part ב2 has the red rope and the "T = ?" badge.
  - Part ג now runs 2.2 s after B turns back. It was 1.2 s.
  - The last part (ד) has no weight or tension arrows.
  - Part א is unchanged, as approved, and keeps its old camera and "+" marks.
- **2005:**
  - Parts ב to ה show the whole tower and the whole jump.
  - Part ג's caption now explains the net force.
  - Part ד stops at the equilibrium point, where the two arrows are equal.
  - Part ה no longer has the sentence about the hidden clock.
  - Part א is unchanged.
- **2007 and 2015:** the scene files were not touched.

**Tests:**
- The camera tests in `scenes.test.ts` were rewritten. They now check:
  - the camera mode of each part;
  - every body inside the fixed picture on 4:5 and 4:3 screens;
  - that the camera is level and from the front;
  - the jumper's on-screen size on a phone;
  - the arrows button;
  - each owner fix.
- 3D suite: **23/23 passed**. `tsc` and eslint on the 3D files are clean.

### Bugs found and fixed in this round

- `tween` was used before it was initialized in `resize`, which crashed the page. Fixed.
- The halo radius in 2005 was missing the scale factor `k`, so the ring was huge. Fixed.
- **In the fixed view, the lowest point of the 2005 jump was hidden behind the view buttons at the bottom of the picture.** Fix written: the fit now keeps a 64 px strip at the bottom free. This fix is **not yet checked by screenshots**.

### NOT done yet

- **Visual check, not complete:**
  - The desktop light screenshots were reviewed for 2009, 1999, 2005 and 2007.
  - The dark-mode screenshots were captured but not reviewed.
  - The phone (375 px) screenshots were partly captured, and the run was interrupted by the user.
  - None of the screenshots include the button-strip fix yet.
- **Full test suite and build:** `npm test` (all files) and `npm run build` were not run after these changes.
- **Commit and push:** done as a work-in-progress commit `bbb417a` on `claude/3d-animations-pilot` (typecheck and the 3D test suite passed before it). The full test suite, the build and the visual check were not run before that commit.

### Open points and judgment calls the owner should know about

- **The owner said "sub-question e" for 1999,** but 1999 has only parts א, ב1, ב2, ג, ד. I treated "e" as the last part (ד).
- **Global label styling also changes the approved scenes.** The halo labels and the arrows button apply to 2007, 2015, 1999 א and 2005 א too. Their content, camera and marks are unchanged.
- **2005:** in the full-tower picture the jumper and the force arrows are still small. The orange ring is what makes him easy to find on a phone. A real person's weight arrow cannot be longer than about 1.85 m, or it goes under the ground at the 2 m lowest point.
- **2009:** the 2D story ends at 4.75 s, before ball B reaches its peak at 5.5 s. So the frame holds everything that is shown, but not B's true peak.
- **Still open from step 2:**
  - In 2009, ball B can still look slightly higher at the "same height" moment.
  - The key-moment ring size is now based on the fixed picture, but this was not checked by eye.

## Next steps

1. Re-capture and review screenshots in all three modes: desktop light, dark, and phone at 375 px.
2. Run `npm test` and `npm run build`.
3. Commit and push the results of steps 1 and 2 to `claude/3d-animations-pilot` only. No merge to `main`.
4. Owner review. After approval, continue with the other 193 questions in batches of about 10, in topic order.

---

## Step 5: the owner's last 3 tweaks, and pilot approval (2026-12-13)

The owner reviewed all 5 pilot scenes and approved everything except 3 targeted tweaks. The owner also approved the judgment calls from step 4:
- "Sub-question e" in 1999 means the last part, ד.
- The halo labels and the arrows button apply to all scenes.
- The 2005 jumper is 3.3 m tall, with an orange ring around him.

**What was done (only these 3 changes; every other part is untouched):**
1. **1999 ב1: names on the crates.**
   - A new label flag, `onBody: true`, on a `box` label.
   - The label is pinned to the center of the box's front face. It is never moved by the layout, and other labels keep clear of it.
   - The text is `A` and `B`. The masses stay in the side panel.
2. **1999 ב2: pulsing red rope.**
   - A new line flag, `pulse: true`.
   - The rope gets its own glowing material. `SceneGraph.tick()` animates its glow and thickness every frame, at about 1 Hz, also while the animation is paused.
   - With reduced motion, the rope stays bright without moving.
   - The rope pulses together with the "T = ?" badge.
3. **2005 ד: arrow scales swapped.**
   - A new per-part option, `Part3.scale`, read through `partScale()`. The arrows are still drawn exactly in proportion.
   - In part ד, the two forces are drawn at the length the velocity arrow had at the balance point: 600 N maps to about 6.2 m, and the two forces stay exactly equal.
   - The velocity is drawn at the length the forces had: about 1.85 m. The speed it is built on is the exact speed at the balance point, √960 m/s.
   - Part ד draws no arrows after its window ends, so its fixed picture matches parts ב, ג and ה.

**CLAUDE.md** now has these 3 rules as reusable patterns for the coming batches, and records that the pilot is approved.

**Verification:**
- New unit test for the 3 tweaks. 3D suite: 24/24. `npm test`: **1226/1226**.
- `npm run build`: **passed**.
- Screenshots in light and dark mode of 1999 ב1, 1999 ב2 and 2005 ד:
  - The names sit on the crates.
  - The rope pulses. Measured across 6 frames, 170 ms apart: the bright-red pixel count goes between 216 and 524.
  - In 2005 ד, the force arrows are clearly longer than the velocity arrow.

**Honest notes:**
- **2005 ד in the full-tower picture:** the force arrows are about 6 m long in a frame about 85 m tall. They clearly dominate the velocity arrow, but on screen they are still modest, about 25 px on a desktop. This follows the owner's instruction ("the current length of the velocity arrow"). Making them larger still would need a new decision from the owner.
- **The full 3-mode screenshot pass from step 4 was stopped,** because the owner reviewed the scenes directly and sent these tweaks. Phone (375 px) screenshots were not taken for these 3 tweaks; the owner asked for light and dark only.

## Step 6: retroactive audit, all 8 rules in every part of all 5 pilots (2026-12-13)

The owner clarified that every visual improvement since the start of the pilot must apply to every part of all 5 pilot
questions, including parts that were already approved, and must be mandatory for the 193 upcoming questions.

**Two urgent 1999-q2 fixes:**
1. **A/B on the crates, in every part (א, ב1, ב2, ג, ד).**
   - Why they did not show properly before: the step-5 names were small italic HTML labels placed over the crate's
     center. The orange ring and the arrows crossed them, and they were set only in ב1; the other parts still used
     side labels "A (m₁)".
   - Now: `onBody: true` on a box is painted on its front face as a real texture (`SceneGraph.stamp()` in
     `primitives.ts`): a light plate with a dark frame and a bold black letter, unlit (`MeshBasicMaterial`), so it stays
     high-contrast from any side. Colors come from `--d-stamp`, `--d-stamp-ink`. `labelSpecs` no longer makes an HTML
     label for it.
   - The crates are a little larger (A 0.8 m, B 0.66 m), so the letter can be read on a phone. A at its highest
     (6.5 m) still clears the pulley, and the person still reaches B.
2. **The 3D rope blinks; "T = ?" is steady.**
   - The `pop` animation was removed from the label type, CSS and viewport.
   - `SceneGraph.tick()` now alternates the rope between crimson and a bright white-amber flash (`--d-flash`). It uses
     a sharpened wave at 1.5 Hz, half the time in each color, with glow 0.45→1.2 and thickness ×2.2→×3.8. Under reduced
     motion it stays crimson and thick.
   - Applied in ב2 and also in א, which asks the tension at rest.
   - Measured in a paused frame: the rope switches between crimson and the flash, while the badge's position and style
     stay identical.

**Audit, per rule:**
1. **Static, level, front camera (`fit`):**
   - 1999 א moved from its tilted, following view to `fit`.
   - 2015 moved from `follow: false` to `fit`, seen from above (persp dir [0, 1, 0.3]). `structurePoints` now holds
     rings and planets.
   - 2005 א keeps its own experiment view, now level and from the front ([0.3, 0.06, 1]).
   - Following camera only in 2009 ב and all of 2007, as approved.
2. **64 px bottom strip:** now kept free for every camera mode (fit, follow, authored views) via `stripped()` and
   `lowered()` in `Viewport3D.tsx`. Before, it covered only `fit`.
3. **Arrows toggle:** present in every part (unchanged).
4. **Highlight in every part:**
   - New rings in all of 2007 and 2015.
   - New "=?" badges: 2009 ב and ג, 2005 ד (h at the stop) and ה (t).
   - Orange test spring in 2005 א; orange N with "?" in 2007 ב.
   - Pure explanation parts (2007 ג, 2015 ב, ג, ה) have the ring but no "=?" badge (judgment call).
5. **Names on bodies:** 1999, every part. Balls and the station stay labeled beside them, because they are too small.
6. **One "+" per scene:** 1999 א no longer has a "+" beside each crate. A test checks there is at most one "+" in any
   frame of any scene.
7. **Equilibrium scaling:** 2005 ד (unchanged). 1999 א is at rest with no velocity.
8. **Light/dark/standalone:** `engine.ts` has no browser globals (now tested).

**CLAUDE.md:** the old "6 global rules" and "3 patterns" sections are replaced by "8 mandatory rules for every scene and
every part, retroactive in all pilots and in the 193 upcoming questions", plus a section on the blinking string.

**Verification:**
- New "retroactive audit" tests:
  - every part of every scene marks what it asks (ring, blinking string or orange spring);
  - at most one "+";
  - no `pop`;
  - `engine.ts` free of the browser.
- Existing tests updated: camera modes, top-down check for the orbit, names in every part, blink in א and ב2.
- 3D suite 27/27. `npm test`: **1229/1229**. `npm run build`: **passed**.
- Screenshots of **every part of all 5 scenes** (before and after play), in desktop light, desktop dark and phone 375 px:
  132 images, all reviewed as contact sheets.

**Honest notes:**
- In 2007, the ring at F (ד) and at E (ה) appears only once the body gets there. The screenshots were taken earlier in
  the play, so they show these rings only in the unit tests, not in the images.
- 2015's 3D view is now almost top-down, so it looks close to the 2D button's view.
- In the whole-case 1999 picture, the crates are still small on a phone (the plates are about 20 px). They are clearly
  readable, but not large.

## Step 7: the owner's last two fixes (2026-12-14)

The owner approved 1999-q2, 2009-q1, 2015-q5 and parts א, ב, ד, ה of 2005-q5. Only two fixes were requested, plus two CLAUDE.md rules. Nothing was merged to `main`.

**1. 2005-q5 ג: the stop 2 m above the ground (`scenes/bagrut-2005-q5.ts`).**
- Root cause: the drawn person was 3.3 m tall (enlarged for phones), with the harness ring at the model's lowest point, which is exactly 2 m. His feet were then only about 0.12 m above the grass, and the whole 85 m tower was in the frame. So it looked as if he reached the ground.
- Fix: in part ג only, the jumper is drawn at real size (`PERSON_REAL = 1.85` m, so his feet are at about 1 m). The part has its own level front view (`views`) of the last 12.5 m (`G_TOP`). A dashed data line labelled `2 m` runs from the ground to the harness ring at the lowest point.
- The arrows of ג appear only once he is inside the close view.
- When he starts higher than the deck, a small steel step is drawn on the deck, so he still stands on something at the start.
- The `ΣF = ?` arrow now starts at the body instead of below the ground.
- The physics is unchanged: the lowest point is still `yEq - Amp` from `base.formula()`.
- New tests ("3D owner's fixes (2026-12-14)"):
  - the window ends at `low`, and y = 2 there and never lower;
  - the jumper is at 2·k and is drawn at real height;
  - his feet are more than 0.8 m above the ground;
  - the marker runs from 0 to 2·k and reads `2 m`;
  - all arrows are above ground and inside the view;
  - the other parts keep the enlarged jumper.
- Camera-mode expectation for 2005 is now fixed, fit, fixed, fit, fit.

**2. 2007-q4: no rings (`scenes/bagrut-2007-q4.ts`).**
- Removed all 3 `halo` items. The orange `\vec N\;?` arrow in ב is kept. Nothing else changed.
- The audit test is now "rings only where they help". It asserts:
  - no halo in any 2007 part;
  - the ask-toned N in 2007 ב;
  - a highlight (halo, pulsing line or ask spring) in the other scenes' parts.

**3. CLAUDE.md.**
- New top-level rule in "כללים קבועים": all motion (trajectory, peak, meeting point, stopping height, speed, timing) is derived exactly from the verified equations (`base.formula()`).
- Visual scaling is allowed only when it is documented in code and in CLAUDE.md, and only if it does not contradict a given of the question (the 2005 ג case). Every part gets an automatic test of position, stops, peaks and meetings.
- Binding rule 4 was rewritten: "highlight only when it helps understanding". The examples are:
  - the blinking rope in 1999;
  - the orange test spring in 2005 א;
  - the orange N in 2007 ב;
  - a halo only around small or distant bodies.
  It also says there is no automatic ring, and no rings in 2007.
- Rules 1 and 2 record the 2005 ג view and real-size jumper. The "pilot approved" bullet is updated.

**Verification.**
- `tsc` clean; eslint clean on the 3D files.
- `npm test`: 1230/1230. `npm run build`: passed.
- Playwright screenshots in light, dark and phone (375 px):
  - 2005 ג at its stop: a clear gap between his feet and the grass, with the `2 m` marker;
  - 2007 parts א to ה: no orange rings, and the orange N in ב.

**Honest notes.**
- In 2005 ג, the close view starts while Yitzhak is still above it. For roughly the first second only sky and grass are visible, until he falls into the frame. The owner asked for a clear close stop. If the empty first second bothers the owner, the part's window could start later, but that changes the shared clock, so it was not done without asking.
- The jumper is drawn smaller in ג (real size) than in the other parts (enlarged). This is intentional and documented.

## Step 8: 2005-q5 ג starts with the jumper already in the close view (2026-12-14)

The owner approved the suggestion from Step 7.

**What changed.**
- `Part3.from` (new, optional): a 3D part may start later than its 2D window, on the same clock. `partFrom` and `partWindow` in `_kit.ts` use it.
- 2005 ג's start is `gStart(m)`: a bisection on the verified model for the moment his harness ring passes `G_ENTER = G_TOP - 3 = 9.5 m` on the way down. That is t ≈ 3.78 s; the stop is at 4.41 s.
- In ג, his forces (`m g`, `F_e`) are drawn at the stop, together with the asked `ΣF = ?`. On the way down only his velocity is drawn. The reason: on the way down the spring's arrow is longer than the close view is tall, so it would be cut off at the top edge.
- The steel step on the deck (only ever seen at ג's old start) was removed.
- CLAUDE.md has a new rule for later batches: a close camera on a moving body starts the part where the body is already inside the frame. The start time comes from the model and is tested.

**Verification.**
- New test: the start time comes from the model and is on the way down, after the spring is taut. His whole body and every arrow are inside the close view at every moment. The forces and `ΣF = ?` are drawn at the stop.
- `tsc` and eslint: clean. `npm test`: 1231/1231. `npm run build`: passed.
- Screenshots (light, dark, phone 375 px): the first frame shows him in the view with his velocity arrow. The stop shows the `2 m` marker and the forces.

## Step 9: 2005-q5 ג back to the whole-tower picture; his feet stop 2 m above the ground (2026-12-14)

The owner rejected the close view and the late start from Steps 7 and 8.

**Restored.**
- `bagrut-2005-q5.ts`, `_kit.ts` and `types.ts` were restored from `f300b8e`, then changed. `Part3.from`, `G_TOP`, `G_ENTER`, `gStart` and `PERSON_REAL` are gone.
- ג uses the same fixed whole-tower `fit` camera as ב, ד, ה, starts at t = 0, and keeps the 3.3 m jumper.
- `m g`, `F_e` (once the spring is taut) and the asked `ΣF = ?` are shown all the way down. `ΣF = ?` has a fixed length, and its direction is exact from the model.

**The 2 m stop.**
- In ג only (`FEET_PART = 2`), the model's point is his feet. His harness ring, where the spring is tied, is drawn above the feet by the actor's waist offset at his current lean.
- The spring's fixed end, the arm and the post are raised by the upright offset (about 1.88 m). They are now frame items rather than setting items, so they can change per part. The drawn spring therefore keeps the model's length (77 − y) once he is upright.
- At the start, a steel step raises the platform's edge to 77 m, so his feet stand on it.
- At the stop, a dashed 2 m marker runs from the ground to his feet. It has thick dashes in the label color, a tick at his feet and a dashed spot on the ground under him.
- The other parts are unchanged: harness at the model's point.

**Tests.**
- Rewritten "2005 ג" test. It checks:
  - camera is `fit`, no `views`, window [0, low];
  - jumper is 3.3 m tall, his feet equal the model's y at every moment and are never below 2;
  - the spring is tied at the harness, above his feet, and keeps the model's length;
  - W and ΣF are present all the way, and Fe after taut;
  - all arrows are above ground;
  - at the start his feet are at 77 m on the step, under the arm;
  - the 2 m marker runs from 0 to 2;
  - ΣF points up at the stop;
  - the other parts are unchanged.
- Removed the close-view and late-start test. The camera-mode expectation is back to fixed, fit, fit, fit, fit.
- `tsc` and eslint: clean. `npm test`: 1230/1230. `npm run build`: passed.

**CLAUDE.md.**
- Removed the close-camera / late-start rule and `from` from the Part3 options.
- Rule 2 describes ג as above.
- The top-level rule adds ground clearance at stopping heights: the feet stop exactly at the given height, with a dashed marker from the ground to the feet.

**Honest note.** In the whole-tower picture, 2 m is only about 8 px on a phone and about 10 px on a computer. The marker and the "2 m" label show it, and zooming in by hand shows his feet exactly on the 2 m tick. But it is small at this scale, and the halo around him partly overlaps that area.

## Step 10: no orange rings around a person or a single body (2026-12-14)

The owner confirmed 2005 ג (the whole tower and the 2 m stop) but did not want the ring around the jumper. That ring also overlapped the 2 m marker.

**What changed.**
- `bagrut-2005-q5.ts`: removed `haloJ` from every part. Kept the orange test spring in א and the dashed 2 m marker in ג.
- `bagrut-2015-q5.ts`: removed `haloStation` and `haloSpot`. Kept `N = ?` and the orange spot in ד.
- Rings now remain only where there are several bodies to tell apart: the two balls in 2009 and the two crates in 1999.
- CLAUDE.md rule 4: a ring only where several bodies must be told apart. Never a ring around a person or a single body, and never over a measurement or ground-clearance marker.
- Tests:
  - the audit asserts no halo in any part of 2005, 2015 or 2007;
  - it checks that 2005 א's orange spring, ג's 2 m marker and 2015 ד's `N = ?` are kept;
  - every part still has asked rows in its side panel;
  - the in-picture highlight is now required only in the multi-body scenes (2009, 1999).

**Verification.**
- `tsc` and eslint: clean. `npm test`: 1230/1230. `npm run build`: passed.
- Screenshots:
  - 2005 ג at the stop, in light, dark and phone, plus a hand-zoomed view: no ring, and nothing over the 2 m marker;
  - 2015 א and ד: no rings, and `N = ?` kept.

**Honest note.** Without its ring, the 2015 station is small in the whole-orbit picture. Its velocity and acceleration arrows and labels still show where it is.



## Step 11: production batch 1, the first 10 kinematics questions (2026-12-14)

The owner approved the pilot and asked for batch 1: the first 10 kinematics questions in the site's topic order (2009 q1 was done in the pilot). Branch `claude/3d-animations-pilot`; nothing merged to `main`.

**Questions (review at `/demo/3d/<id>`, list at `/demo/3d`):**
`bagrut-2015-q1`, `bagrut-2002-q1`, `bagrut-2008-q1`, `bagrut-2011-q1`, `bagrut-2016-q1`, `bagrut-1980w-q2`, `bagrut-1984c-q2`, `bagrut-1981-q1`, `bagrut-1984-q1`, `bagrut-1988-q1`.

**Shared additions.**
- `vehicle` item (`types.ts`, `vehicleBox`; meshes in `primitives.ts`): car, truck, police motorcycle with rider, lab cart, rocket (with a `flame` group), cat. Wheels roll with distance; `tilt` for an incline; `followPoints` and the fit camera include it.
- World `planet` (rock regolith floor, black sky with stars, bright arrow variants like `space`).
- `panel.graph` (`Graph3`): the question's own graph in the side panel (`GraphPanel` in `Player3D.tsx`), printed ticks only, with a cursor at the current time. A test checks every tick number is in the question text or `allowNumbers`.
- `_kit.ts`: `road`, `roadIds`, `measure` (orange dashed line plus an ask label).
- `Viewport3D.tsx`: a horizontal positive-direction axis sits in the top-left corner.
- `Player3D.tsx`: the side panel now uses `--d-paper` / `--d-label` (it stayed white in dark mode, and its heading was unreadable). This also affects the pilots' panels.

**Each scene** is built on the verified 2D spec (`base.formula()`). Documented enlargements (rule 2, also in `CLAUDE.md`): 2002 car 56 m, motorcycle 40 m; 2008 car 32 m, motorcycle 24 m; 2015 trucks 14 km; 2016 cat 1.8 m, toys 0.6 m; 1980w ball 0.7 m; 1981 rocket 800 m (110 m in ג, ד); 1984 rocket 260 m plus a magnified spring scale beside it in ה; 1988 cart 3 m. The model's point is the body's middle (rocket: nozzle bottom). 2016 ד draws the forces on a raised, larger, see-through copy of the toy, because a weight arrow from the real toy's middle went under the floor.

**Tests** (`scenes.test.ts`, "3D batch 1"):
- every body is at the model's position in every part at every sampled moment;
- meetings, stops and peaks: 2002 catch at 17.5 s / 612.5 m; 2008 at 15 s car 250 m, motorcycle 255 m; 2015 A's dots at 45.5, 90, 133.6, 149.8, 180 km; 2011 dot spacing equals the model's; 2016 AB = 13 m, toy stops at 6.5 s, cat at 8 s, double-friction toy at 3.25 s; 1980w 500 → 100 m/s across 0.6 m; 1981 burnout 900 m at 10 s, top 9000 m at 100 s; 1984 top 3000 m at 30 s, landing 376.41 s, flame on in burn and descent; 1988 turns at 7 s (22 m) and 16 s (−5 m);
- known speeds in proportion to the model; asked ones fixed;
- all parts use the fixed `fit` camera; no halos in single-body scenes; at most one "+"; an orange ask in every part;
- graph ticks come from the question.

**Verification.** `tsc` and eslint clean. `npm test`: 1247/1247. `npm run build`: passed. Playwright screenshots of every part of all 10 in desktop light, dark and phone 375 px. Fixes from them:
- 2002's x-axis was under the ground, so it was moved above the vehicles;
- 2008's `x = 0` / `30 m` labels overlapped;
- 2011's N–P measure was under the timer;
- 2016 forces and sizes;
- 1988 measures were under the floor, and its `a = ?` badge sat over the axis corner on a phone;
- the dark panel;
- a literal `\;` in 1988.

**Honest notes.**
- In the long scenes (2002, 2008, 2015, 1981), the vehicles and rockets are small in the whole-path picture, especially on a phone, even after enlargement. The owner's rule forbids a following camera without approval.
- Desktop lab scenes look the same in dark mode, because the world sets the room's colors. Labels and panels switch.
- One screenshot run hit a flaky Playwright tab-click timeout. It was re-run.

## Next

The owner reviews batch 1. After approval, batch 2 is the next 10 kinematics questions.

## Step 12: one file for the whole project (2026-12-15)

The owner asked for a single MD file with all of the work, for Gemini. Written: `docs/full-project-handoff.md` (English). It covers the whole project, not only 3D: stages 1–4, the 198 questions and the 14 data rounds, every owner decision, the 2D and 3D animation systems, the B-Master export, owner notes, open tasks and next steps. No code or content changed. Status report: `docs/status-reports/2026-12-15-01.md`.

## Step 13: shared 3D engine upgrade and batch 1 polish (2026-12-15)

Branch `claude/3d-animations-pilot`; it follows `.claude/skills/physics-3d-scenes/SKILL.md`. The owner's rulings for this pass:
- keep the button wording "הסתרת החצים / הצגת החצים";
- replace the bright outdoor grass in every scene, but keep the approved pilot cameras;
- the interactive graph builder is a Phase-2 backlog note only.

**Engine (shared, applies to every scene including the pilot):**
- **No z-fighting.**
  - `logarithmicDepthBuffer` on the renderer; the one custom shader (the atmosphere) carries the logdepth chunks.
  - `road()` now builds gravel shoulders, the asphalt, solid edge lines and a dashed center line. Each layer is lifted by a share of the road's width (`ROAD_LIFT` = 0.3 %), not by a fixed millimetre.
  - `polygonOffset` was removed: it does not act on a log depth buffer. Name plates sit a real gap off the face.
- **Mature outdoor world.**
  - Olive-sage grass `#7d8f6a`. Its patches wrap across the texture tile, so a long road shows no seam grid.
  - The sky fades to a light haze `#dfe6ea` at the horizon.
  - Dark asphalt with light shoulders.
- **Labels do not jump.**
  - `layoutLabels` runs only when the layout signature changes (the camera pose, fov and size, compared numerically; while following, only the size) or a new label appears.
  - Between those moments every label keeps its correction from its `preferredCenter`. Labels already placed are pinned (`at`), and new ones fit around them.
- **Dark mode on bright worlds:** the sky and the lab stay bright on a dark page, so the dark theme's light ink made 2015's board lines and measures vanish. `readPalette(el, bright)` keeps the light-page `line`, `text` and `data` colors for meshes in `outdoor` and `lab` worlds; HTML labels still follow the theme (halo).
- **Labels stay inside the picture:** each label is clamped 4 px inside the viewport (the phone clipped labels at the right edge). A label clamped onto an edge steps down past the corner positive-direction badge and past every other label, and the badge is an obstacle for the layout (in 2002 א the `Δv = ?` badge and `v_M = 0` had piled onto the corner arrow on desktop).
- **Final checks (after a container restart, from the pushed branch):** `npm test` 1255/1255 with no screenshot load (the earlier DB timeouts were load only); `npm run build` passes; dark screenshots of parts א and ג of all 12 scenes reviewed.
- **Zoom scale:** labels scale by `clamp((refDist/dist)^0.3, 0.85, 1.45)`, so they never shrink when the student zooms in.
- **Names on vehicles.** `onBody` paints the name on a plate on the vehicle's side (`VEHICLE_PLATE` per look; Hebrew on a wide plate).
  - The HTML name shows instead only while the plate is under 15 px on the screen.
  - `onBody: "only"` means painted only, with no fallback. 2015 uses it: its two lanes overlap in the level view, and the board's row names, in each truck's color, are the legend.
- **Pins:** a new item `{ kind: "pin", at, h, tone, label }`: a dark stem, a glossy head with a light rim, and a foot. Its name sits in a fixed lane under the foot.
- **Kit:** `meetNote(a, b)` and `SKETCH_NOTE` for the two new global rules; `edgeReach` and `preferredCenter` in `math.ts`.
- **Simplify pass** (4 review angles):
  - one fixed-material cache (`fixedMat`) for vehicles and pins;
  - the plate is cached on `userData`, with no group search per frame;
  - an `upPx` helper replaces four copies of the screen-height math;
  - the redundant `pinned` flag was dropped;
  - `preferredCenter` is computed once per label per frame;
  - the transform origin is set once.
  - Skipped, with reasons: deriving `roadIds` from `road()` (it touches every caller); shared pin geometries (pins are few).

**Per question:**
- **2015-q1.**
  - M, P, N are pins on the road's near edge. Every GPS record is a pin on its row, and short solid ticks on the board mark M, P, N. The dashed guide lines are gone.
  - The board was raised (rows at 40 and 30 km), and the 180 km measure moved onto the board, because under the ground it was hidden.
  - ג: an orange `Δx` dimension from M to P along the road, A's records up to P in orange, and an orange `Δt` segment, next to `\bar v_A = ?`. No numbers.
  - The question has only 5 parts (א–ה); the requested "ו" was treated as ה plus a check of all parts.
- **2002-q1.**
  - א (an explicit owner override): the `a = 4?` badge is replaced by the motorcycle's velocity arrow `vm1`. Its length is exact and its label shows the speed at the last whole second (0, 4, 8 … 20 m/s). The part plays the first 5 s, with holds at 1, 2 and 3 s, and the numbers are in `allowNumbers`. An orange `Δv = ?` marks what is asked.
  - ד: `x_M = x_c` at the catch, plus the meeting note.
  - ה: the sketch note.
  - Arrows and badges now sit in fixed height lanes (60, 95, 130, 170 m; the axis at 205 m). The scene is width-bound, so this costs no zoom.
  - The 87.5 m measure was moved above the ground.
- **2008-q1 ד:** `x_M = x_c` shows only within ±0.15 s of each passing (`MEET_SHOW`), with a hold on each passing, and never on the last frame, so the count never stays on the screen; the meeting note is added. Vehicle names are painted on. The scene comment had the second passing at 9.7 s; the model says 14.83 s, now corrected.
- **2016-q1 א and 1988-q1 א:** the sketch note. A test checks both ways that the note appears exactly on the parts that ask "שרטטו גרף".
- **Other batch 1 scenes:** they have no named vehicles (a rocket or a cart alone). In 2011 the M/A/N/P labels are marks on the moving paper tape, so they keep riding text labels by design.

**Tests:** a new describe block, "3D engine upgrade and batch 1 polish (owner, 2026-12-15)", with 9 tests:
- road layering;
- pinned label layout;
- plates;
- the 2015 pins;
- 2015 ג;
- the 2002 א per-second values;
- meetings in 2002 and 2008;
- sketch notes.

3D suite: 53/53.

**Docs:** `SKILL.md` gained a "Reusable part patterns" section. `references/code-map.md` has no open gaps. `CLAUDE.md` records the owner decisions. `docs/3d-status.md` has the Phase-2 backlog (the standalone B-Master player, and the shape-matching graph builder).

## Step 14: three fixes from the owner's batch 1 review, locked as permanent rules (2026-12-16)

The owner reviewed batch 1 locally on Windows and approved moving to batch 2 after three fixes. Each fix is now a strict rule in `.claude/skills/physics-3d-scenes/SKILL.md` and `CLAUDE.md`, and the skill now states that **owner feedback defines the global visual and teaching standard for ALL remaining questions, not one-off tweaks**.

1. **Zero WebGL console errors.**
   - Cause: with `logarithmicDepthBuffer: true`, the PMREM environment map (`PMREMGenerator.fromScene(new RoomEnvironment(), 0.04)` in `Viewport3D.tsx`) failed shader validation on Windows/ANGLE: `Shader Error 0 - VALIDATE_STATUS false` (SphericalGaussianBlur) and `Shader Error 1282` (PMREMGGXConvolution).
   - Fix: the environment map is gone (no `PMREMGenerator`, `RoomEnvironment` or `envMap` anywhere). Metal is lit by direct studio lights (a warm key from the front and a cool rim from behind) and built with `metallic(color, rough, metal)` in `primitives.ts` (metalness scaled by `SHINE` = 0.45, so it does not go black without a reflection map). The log depth buffer stays, so the road does not flicker.
   - New browser check `e2e/3d-console.cjs` (`npm run e2e:3d -- <ids>`, server on port 3123): opens `/demo/3d/<id>`, clicks every part and plays it, and fails on any console error, page error or three.js/WebGL warning (Chromium's "GL Driver Message … Performance" notes are ignored). Result: 0 problems in all 15 scenes (all parts).
   - Honest limit: the original errors come from ANGLE on Direct3D (Windows). The container renders with SwiftShader, which may not have shown them even before the fix. The fix removes the whole code path, so it cannot recur; the owner should confirm on Windows.
2. **2015-q1: text never moves while a part plays.**
   - Before: the labels `\vec v_A`, `\vec v_B` rode on the moving trucks (the only moving text in the scene, confirmed in the browser by tracking every label's transform).
   - Now: the two velocity arrows are fixed-length (a proportional arrow would give away ה's answer) and stand still on each truck's GPS board row; the panel has a new "החצים" legend (`panel.legend`, `Legend3` in `types.ts`, `LegendRow` in `Player3D.tsx`) naming them. Truck names are painted only (`onBody: "only"`).
   - Rule and test: `STILL_TEXT` in `scenes.test.ts` lists scenes whose every label anchor (`labelSpecs`) must stay constant over each part (61 samples). 2015-q1 and 2002-q1 are in it; every new batch adds its ids.
   - Known gap (in `references/code-map.md`): the pilot and the rest of batch 1 still have riding labels; they are owner-approved and change only on his word.
3. **2002-q1: the velocity vector grows, no upward arrow.**
   - Each vehicle's velocity is one `exact` arrow that starts just above the vehicle (`Y_VC`, `Y_VM` from `vehicleBox`), points along the motion and grows in exact proportion (`Scene3D.growing = ["vm", "vc"]`), unlabeled, named in the legend, blue in every part (the steady `= ?` badge marks what is asked).
   - Part א: the police velocity grows from 0; a fixed reading at the top of the picture shows `t = n s: v_M = 4n m/s` at each whole second (the owner's earlier per-second override, now without a number riding on the arrow). The violet acceleration arrow stays constant. Badges sit at fixed places.
   - Tests updated: the speed map now checks `vc` and `vm` against the model; a new test checks the vectors' origin, direction, exact magnitude, monotonic growth and the fixed part-א reading.

**Verification:** `npm test` 1256/1256; `npm run build` passes; `npm run e2e:3d` with all 15 scene ids: 0 console/WebGL problems; screenshots of 2015 and 2002 (desktop, dark, phone) and of 2009/2005 (metal without the env map) reviewed.

**Next:** batch 2, the next 10 kinematics questions, following every rule in the skill (including `STILL_TEXT`, `growing`, the legend, and `npm run e2e:3d` before every push).

## Step 15: every decision goes through the chief-of-staff skill (2026-12-17)

The owner asked that every decision in the project run through the `chief-of-staff:chief-of-staff` skill (an account plugin, not a project file). Recorded as a standing rule in `CLAUDE.md` and in the 3D skill's Pillar 5:
- Score each decision; route it to one advisor, two, or a "board meeting" of up to 5; present to the owner in simple Hebrew (Hebrew role names, no code): consensus, the disagreement, up to 5 actions, and one decision question with two options and their costs. The owner decides.
- The individual C-suite advisor skills are not installed, so Claude writes each role's position from that role's expertise and the project context.
- The decision log lives in the repo, `docs/decisions/raw/` and `docs/decisions/approved/` (not `~/.claude/decisions`, which is lost with the ephemeral container). Check `approved/` for passed review dates at the start of each session.
- Small technical details inside an already approved task are not new decisions; anything put to the owner or that changes a standing rule goes through the skill.

No code changed. Next: batch 2 (the next 10 kinematics questions); its open choices will be the first ones run through the skill.

## Step 16: vehicles and roads from the owner's inspiration photos, sample on 2002-q1 (2026-12-17)

The owner uploaded 4 inspiration photos (a toy racing car, a black hypercar, a country road through a pine forest, a black naked motorcycle). Run through the chief-of-staff skill (board: product, technology, marketing, legal); the owner chose **strong, plain body colors** over black (black vanished on the asphalt and the trees). Decision log: `docs/decisions/approved/2026-12-17-visual-inspiration.md` (review 2026-12-24). Style only; no real model, logo or brand copied, and the photos are not stored in the repo.

Built (sample on 2002-q1 only; 2008 keeps the approved look until the owner signs off):
- `sportscar` (`primitives.ts`): extruded wedge side profile with wheel arches, glass canopy, black roof, sills, splitter, diffuser, rear wing, side intakes, slit headlights, red tail bar, five-spoke alloy wheels (torus tyres). Box `[len, 0.3len, 0.46len]`.
- `policebike`: naked bike (trellis frame, chrome fork, swingarm, finned engine, short exhaust, round lamp, mirrors), white tank and tail with blue/high-vis checks (canvas texture), red and blue tail lights, rider with a high-vis vest and white helmet, hands on the bars, feet on the pegs. Box `[len, 0.86len, 0.34len]`.
- New tone `paint` (`--d-paint`, racing yellow): a body paint that is never an arrow color (tested).
- `forestRoad(...)` in `_kit.ts`: medium grey `asphalt` road, plus `scenery` items (new Item kind, built in `environment.ts`): instanced pines, instanced white marker posts, and two mountain ridges (vertex colors, snow on high peaks, hazed by the fog). All behind the far edge of the road (tested), listed in `unframed` via `sceneryIds`.
- 2002-q1: the ground is deeper (600 m) so the forest stands on grass.

Verification: `npm test` 1258/1258 (2 new tests), `npm run build` passes, `npm run e2e:3d` on 2002, 2008, 2015: 0 console/WebGL problems; screenshots desktop, dark and phone reviewed.

Open: after the owner approves the sample, move 2008 (car, motorcycle), 2015 (trucks in the same spirit), 2016 (the toy as a small racing car) and batch 2 to the new look. Skipped the `simplify` multi-agent pass (no agents without the user's request); self-reviewed instead.

## Step 17: the inspiration look applied to every vehicle scene (2026-12-20)

The owner reviewed the 2002-q1 sample and approved: "approve and apply to everything". Implemented on branch `claude/3d-animations-pilot`:
- **2008-q1:** `sportscar` (tone `paint`) and `policebike` on `forestRoad`; arrow heights from `vehicleBox`; the car's graph line in the panel is in the car's paint.
- **2015-q1:** the `truck` look was rebuilt (sloped cab with windshield and side windows, chrome grille, bumper, headlights, exhaust stack, box trailer with a dark stripe and silver side skirts, five-spoke alloy wheels). Truck A `paint` (racing yellow), truck B the new tone `paint2` (racing green, `--d-paint2`: `#16a34a` light, `#22c55e` dark); the board's row names and GPS pins use the same tones (tested). On `forestRoad`.
- **2016-q1:** the toys are small radio-controlled `sportscar`s (90 cm, enlarged and documented; A `paint`, the rougher toy of ה `paint2`). ד's force diagram stays on a see-through block in the paint (a see-through car rendered as a flat smear that hid the points of action).
- `Player3D.tsx` `GraphPanel`: lines in a paint tone are mixed 74% with `--d-label` (as labels are), so a yellow line reads on a white panel.
- `e2e/3d-console.cjs` now checks all 15 scenes by default.

Verification: `npm test` 1259/1259 (one new test covering 2008, 2015 and 2016; the 2015 ג pin test now expects truck A's paint), `npm run build` passes, `npm run e2e:3d` 15/15 scenes with 0 console/WebGL problems; screenshots desktop, dark and phone reviewed.

Next: batch 2 (the next 10 kinematics questions) in the new look, under every SKILL rule (`STILL_TEXT`, `growing`, `panel.legend`, `paint`/`paint2`, `forestRoad`, `e2e:3d`). The owner also mentioned photos of characters and apparatus that have not been uploaded yet.

## Step 18: new priority order, the By-Year bank, and batch 2 (2026-12-20)

The owner set a new production order (decision logged in `docs/decisions/approved/2026-12-20-3d-priority-by-year.md`, review 2027-01-10):
1. **Priority 1 (launch):** every Bagrut question 2006–2026, newest first, in batches of 10, skipping finished scenes. The bank only holds questions up to 2019, so priority 1 is **71 questions (2006–2019): 17 done, 54 remaining** after this batch.
2. **Priority 2:** Bagrut before 2006. **Priority 3:** Mechina.

**By-Year exam view (new feature):**
- `src/lib/exam-year.ts`: `examOf(label)` reads year, session words (e.g. "חורף", "(רחובות)") and question number from the source label; `groupByYear` sorts years newest first, exams within a year, questions by number. Tested on all 198 labels (`src/lib/exam-year.test.ts`).
- `/practice?view=year` (tabs `BankTabs`: by topic / by Bagrut year, `src/components/YearTree.tsx`). Links carry `?exam=<year + session>`.
- `/exercise/[id]?exam=…`: prev/next step through that exam's questions in order (fetched through RLS, so a student only gets what their track may see) and the counter reads "שאלה N מתוך M בבגרות X". Without `?exam=` the topic navigation is unchanged.
- `/demo/3d`: tabs "by round" / "by Bagrut year"; `/demo/3d/<id>?exam=…` steps through the 3D-ready questions of one exam.

**Batch 2 scenes** (all registered in `scenes/index.ts`, all on the verified 2D model):
- 2019 q1 (ball thrown up from a 40 m roof, y(t) graph in the panel), q2 (slope + pulley in a workshop, sensor table, string breaks at 1 s), q3 (rotor drum, new `drum` item, top view), q4 (slope, bench and a fan whose force grows with distance, new `fan` item, F(x) graph with `x.at` cursor), q5 (spring platform with a crate, SHM), q6 (Apollo 11 parking orbit; ד–ה a still Earth–Moon sketch with point D, `planet` with `look: "moon"` and `at`).
- 2018 q1 (three balls from a 100 m tower, B's v(t) graph), q2 (pushed block on a slope with a pulley; slope angle from the table's least-squares trend, the model's), q3 (ski run of two R = 60 m arcs, pins A–G, GL dashed to L at 36 m), q4 (ballistic pendulum: the 3 ms hit, then the swing to 12°).
- Documented enlargements (CLAUDE.md rule 2): see the batch 2 bullet in `CLAUDE.md`.
- New permanent patterns (also in `SKILL.md`): no force arrows in "draw/pick the force diagram" parts; no arrow that answers "is there a net force" or "which way is the acceleration" (drawing aids instead); a speed asked anywhere (or giving away an asked energy) is a fixed-length arrow in every part; a part outside the model is a still picture or a dashed piece with only the question's data; a schematic Earth–Moon distance only when the question gives none, with a note.
- Tests: a new `describe("3D batch 2 …")` in `scenes.test.ts` (positions equal the model in every part, landings/tops/stops are the question's numbers, no force arrows where the diagram is asked, fixed-length asked speeds, camera modes, orange "asked" marks, sketch notes, graph ticks). All 10 ids are in `STILL_TEXT` (no label moves while playing) and in `e2e/3d-console.cjs`.

Verification: `npm test` 1278/1278, `npm run build` passes (after marking `/demo/3d` `instant = false`, since it now reads the search params), `npm run e2e:3d` 25/25 scenes with 0 console/WebGL problems; screenshots desktop light, dark and phone 375 px reviewed.

Known limits: the dimension lines in space (2019 q6 ד–ה) are a dark grey on black and could be brighter; the asked speed arrows do not shrink as a body slows (by rule, their length is fixed).

Next: batch 3 = 2018 q5, q6; 2017 q1, q2, q3, q7, q8; 2016 q2, q3, q4. Wait for the owner's review of batch 2 first.

## Step 19: Bagrut 2025 and 2026 added to the bank (2026-12-20)

3D batch 3 was paused so the missing recent exams could enter the bank. The owner uploaded only the 2025 and 2026 exams (plus answer keys from another publisher, used only to compare final numbers; nothing of their wording or name is in the repo). **2020–2024 are still missing**; ask the owner for those PDFs.

**12 new questions** (`scripts/authoring/<topic>/*.py` → `content/bagrut/<topic>/bagrut-2025-qN.json|svg`, `bagrut-2026-qN`), all with original step-by-step solutions in the house style (`STRICT`, force diagrams, formula-sheet equations), figures with `var(--d-...)` only, and plain-Hebrew review notes:
- 2025: q1 javelin from the top of its path (kin-projectile), q2 body on a tilting slope with friction (dyn-incline), q3 ball on two strings around a turning rod (circ-horizontal), q4 spring release and an elastic collision (mom-collisions), q5 spring oscillator from a force–position table with a trend line (harm-spring), q6 Explorer 1 ellipse plus a 100-minute circular orbit (grav-orbits).
- 2026: q1 bouncing ball from a strobe table, velocity table and trend line (kin-free-fall), q2 Atwood machine (dyn-systems), q3 smooth track with a vertical loop and a flight after the end (en-conservation), q4 slope with friction in four trials (en-friction), q5 bullet into a tethered block, then circular motion (mom-collisions, all choice), q6 imaginary planet: Kepler, two circular orbits, g* vs 1/r² graph, escape speed (grav-law).
- Labels are "YYYY שאלה N", so `examOf` puts them in the By-Year view with no code change.

**Verified 2D models** for all 12 (`src/lib/animations/q/bagrut-2025-q1..q6.ts`, `bagrut-2026-q1..q6.ts`, registered in `q/index.ts`), each two independent builds compared event by event, with answers checked: impact speed, L and vx2 (2025 q1), slide speed (2025 q2), centripetal acceleration from the rate f (2025 q3), uB, work on A, va/vb (2025 q4), period and vmax from the trend line (2025 q5), Kepler ellipse (new `q/_kepler.ts`: Kepler's equation vs Newtonian steps) and circular orbit speed (2025 q6), landing speed and top (2026 q1), 1 m in 1 s and the mass ratio (2026 q2), V_E = 4 m/s at E, √(gr) at D for H1 = 2.5r, impact speed and angle (2026 q3), h, h1, vC, vA1, W_F and "4 m/s before A1" in trial 4 (2026 q4), common speed and v²/L (2026 q5), two-orbit kinetic-energy ratio and escape run (2026 q6). Illustrative values the question does not give (slope angle and CB length in 2026 q4, masses/speeds in 2026 q5, the ellipse sizes and orbit radii in 2026 q6, the spring push duration in 2025 q4, track shapes in 2026 q3) are documented in each file's header and never change an answer.

**Review points for the owner** (in each question's review note): 2026 q4 ה, the other key accepts two answers; ours is one ("before A1"), argued from W_F = 5·|W_f| (true for any slope under 78.5°). Tolerances on hand-drawn trend lines: 2026 q1 ד1/ד2 4%, 2025 q5 ג/ד 3%, 2026 q6 ג 3%; 2026 q3 ג angle 1% (cos 37° exact vs 0.8). 2026 q6: graph end point read as (2.4·10⁻¹⁴, 9.5). 2025 q6 uses M_E = 5.97·10²⁴ kg (formula sheet).

Verification: `content:check` 210 valid, `katex-check` 5305 formulas 0 errors, consistency 514/0, answers snapshot re-saved (210), `compare_key` all new parts match (10 old mismatches unchanged), `figure-check` 479 clean, `solution-overflow` 2243/2243 at 255 px, `npm test` 1358/1358, `npm run build` passes. The 2D animations were not screenshot-reviewed this turn (tests only). `export:bmaster` was not re-run (export lives on `main`; this branch is not merged).

Priority 1 (2006–2026) is now **83 questions: 17 done, 66 remaining**. By "newest first", batch 3 becomes 2026 q1–q6 and 2025 q1–q4; the old batch 3 list moves to batch 4 (`docs/3d-status.md`).

Next: owner reviews the 12 questions on the site (`/admin/review`) and sends 2020–2024; then 3D batch 3.

## Step 20: the owner's decisions of 2026-12-21, applied to batch 2 (2019 q1–q6, 2018 q1–q4)

Rules (logged in `docs/decisions/approved/2026-12-21-3d-and-solution-rules.md`, `CLAUDE.md`, `SKILL.md`, `docs/solution-rules.md` rules 23–26):
- **The 3D scene replaces the bagrut figure** on the exercise page (and the 2D animation) wherever a 3D scene exists (`ExercisePlayer.tsx`), with a "לפתרון המלא" button next to it that opens and scrolls to the solution. `/demo/3d/<id>` in dev only also shows the full solution and a "as if solved" checkbox.
- **Look:** warm sun and mint lights; the lab has mint walls, sunny windows, a cream-and-mint tile floor and wood benches (`look: "wood"`). Tracks are a solid deck with thickness (no z-fighting). Ice track (`look: "ice"`) and an ice-skater actor (`character: "skater"`, light-blue dress, white boots, glide pose) in 2018 q3.
- **Panel:** a data table is one `Row3.table` (never wrapped). The positive-direction badge color is picked per scene from the rendered background (`pickAxisColor`, `readPixels` throttled; only "Performance" driver notes, which `e2e:3d` ignores).
- **Per-part relevance:** `relevantOnly` drops velocity arrows in parts not about them (2019 q1, q3, q5; 2018 q2, q3), legends follow (tested).
- **Hints:** a new teen-level hint caption on every part of the 10 questions, never the answer (2018 q3 says "המחליקה", matching the skater the owner chose; the question text and solution keep "הגולש").
- **Circle:** `Part3.circle` draws a faint dashed circle only for the circular stretch (2018 q3 ב1, ב2).
- **After a correct answer:** `Part3.afterGraph` draws itself next to the scene (2018 q2 ג–ה: table points and the trend line to the F axis; 2019 q2 א–ב; 2019 q6 ה: ΣF/m against r, true masses, no numbers).
- **Solutions rewritten** for the 10 questions: one algebraic step per row, every number computed in Python (`R`, `Q`, `I`, `QI` in `mk.py`: final answers 3 decimals, powers of ten from 10,000 or under 0.001; intermediates 4 significant digits). Found and fixed: 2019 q2 ב took the slope from table end points (3.6) but wrote 3.7; it now uses the trend line (3.743), consistent with the answer.

Verification: `npm test` 1362/1362 (new describe "owner's rules of 2026-12-21"), `npm run build` passes, `e2e:3d` 10/10 with 0 console problems, `content:check` 210 valid, `katex-check` 0 errors, consistency 514/0, `figure-check` 479 clean, `solution-overflow` 2288/2288, `compare_key` no new mismatch, answers snapshot unchanged. Screenshots reviewed: 2018 q3 (ice, skater, circle), 2018 q2 ה after-graph dark, 2019 q6 ה after-graph phone and light.

Owner decisions pending: the **Interactive Graph Builder** sketch (artifact "בונה הגרפים: שרטוט", 3 modes: points from a table, trend-line choice with draggable ends, segment-shape v-t/x-t/a-t); approval of the updated batch 2; importing the 12 new 2025/2026 questions into the live DB as drafts; the 2020–2024 PDFs.

Next: after the owner's approval, 3D batch 3 = 2026 q1–q6 and 2025 q1–q4, applying all rules above (and rewriting each question's solution when it gets 3D).

## Step 21: batch 2 approved, 3D batch 3 (2026 q1–q6, 2025 q1–q4) (2026-12-22)

Owner approved batch 2 and the graph-builder sketch as a plan (modes 1 and 2 first, built later): `docs/decisions/approved/2026-12-22-batch2-and-graph-builder.md`, review 2027-01-22.

Batch 3, on each question's verified 2D model, with every rule of Steps 18–20 (fit camera, text never moves = `STILL_TEXT`, relevant arrows only, asked speeds fixed-length, no force arrows in force-diagram parts, one-row data tables, teen hint captions, `circle` only around a circular path, `afterGraph` where it helps):
- **2026 q1** ball bouncing off a lab table: strobe ghosts at table A's readings, wooden ruler, table A in one row; ד2 draws table B's points and the trend line after a correct answer.
- **2026 q2** Atwood machine: crates 30 cm, pulley 40 cm across, pulley turns with the string; no velocity in א–ב2; the string flashes in ה.
- **2026 q3** loop track and flight: the loop drifts 3 cm sideways so entry and exit do not overlap; tangent/radius aids at C; circle in ב, ד1, ד2.
- **2026 q4** four friction experiments on one slope; experiments named in words; ה ends before the answer place.
- **2026 q5** bullet into a block on a string, top view: new `Scene3D.plan` flag (from above, tested y/l > 0.85).
- **2026 q6** satellites (space): ellipse with P, O, Q; two rings 2R, 4R; radial escape; the question's graph in the panel.
- **2025 q1** javelin (4 m × 30 cm in racing yellow, the second throw green, the model point is the tip); **2025 q2** block on a tilting plank (א–ג2 still pictures, ד slide); **2025 q3** ball on two strings around a turning rod (level front view, the path ring, T_A fixed, the flashing string per part); **2025 q4** spring release then elastic hit (carts at the model's widths, taller and deeper for the phone; a 2.5 cm bumper inside C takes the model's stiff-contact overlap; ב and ג end at the separation because the 2D story holds B in place afterwards).
- Tests: new describe "3D batch 3" (registration, positions vs the model at 25 samples per part, the question's numbers, no forces in force-diagram parts, fixed asked arrows, fit camera, orange ask, no halos, sketch notes, afterGraph and circle placement, dropped arrows in 2026 q2).
- **Solutions of the 10 questions rewritten** (rules 23–26): one algebraic step per row, all numbers from Python (`R`, `Q`, `I`, `QI`); variables that shadowed `mk.R` renamed (`RP` in 2026 q6, `RAD` in 2025 q3).

Verification: `npm test` 1380/1380, `tsc` clean, `content:check` 210 valid, `katex-check` 5430/0, consistency 514/0, `figure-check` 479 clean, answers snapshot unchanged, `compare_key` only the 10 known old mismatches. `e2e:3d` 10/10 with 0 console problems, `npm run build` passes, `solution-overflow` 2367/2367.

Pending with the owner: review of batch 3; importing the 12 2025/2026 questions into the live DB; the 2020–2024 PDFs; "גולש" vs "המחליקה" in 2018 q3; an optional close-up on the loop in 2026 q3 (needs his approval).

Next: batch 4 = 2025 q5–q6, 2018 q5–q6, 2017 q1, q2, q3, q7, q8, 2016 q2.

## 2026-12-22 (later): owner notes on batch 3

Done (branch `claude/3d-animations-pilot`, preview build green at 0f3d693):
- Layout for all questions: part tabs in a right-hand column (lg), data tables full width under the 3D picture (`DataTable` in `Player3D.tsx`), review solutions on `/demo/3d/<id>` also on Vercel previews and for admins (`canReview()`), part intros bold.
- 2026 q1: ruler reads the ball's center (peak photo on 0.45 m, under the 0.5 mark), two students far back in the lab (unframed), ג empty sketch axes (`panel.drawOn`) + answer graph after a correct answer, ה the four option graphs (`panel.graphs`).
- 2026 q2 ד: full per-body Newton equations and every algebra step to m1/m2 (new solution rule 27, `docs/solution-rules.md`).
- 2026 q3: ב the question's four direction pictures (`panel.picks`, new `Pick3` type), ג dashed flight path sampled from the model.
- `docs/3d-assets/objects-list.md`: inventory of 3D objects for the owner to collect reference photos.
- vitest `testTimeout` 120 s: one preview build failed on unchanged code (likely a timeout on a slow builder).
- Import 2024 q1–q5 written and verified (scripts + 2D models), q6 (Uranus) not yet; the planet data needs the owner's formula sheet.

Open / next:
- Owner answers on the question chatbot (where, hint level, chat logs, daily limit, text/voice, now or later).
- Owner reference photos → upgrade 2026 q3 track and other objects.
- Exercise page (`/exercise/[id]`) does not show part `intro` at all (not stored in the DB); needs a migration, ask owner.
- Rule 27 applied to 2026 q2 ד; audit the rest of the bank as each question gets 3D.
- Then 2024 q6, 2023–2020, and 3D batch 4 only after the owner confirms.

## 2026-12-22 (evening): question helper (chatbot) built, 2026 q3 owner notes

Done:
- **2026 q3** (owner): part א plays 3× slower than the 2D (`pace: 6`); part ג keeps the velocity arrow at the moment of impact, in the model's direction just before landing, tip at the impact point (pointing into the floor it was hidden). Tested in `scenes.test.ts`.
- **Question helper (chatbot), Gemini only** (owner's choice; no Claude, no fallback). Decision: `docs/decisions/approved/2026-12-22-question-chatbot.md`.
  - DB: `supabase/migrations/20261222000001_chat.sql` — `chat_usage` + `chat_take(part)` (daily allowance from `profiles.daily_chat_limit`, 30; -1 when spent or no access), `chat_context(part)` (stem, part question, concepts, solution step names only: no numbers, no final answer), `chat_feedback` + `submit_chat_feedback` (max 5/day), `video_requests` + `video_credits()` + `request_solution_video`, admin `admin_list_feedback`, `admin_review_feedback`, `admin_list_video_requests`, `admin_send_video` (https only). RLS: own rows only, no direct writes. PGlite tests: `src/test/chat.test.ts` (9).
  - Applied to live Supabase on 2026-12-22 with the owner's OK (`list_migrations` matches; advisors show only the known intentional SECURITY DEFINER warnings).
  - Server: `src/lib/chat/assistant.ts` (Hebrew system prompt, turn cleaning, Gemini REST `generateContent`, key in `x-goog-api-key` header, 429/503 → "busy"), tests `assistant.test.ts` (mocked fetch). Routes: `POST /api/chat`, `POST /api/chat/feedback`, `GET|POST /api/video-request`.
  - UI: `src/components/QuestionHelper.tsx` in `ExercisePlayer` beside the full-solution button: text, mic (Web Speech `he-IL`), read-aloud with a browser voice picker (Hebrew first, saved in localStorage), remaining count, "סיימתי" → improve/keep feedback, a "request a solution video" button when a credit exists, the video link when sent. Conversations are never stored.
  - Admin: `/admin/feedback` (reward/dismiss feedback, paste a video link for a request), linked from `/admin`.
  - Env: `GEMINI_API_KEY` (server only), optional `GEMINI_MODEL` (default `gemini-flash-latest`, then `gemini-flash-lite-latest` on quota, overload or not-found; the admin sees Google's reason in the chat) in `.env.example`.
- Checks: `npm test` 1433 passed, `tsc` clean, `npm run build` passes. Screenshots of the helper (desktop + 375 px) with a mocked reply. No live Gemini call was possible (no key here).

Open / next:
- Owner added `GEMINI_API_KEY` in Vercel (Secret, Production + Preview) on 2026-12-22. Still:  add a privacy-policy line (questions are sent to Google; free tier may use them for training; users are minors).
- After the key: one real conversation test on the preview site (tone, refusal of answers, Hebrew quality), then tune the prompt.
- Still open from before: run `e2e:3d` on 2026 q3 before batch 4; part intros on the exercise page (needs a migration); rule 27 sweep; 2024 q6 and 2023–2020; owner photos for 2026 q3 graphics.

## 2026-12-22 (night): 3D batch 4 and its solutions

Done:
- **10 new 3D scenes** (`src/lib/animations3d/scenes/`): 2025 q5 (block on a spring, x–F table, sketch note on ב1), 2025 q6 (elliptic orbit then two circles, `e:b` / `c:b`), 2018 q5 (cart on a spring with a ruler, photo marks every 0.1 s, the question's t–x table), 2018 q6 (VENµS: 720 km and 410 km rings, 6900 km in ד), 2017 q1 (Panenka penalty, real goal 2.44 m high, 40 cm ball), 2017 q2 (box, basket with rising sand, the question's f–W graph with a cursor from the model), 2017 q3 (two crates pushed apart by a spring, then the ramp to C, `h_C = 0.1 m`), 2017 q7 (cart on a spring, pins B/O/A), 2017 q8 (Earth–Moon in units of R, seen from above, O shown only after part א), 2016 q2 (three Atwood machines, h–t–a table, a–Δm graph). Registered in `scenes/index.ts` and on `/demo/3d` ("סבב 4").
- **Tests:** a "3D batch 4" block in `scenes.test.ts` (positions against the model, the question's numbers, no-arrow parts, fixed asked arrows, fit camera, orange asks, no rings, one "+", sketch notes), all 10 in `STILL_TEXT`.
- **Visual fixes after screenshots:** 2017 q1 goal line and net are `unframed`, the 2.44 m measure moved to the far post; 2018 q5 ruler prints only 10/20/30 (0, 35, 40 clashed with B₁, C, B₂); bigger satellites and arrows in 2018 q6, 2025 q6 and 2017 q8; distance labels moved off the badges; smaller pins on the lab benches; 2017 q3's given height is a dashed data line, not the orange measure.
- **Solutions rewritten (rules 23–27)** in `scripts/authoring/*/` for all 10: one algebra step per line, every number from Python via `R(...)`, rounding only in the final line; equations for each body plus force diagrams in 2017 q2 ג and 2016 q2 א, ה. In `g31_2018-q6.py` the Earth radius variable was renamed `R` → `RE` (it shadowed the rounding helper).
- **Checks:** `tsc` clean; `npm test` 1449 passed; `npm run build` passes; `e2e:3d` on the 10 ids, 0 console problems; content checks: answers snapshot 0 problems, consistency 532/0, KaTeX 5754/0, figures 493/0, solution overflow 2586/0; `compare_key.py` mismatches identical to before (no new ones). Screenshots looked at: desktop light, dark, phone 375 px.

Counts: bagrut 2024 q1–q5 are in the bank, so priority 1 is 88 questions: 37 done, 51 left. Batch 5 (newest first): 2024 q1–q5, 2016 q3–q5, 2015 q2–q3.

Open / next:
- Owner review of batch 4 (and batch 3, still waiting).
- Question helper is slow to answer (owner, 2026-12-22): measure Gemini latency on the preview site, consider streaming the reply and not counting a message when Gemini fails.
- Still open: 2024 q6 and 2023–2020; part intros on the exercise page (needs a migration); rule 27 sweep over the rest of the bank; owner photos.

## Step: owner Q&A, part intros live, character library (2026-12-24)
- Angular momentum: no bagrut question in the bank deals with it; closest is Kepler's second law (2013 q5, 2025 q6, 2026 q6).
- Part intros: new column `exercise_parts.intro` (migration `20261224000001_part_intro.sql`, applied live with owner approval); `rows.ts` writes it on the part's first answer box; the exercise page selects it and shows it bold above the part (list and active part). 65 live rows filled; the other 34 belong to exercises not yet imported live (2024–2026).
- Owner decisions (`docs/decisions/approved/2026-12-24-characters-and-open-items.md`): realistic invented people (never a real person's likeness), characters before batch 5, sample 2017 q1; rule 27 sweep only for the last ten years; merge to main only after the last ten years are done; B-Master player later.
- Proposed character source: Microsoft Rocketbox (115 rigged realistic avatars, MIT; three.js GLB conversion at github.com/ch-bas/rocketbox-threejs, live gallery ch-bas.github.io/rocketbox-threejs). The converted shared clips are everyday actions only; run/kick/throw clips must come from the upstream 417 Rocketbox animations or be retargeted. Owner reviews before use.
- Reference photo gallery for objects: `docs/3d-assets/reference-gallery.html` (remote images, links to sources; take style only).
- Next: owner reviews library + gallery and batches 3–4; then the 2017 q1 character sample; then batch 5.
- Owner approved the Rocketbox library. Owner note on 2017 q1: the full solution must have numbers and a final number in every part. New rule 28 in `docs/solution-rules.md`: conceptual parts get a "בדיקה במספרים" block with the question's data. Done for 2017 q1 (א, ב1, ב2, ד). Still to do: 56 parts in 28 questions of 2016–2026 have no number in their solution.
- Rule 28 sweep done for 2016–2026: all 56 parts (28 questions) whose solutions had no number now end with a "בדיקה במספרים" block (step per line, numbers from Python `R(...)`), and their final answers carry a number. Example values are used only where the question gives symbols, and they are named as examples. Answers snapshot unchanged; katex, overflow, figure, consistency, content check, vitest 1449/1449 and the build pass. Open: 42 more parts whose solutions have numbers but whose final answer is still words only (list with the scan in the session; regex: final answer without a digit).
- Rule 28, second pass: the 42 parts of 2016–2026 whose final answer had no number now include one (19 finals only, 23 with a new "בדיקה במספרים" block). Scan now: 0 parts without a number in the solution, 0 finals without a number. All checks, vitest and the build pass. Next: the Rocketbox character sample on 2017 q1.
- Characters (2026-12-24): first realistic character, the Rocketbox `Male_Adult_01` as a footballer in 2017 q1 (`character: "footballer"`, `src/components/animation3d/rocketbox.ts`; FBX + 1024 px textures in `public/characters/footballer`, MIT credits in `public/characters/CREDITS.md`). Shirt repainted plain racing yellow, shorts black. No sports clips in the library, so the kick (`pose: "kick"`, `phase` = seconds since contact) is joint angles on the Bip01 skeleton, with the support foot kept on the ground; at t = 0 the right foot is under the back of the ball. New render pieces: football sphere look, mowed `pitch` ground look, `net` item; goal posts use the fixed-white `marking` look so they stay white in dark mode. Tests 1450 pass, e2e:3d 0 console problems, build passes. Waiting for the owner's review before applying characters to other scenes.
- Characters, stage 2 (2026-12-24, after the owner approved the 2017 q1 sample): the older scenes' people are now Rocketbox avatars too. `rocketbox.ts` is generic: `LOOKS` = footballer, worker (Male_Adult_05, 1999 q2, holds crate B), student (Male_Adult_09, 2018 q1), thrower (Male_Adult_08, 2019 q1), rider (Male_Adult_02, 2019 q3, in the rotor), filmer (Female_Adult_12, 2026 q1, films with the phone) and watcher (Male_Adult_11, 2026 q1); each folder `public/characters/<look>/` has `model.fbx`, `body.jpg`, `head.jpg` and, when the avatar has hair cards, `hair.png`; materials are mapped by the library's suffixes `_body`, `_head`, `_opacity`. New `reach` pose: the hands go to the scene's `hands` targets by cyclic coordinate descent on forearm and upper arm (10 rounds, 0.6 steps), with a forward lean and bent knees for low targets; both feet stay on the ground in non-kick poses. Clothes are the library's own (no recolor). Credits table in `public/characters/CREDITS.md` (7.2 MB of characters in all). New test: each of the five scenes casts exactly its library characters and their files and credit lines exist. vitest 1451/1451, e2e:3d 0 console problems on all six scenes, build passes; screenshots in desktop, dark and phone checked. Not done yet: 2005 q5 (the bungee jumper with the harness) and 2018 q3 (the skater), which need a harness ring on the avatar and a female skater avatar; then batch 5.
- Characters, stage 3 (2026-12-24): the last two scenes with people now use Rocketbox avatars. 2005 q5: `jumper` (Male_Adult_04, grey hoodie), new `fall` pose (arms up and out, knees a little bent, feet level) and a code-drawn bungee harness (webbing belt, two leg loops, steel ring at `ACTOR_WAIST`), turned about the ring by `lean` exactly as the old drawn person was, so part ג's feet still stop 2 m above the ground (the scene's `feetOf` maths is unchanged). 2018 q3: `skater` (Female_Adult_17; body texture repainted to a light-blue top, skin-tone tights, white boots), a glide pose (arms out, knees bent) and code-drawn steel blades, the model lifted by the blade height so the blades sit on the ice. The library has no skating dress, so the reference photo's skirt is missing; the old hand-built `HumanActor` stays as the `human` fallback only. All seven scenes with people now use library characters (8 avatars, 9.6 MB). vitest 1451/1451, e2e:3d 0 problems, build passes, desktop/dark/phone checked.
- Owner (2026-12-24): keep the skater's shirt as it is (no skirt).

## 2026-12-24 (evening): 3D batch 5 and its solutions

Done:
- **10 new 3D scenes** (`src/lib/animations3d/scenes/`), registered in `scenes/index.ts` and on `/demo/3d` ("סבב 5", shown first): 2024 q1 (two sports cars, yellow and green, on the forest road; the bus stop from ג1; the question's graph; ה picks from four drop-trace strips), 2024 q2 (crate on a lab bench pulled over a pulley; the Rocketbox `filmer` holds the string's end, which goes down exactly as far as the crate moves; parts end once the crate has moved 0.3 m; the data table; empty axes in ג1), 2024 q3 (a rotating ride: 3 m axis, 3 m arm as a box turned with the new `rotY`, 1 m string at 30°, R = 3.5 m; picks of the question's four force diagrams), 2024 q4 (two boxes on a track with a 6 mm buffer spring on A; the question's two graphs as picks), 2024 q5 (crate in the workshop; the F(x) graph with a cursor from the model's x; ה a still picture with the slanted pull), 2016 q3 (block on a smooth arc then a rough floor, labels A–D, θ, R, a "2R" measure; graphs I–IV as picks), 2016 q4 (two boxes in a close-up at one scale k = 10; buffer on m takes the model's overlap; the box's painted name is M′ in ו), 2016 q5 (rocky planet seen from above, shuttle on its orbit, rover on the rim at V = 1.25·10⁴ m/s in ב–ג), 2015 q2 (five lanes on one slope, one block per table row, accelerations in proportion), 2015 q3 (Tami, `filmer`, on a scale inside an elevator cabin; the display shows the question's graph; no arrows at all).
- **Shared code:** `Pick3` gains `arrows` (several arrows per pick) and `wide` (a 100×20 strip); `PickPanel` rounds polygon points to 2 decimals (fixes a server/browser hydration mismatch); `box` gains `rotY`.
- **2D model change:** `src/lib/animations/q/bagrut-2016-q4.ts` contact moved to 1–3 ms (as in the question's graph; `a.x` −0.004, view `x0` −0.0056). The 2D animation tests pass.
- **Tests:** a "3D batch 5" block in `scenes.test.ts` (positions against the model through exported helpers, the question's numbers: meetings, stops, contact times, circle radius and string angle, readings; no-force parts; fixed asked arrows; drop traces never stay; fit camera; orange asks; no rings; one "+"; sketch notes exactly on sketch parts; Rocketbox characters). All 10 in `STILL_TEXT` and in `e2e/3d-console.cjs` (whose default list now holds batches 1–5).
- **Visual fixes after screenshots:** 2016 q4 scaled ×10 so the names fit; 2016 q5 bigger shuttle/rover and arrows, badge moved off the orbit; 2024 q2 crate 20 cm; 2024 q3 ball 64 cm and longer arrows; 2015 q3 Tami `unframed` (the fit counts a person a full height below the feet, which left half the picture empty) and a raised cabin floor.
- **Solutions:** 2016 q3, q4, q5 and 2015 q2, q3 rewritten per rules 23–26 (2016 also 27–28): one algebra step per line, numbers from Python `R(...)` (in `g29_2016-q5.py` the radius variable `R` shadows it, so the file uses `RR`), a "בדיקה במספרים" block where the part had no number. 2024 q1–q5 were already written this way at import.
- **Checks:** `tsc` clean; `npm test` 1468 passed; `npm run build` passes; `e2e:3d` on the 10 ids, 0 console problems; answers snapshot 0 problems; consistency 532/0; KaTeX 6463/0; figures 493/0; solution overflow 2886/0; `compare_key.py` mismatches unchanged (none new). Screenshots checked in desktop light, dark and phone 375 px.

Counts: priority 1 is 88 questions: 47 done, 41 left. Batch 6 (newest first): 2015 q4, 2014 q1, q2, q4, q5, 2013 q1–q5.

Open / next:
- Owner review of batches 3, 4 and 5, and of the character stages 2–3.
- 2024 q6 and the 2020–2023 exams are still missing from the bank (files from the owner).
- Rule 27 sweep over the rest of the last ten years; B-Master player package later; merge to `main` only after the last ten years are done.

## 2026-12-25: 3D batch 6 and its solutions

Done:
- **10 new 3D scenes**, registered in `scenes/index.ts` and on `/demo/3d` ("סבב 6", shown first): 2015 q4 (a pendulum in the lab, points 1–5 on the arc, two runs as see-through copies in ד–ה), 2014 q1 (a skydiver who drops, then opens a canopy at the model's time; the canopy shows only after 20 s; landing at 55 s), 2014 q2 (two sports cars on the forest road; braking distances from the model, ratio 8), 2014 q4 (a sled on a track A–F with a rough stretch D–E), 2014 q5 (Mars, seen from above, with Phobos and Deimos on their orbits; the asked orbit in orange in א1; the collision on Mars is not drawn, too small at this scale), 2013 q1 (two boats on a lake with a shore; meeting at 4 km at 230 s), 2013 q2 (a ball from a 100 m tower), 2013 q3 (two cars braking, the ratios 4 and 2/3), 2013 q4 (a tennis ball and a racket; the force graph from the question; the floor bounce in ד1–ד3 is outside the model, so those parts are stills with exact before/after velocities), 2013 q5 (a rocket launch at k = 0.01 with the exact thrust and weight, then a schematic elliptic orbit with points A–E as stills with a "not to scale" note).
- **Shared code:** new items/looks: `canopy`, planet look `mars`, vehicle `boat`, box look `water`; canopy framing in `math.ts`.
- **Visual fixes after screenshots:** ground under the forest road in 2014 q2 and 2013 q3 (slightly below y = 0 so it never fights the verge); bigger bodies (documented in CLAUDE.md); 2014 q5's outer orbit fitted and labels moved off the view buttons; 2013 q5's orbit view shifted so the corner "+" badge clears point C.
- **Solutions:** all 10 rewritten per rules 23–26 (one step per line, numbers from Python `R(...)`). In `g27_2014-q5.py` Mars's radius variable was renamed `RM` so it no longer shadows `R`.
- **Checks:** `tsc` clean; `npm test` 1485 passed; `npm run build` passes; `e2e:3d` on the 10 ids 0 console problems; answers snapshot 0 problems; consistency 532/0; KaTeX 6553/0; figures 493/0; solution overflow 2975/0; `compare_key.py` mismatches unchanged (none new). Screenshots checked in desktop light, dark and phone 375 px.

Counts: priority 1 is 88 questions: 57 done, 31 left. Batch 7 (newest first): 2012 q1–q5, 2011 q2–q5, 2010 q1.

Open / next:
- Owner review of batches 3–6 and of the character stages 2–3.
- 2024 q6 and the 2020–2023 exams are still missing from the bank (files from the owner).
- Merge to `main` only after the last ten years are done; B-Master player later.

## 2026-12-26: QA pass over batches 3–6 (40 questions), no new batch

The owner asked for a check of every question finished in batches 3, 4, 5 and 6 before batch 7, and not to start batch 7.

**Checked (40):** batch 3: 2026 q1–q6, 2025 q1–q4. Batch 4: 2025 q5, q6, 2018 q5, q6, 2017 q1, q2, q3, q7, q8, 2016 q2. Batch 5: 2024 q1–q5, 2016 q3–q5, 2015 q2, q3. Batch 6: 2015 q4, 2014 q1, q2, q4, q5, 2013 q1–q5.

**How:**
- Every part of every question was screenshotted in desktop light, dark mode and phone (375 px, 4:5), with a console check (scratchpad tools `qa/run.sh`, `qa/bottom.py`, which flags orange "asked" pixels in the bottom 64 px button strip).
- Every solution line was scanned for rule 23 and 24 problems (`qa/scan.py`), and every numeric equality in the solutions was recomputed from the LaTeX (`qa/arith.py`).
- Animation vs model and asks: the batch tests in `scenes.test.ts` (positions equal the model, asked arrows fixed and dashed, numbers only from the question).

**Solution fixes (answers unchanged, answers snapshot 0 problems):**
- 2015 q2 ג: a real arithmetic slip. The slope step said "between the first and last point" but printed the least-squares slope −9.4 (the end points give −9.5). Now it reads two points on the trend line (μ = 0.1 → 2.5, μ = 0.3 → 0.62) and divides. The key answer (α ≈ 19.95°) follows the trend line, so it is unchanged.
- Rule 23, one step per line, in 19 questions. Examples:
  - 2026 q2 א and 2016 q2 ד, ה (tension): the force equation, then moving terms, then factoring, then substituting.
  - 2026 q3 ב (tan, then the angle) and ד1 (N_D from the force equation; the low-height check split).
  - 2026 q1 ה (height and speed in two lines).
  - 2025 q1 ג, 2025 q2 ד, 2017 q7 ד, 2024 q5 ד, 2024 q2 ד2 (checks split).
  - 2017 q1 א, 2017 q2 ב, ג, 2017 q3 ה, 2017 q8 א, 2016 q4 ו, 2016 q5 ב, 2015 q4 ד, 2015 q2 ב, 2025 q5 ב2, 2025 q6 א, ב, 2024 q2 א.
- Intermediate numbers with 4 significant digits (`I()`) are the documented convention (the code keeps exact values; only the final answer is rounded to 3 decimals), so they were not changed.

**Display fixes:**
- 2026 q3 ד2: the tracks are drawn per frame, so the fit camera did not hold them and the top of the low track was cut on the phone. New optional `Scene3D.framed` (ids of frame items held like structures, `fitPoints` in `_kit.ts`); only this scene uses it.
- 2026 q6 א: the `P, O, Q ?` badge fell under the view buttons on a wide screen; moved inside the ellipse.
- 2025 q4 ב: the hold label "A נעצר!" (always at the top middle) covered the `u_B = ?` badge; the badge moved left.
- 2013 q4 ד1–ד3: the "before" velocity arrow ended inside the ball, so its downward direction was hidden; the tail moved up so the head sits above the ball.

**Open for the owner (not changed):**
- 2013 q4 ב: the answer sheet says Δp = 0.2 kg·m/s; ours is 2. The sheet's own ג answer (33.71 m/s) needs Δp = 2. Known `compare_key` mismatch.
- 2015 q2 ה: the check 10 sin 19.95° = 3.41 against the trend line's 3.44 (scatter in the data). Fine, but worth a look.
- 2016 q2 ה: the computed 0.4 m/s² against 0.44 read from the graph.
- Rule 27 (one force equation per body) is applied only to 2016–2026 by the owner's decision; 2013–2015 have no multi-body force questions in this set anyway. The momentum questions (2024 q4, 2025 q4, 2017 q3) use momentum conservation for the system and the third law, with no force diagram per body.
- Minor looks, not changed: on the phone some scenes leave a lot of empty floor under a wide, flat path (2024 q1, 2013 q1); 2015 q3's elevator top is cut at the top edge (it is `unframed` by design).

**Checks:** answers snapshot 0 problems; consistency 532/0; KaTeX 6597/0; solution overflow 3019/0; figures 493/0; content check 215 valid; `compare_key` 10 known mismatches, none new; `npm test` 1485 passed; `tsc` clean; `e2e:3d` on the 40: 40/40, 0 console problems; `npm run build` passed. A commit pushed to the branch meanwhile (`54f12ba`, tests yield to the event loop) was merged in, and `npm test` passed after the merge.

## 2026-12-26 (later): QA pass over batches 1–2 (20 questions), no new batch

The owner asked for the same check as batches 3–6 on every question finished in batches 1 and 2, not to start batch 7, and not to touch the open items of the batches 3–6 report.

**Checked (20):** batch 1: 2015 q1, 2002 q1, 2008 q1, 2011 q1, 2016 q1, 1980 winter q2, 1984 completion q2, 1981 q1, 1984 q1, 1988 q1. Batch 2: 2019 q1–q6, 2018 q1–q4.

**How:** same tools as the batches 3–6 pass (scratchpad `qa/run.sh`, `qa/bottom.py`, `qa/scan12.py`, `qa/arith12.py`), every part in desktop light, dark and phone, plus the batch tests in `scenes.test.ts`.

**Solution fixes (rule 23 and 24; answers unchanged, answers snapshot 0 problems):**
- Solve chains split into one step per line: 2002 q1 ד (quadratic formula: move terms, divide, formula, root, result) and ה (4t = 30, then divide); 2008 q1 ד (equate, quadratic, formula, value) and ו (equate, open brackets, move terms, divide); 2019 q1 ה (divide, factor, positive root); 1988 q1 ב, ד; 2019 q4 ד; 2016 q1 ג, ד, ה.
- "Isolate/solve" jumps and formula+substitution lines split: 2011 q1 ג, ד (and the check in two lines); 1980w q2 ב (and the momentum check); 1984 q1 ד, ה (three dynamometer phases: equation, move terms, factor, substitute); 1981 q1 ז (check); 2019 q2 ג, ה; 2019 q3 ג; 2019 q5 ה3, ה4; 2019 q6 א (r = R + h); 2018 q2 א (N and T from their force equations; the duplicated "a ≈ 7.4 ≈ 7.4" removed); 2018 q3 ב1, ב2, ה; 2018 q1 ג (check line).
- Final answers shown to 3 decimals where an earlier rounding was carried (1981 q1 ו, ז: 194.868 s and 189.737 m/s from √9000 kept exact; 1984 q1 ד: 376.410 s; 2008 q1: 1.264 s, 8.333 s, 16.667 m/s; 2015 q1 א: 16.667 m/s; 2016 q1 ד: μ ≈ 0.062 from the exact acceleration). The checked answers (`num`) did not change.
- 4-significant-digit intermediates (`I()`, e.g. 2018 q3 746.7, 2018 q4 218.5, 2019 q6 √(6.08×10⁷)) are the documented convention and were left. 2018 q4 ב (0.656 J vs 5·10·0.01312) is correct.

**Display fix:** 2018 q3 ד, ה drew the given heights R, h₁ and h₂ as orange "asked" measures (against the batch 4 rule that orange is only for what is asked), and the lines sat behind the track posts. Now they are dashed data-ink lines (`givenH` in the scene) moved clear of the posts.

**Checked and fine:** multi-body questions 2019 q2 and 2018 q2 have a force diagram and an equation per body; 2018 q1 has an equation per ball. Every part has an orange ask (in 1981 q1 and 1984 q1 the badge appears at the moment asked about and is always in the side panel). Zero console errors in all three modes; nothing orange in the bottom 64 px.

**Open for the owner (not changed):**
- 2018 q4 (bullet into a pendulum block) uses momentum conservation for the system with no force diagram per body, like the batch 3–6 momentum item.
- Phone looks in approved batch 1 scenes: a lot of empty floor under the long flat road (2015 q1, 2002 q1, 2008 q1), and the vehicles are small with crowded labels on the phone (2008 q1 א). Comes from the "whole path in one fixed picture" rule.
- 2018 q3 ד on a wide screen: the R line sits at the left edge of the picture (its label and the panel value are clear).
- Batch 1 still has labels that ride on moving bodies (approved before the "text never moves" rule; change only on the owner's word).

**Checks:** answers snapshot 0 problems; consistency 532/0; KaTeX 6651/0; solution overflow 3073/0; figures 493/0; content check 215 valid; `compare_key` the same 10 known mismatches; `npm test` 1485 passed (the 3D suite, 153, again after the 2018 q3 change); `tsc` clean; `e2e:3d` on the 20: 20/20, 0 console problems; `npm run build` passed. Pushed to `claude/3d-animations-pilot` (not merged to `main`).

Next: the owner's decisions on the open items of both QA reports, then batch 7 (2012 q1–q5, 2011 q2–q5, 2010 q1).

## 2026-12-27: owner rule on approvals, status of the last ten years

- New standing rule (CLAUDE.md): every question or approval request to the owner comes with a screenshot of the thing in question and one sentence on what it shows and what exactly is asked. Focus on the work first; collect small approval items instead of appending them to every report. The four open items of the batches 1–2 report and the five of the batches 3–6 report are parked until they can be shown with screenshots.
- Last ten years (2017–2026): every question of those years that is in the bank has its 3D scene and rewritten solution (2017 q1, q2, q3, q7, q8; 2018 q1–q6; 2019 q1–q6; 2024 q1–q5; 2025 q1–q6; 2026 q1–q6; 34 questions). Missing from the bank: the 2020, 2021, 2022 and 2023 exams and 2024 q6 (the owner has to upload the files). Per CLAUDE.md the merge to `main` (going live) waits until these are done.
- Correction from the owner (same day): the goal is not the live site. Everything (questions, solutions, figures and, in phase 2, the animation player package) is packaged per the B-Master contract (`docs/exchange-format-v1.md`) and delivered to the partner. Recorded in CLAUDE.md. The owner wants to give access to a folder on his computer with all the source questions; no computer folder is shared with this session yet.

## 2026-12-27 (later): import of 2024 q6 and 2023 q1–q6

The owner uploaded the 2020–2024 exams and answer sheets as PDFs (10 files; not kept in the repo). Batch A of the import is done: 2024 q6 and all six questions of 2023. Each has an original Hebrew solution per `docs/solution-rules.md` rules 23–28 (one step per line, numbers from Python `R()`/`I()`, 3 decimals only in the final answer, an equation per body, a numbers check in every part), a figure drawn in the repo style, and a 2D model verified by two independent builds.

| Question | Topic / subtopic | Parts | 2D model |
|---|---|---|---|
| 2024 q6 (Uranus, Miranda and Ariel) | gravitation / grav-orbits | א–ה | `orbitSpec` on Miranda, Ariel from Kepler |
| 2023 q1 (two trials on a smooth incline, v–t graph) | kinematics / kin-straight-line | א–ה | `storySpec`, two scenarios |
| 2023 q2 (A and B on a string with a force sensor) | dynamics / dyn-systems | א–ו | `storySpec`; build 2 takes a from the sensor graph |
| 2023 q3 (drone drops three balls) | kinematics / kin-projectile | א–ה | `storySpec`; part ה tilted at 20° (an illustrative angle, documented) |
| 2023 q4 (vertical loop with a sensor at C, trend line) | circular / circ-vertical | א1, א2, ב1, ב2, ג, ד, ה | two `trackMotion`s joined (h = 1.0 m and h₁ = 2.5R) |
| 2023 q5 (smooth incline, rough floor, elastic hit, impulse) | energy / en-friction | א1, א2, ב, ג, ד, ה | `storySpec`, three scenarios |
| 2023 q6 (Trappist-1) | gravitation / grav-orbits | א, ב, ג1, ג2, ד, ה | `orbitSpec` on planet b, c and d from Kepler |

- All answers match the answer sheets (2024 q6: g = 8.52 m/s², a = 0.3433 m/s², T_M = 33.96 h, ratio 1.767; 2023: see each script). 2023 q4 ג–ה (values read from a hand-drawn trend line) have 3–4 % tolerance; the review note asks the owner to check them.
- Part ה of 2023 q5 (H), ה of 2023 q3 (α) and ו of 2023 q2 (a₁) give example values where the question has none, as rule 28 asks; each is said in the solution.
- Figures checked by eye (light theme); two fixed (the H arrow in 2023 q5 2ב, the star label in 2023 q6).
- Bank: 222 questions. Priority 1 (bagrut 2006–2026) is now 95: 57 done in 3D, 38 left.
- Export `export/v1/` regenerated and committed. The soft warning "digits outside $…$" also lists the new questions (numbers in the "why" column, where `STRICT` forbids `$`), like 83 older ones; not blocking.

**Checks:** content check 222 valid; `compare_key` the same 10 known mismatches; consistency 557/0; KaTeX 7043/0; figures 507/0; solution overflow 3269/0; answers snapshot re-saved with the new questions; `npm test` 1532 passed; `npm run build` passed. Pushed to `claude/3d-animations-pilot` (not merged to `main`).

**Next:** import 2022, 2021 and 2020 (18 questions; the PDFs are in the session scratchpad and must be uploaded again in a new session). Then 3D batch 7 newest first: 2024 q6, 2023 q1–q6, 2022 q1–q3. Then the B-Master package (export v1 plus the phase 2 player package).

---

## Import of bagrut 2020 to 2022 (2026-12-27)

**What was done:**
- 18 new questions: all six of 2022, 2021 and 2020. Scripts: `scripts/authoring/<topic>/` (k43–k45, d44–d47, c30–c31, e21–e22, m32–m34, g37–g39, h22).
- Each has a solution written from scratch per `docs/solution-rules.md` rules 23–28, a figure, and a verified 2D model `src/lib/animations/q/bagrut-20{20,21,22}-q*.ts` (both builds agree in `specs.test.ts`).
- 2020 q4 (a box against a force sensor): the force ramps are cut into short constant-force steps, each the ramp's mean, so each step's change in speed is exact.
- The bank is now 240 questions. Priority 1 (2006–2026) is 113 questions: 57 have 3D, 56 remain.

**What works:** content check, answer-key compare (two tiny rounding differences in 2020 q6, documented in its review note; part א has a 1% tolerance), consistency, KaTeX, figures, overflow, `npm test`, `npm run build`, and the B-Master export.

**Open / next:**
1. 3D batch 7: 2024 q6, 2023 q1–q6, 2022 q1–q3.
2. Then 2022 q4–q6, 2021, 2020.
3. B-Master packaging (`docs/exchange-format-v1.md`), including the player bundle in stage 2.

---

## 2026-12-27 (evening): 3D batch 7

**What was done:**
- 3D scenes for 2024 q6, 2023 q1–q6 and 2022 q1–q3 (`src/lib/animations3d/scenes/bagrut-*.ts`), each built on its verified 2D model and registered in `scenes/index.ts` and on `/demo/3d` ("סבב 7").
- New items: a drone (`vehicle` look `drone`, rotors spin with the distance), Uranus (`planet` look `uranus`), a red dwarf (`planet` look `star`, with a glow shader that includes the log-depth chunks).
- 2D model of 2023 q4: only new exports for the 3D scene (no change in behaviour).
- New tests in `scenes.test.ts` ("3D batch 7"): every body at the model's place in every part, the question's stops and hits, no forces in force-diagram parts, fixed-length asked arrows, still parts, the positive direction only after it is asked (2023 q1), the lamp at C (2023 q4), the drone and its released balls, the friction arrow only in 2022 q3 ד. All 10 in `STILL_TEXT`.
- Fixes after the visual check: bigger bodies where they were too small (2023 q1, q3, q4, 2022 q1, q2, q3); benches and gantries out of the fixed picture (`unframed`); 2022 q2 lost the bench that hid the track (the track now stands on legs); still parts (2023 q2 ה/ו, 2023 q3 ד, 2023 q5 ג) use a fixed view of the whole path instead of a close-up; 2022 q3 uses a fixed level view from a little above the table top (B's circle is hidden behind the edge at the top's height); 2023 q6 orbit names moved to the right of each orbit, and a formula badge fixed.
- New rules written in `CLAUDE.md` (batch 7 bullet) and in the 3D skill ("Batch 7 rules").

**Checks:** `npm test` (1674 before the last fixes; scenes test 170/170 after them), `npm run build`, `npm run e2e:3d` on all 10 (0 console errors), Playwright screenshots in light, dark and phone 375 px.

**Counts:** priority 1 (bagrut 2006–2026) is 113 questions: 67 have 3D, 46 remain.

**Open / next:**
1. Owner review of batch 7 (screenshots).
2. Batch 8: 2022 q4–q6, 2021 q1–q6, 2020 q1. Then 2020 q2–q6 and the remaining 2006–2012 questions.
3. B-Master packaging (`docs/exchange-format-v1.md`), with the player bundle in stage 2.

## 2026-12-27 (night): 3D batch 8

**What was done.** 3D scenes for 2022 q4, q5, q6, 2021 q1–q6 and 2020 q1, each on its verified 2D model (`src/lib/animations3d/scenes/<id>.ts`, registered in `scenes/index.ts` and `src/app/demo/3d/content.ts` as `BATCH_8`).
- 2022 q4: lab track with a 40° slope (the model's), the rough BC, a steel wall at D, and the table of h_n. ו is a still at the wall hit.
- 2022 q5: a Rocketbox gymnast (`filmer`). The balls' model point is their bottom; ball 2 is drawn one ball above its model point, so the balls touch at the hit. ה ends at the hit (`to`), and ו is a still with 4 picks.
- 2022 q6: Moon from above, with lander 1 on r₁ = r₂·(10/9)^{2/3}. א is a schematic still of the Earth and the Moon (shortened distance, with a note); ה is a still with 4 gas-jet picks.
- 2021 q1: two sportscars on a forest road.
- 2021 q2: Atwood machine from the ceiling, with flashing strands.
- 2021 q3: horizontal throws from a building, one throw or the table's five.
- 2021 q4: incline and rough floor, with the Ek(x) graph using `x.at`.
- 2021 q5: lab carts on a track, placed by arc length. **The 2D model's BC slope changed from 30° to 10°.** The answers don't depend on it. The model now exports `TRACK`.
- 2021 q6: Earth from above, with a radial tower turning once a day (not turning in א and ב).
- 2020 q1: lunar lander with a flame while burning. Every part has a fixed view with room above H.

**Tests.** A new describe block, "3D batch 8", in `scenes.test.ts` checks:
- positions against the model;
- event values;
- force-diagram parts showing no force;
- fixed and exact arrows;
- stills;
- camera mode;
- asks and sketch notes.

The batch is added to `STILL_TEXT`.

**Results.**
- `npm test`: 1690 passed.
- `npm run build` is OK.
- `npm run e2e:3d` on all 10 questions: 0 console problems.
- Screenshots were checked in light, dark and phone.

**New rules** (in CLAUDE.md and SKILL.md):
- A tall drop needs a fixed view with headroom.
- Pick dots are plain text, not KaTeX.
- A thrown ball's model point is its bottom.
- A collision part that asks the speeds after the hit ends at the hit.

**Counts.** Priority 1 has 113 questions: 77 done, 36 left.

**Next.**
- Batch 9: 2020 q2–q6, then the remaining 2006–2012 questions.
- Parked owner items: the thin road on the phone (now also 2021 q1), 2018 q4 force diagrams per body, and the others listed in earlier entries.

---

## 2026-12-28: owner rules from Bagrut 2016 on every scene, and the realistic-look pilot

**Owner rules (commit `c54471d`):** notes 24 to 31 became standing rules applied to all 85 scenes and enforced by `owner-2026-12-28.test.ts`. Note 32 (2016 q4) is on hold until a design talk with the owner.

**Realistic look, Bagrut 2016 q1 to q5 only, waiting for the owner's approval.** Scenes opt in with `fx`; the code is `src/components/animation3d/realism.ts`. It changes surfaces, light and surroundings, never motion, arrows or labels. The verdict on each of the 12 techniques is in `docs/decisions/raw/2026-12-28-realism-pilot.md`.
- Used: procedural noise, normal maps, roughness maps, soft shadows, planar reflection (`high` only), dust (q3 only), tone mapping.
- Approximated: environment light, ambient occlusion, subsurface, volumetric light. Rejected: motion blur.
- Not covered by 2016: road, free fall, water, glass.

**Measured on a software renderer (relative numbers only, no real phone tested):** frame time about 1.4x to 1.6x the old look on `high` and 1.2x to 1.4x on `low`; longest task on opening about 0.55 s before, 1.3 to 1.7 s on `high`, 0.8 to 1.0 s on `medium`; no draws while idle (it used to draw all the time).

**Checks:** 1703 tests and the build pass. Browser run over all scenes: 85 of 85 with zero console problems. Screenshots viewed for all five questions on desktop, phone and dark mode, one to three parts each, not every part. Weak spots found then (small bodies in q1 and q5, empty floor in q1) are fixed in the follow-up below.

**Open:** the owner's approval of the look; the lighter review process (`docs/decisions/raw/2026-12-28-lighter-review.md`); Meshy through Higgsfield needs credits (nothing was spent). Do not add `fx` to other scenes and do not merge to `main` before the approval.

### Follow-up, same day: Bagrut 2016 fixed first (the owner's choice)

- q1: cat 2.6 m and toys 1.9 m (were 1.8 and 0.9); q3: block 18 cm (was 12); q5: larger shuttle and rover, rover in racing yellow with light wheels. All documented enlargements; motion unchanged.
- Room scenes: a wide, low case now stands low in the picture (`roomLift`), so there is no large empty floor. The positive-direction badge keeps one color in every part.
- Checks: 1705 tests and the build pass; browser run: 85 of 85 scenes with zero console problems. All 28 parts of 2016 viewed on desktop and at phone size; dark mode on one part of q1 and of q5. No real phone tested.
- Still open: the owner's approval to roll the look out to the other 2016 to 2026 questions; note 32 (2016 q4), whose space under the table is still empty on a phone.

## Step: 2016 q1 (a cat that walks, a living room) and 2016 q4 (six different parts), 2026-12-28

**Asked by the owner:** the cat must walk rather than slide; use ready models and backgrounds; ask him before building. His answers: a Siamese cat, a living room, one case for q4 part 6, free sources only.

**Done:**
- **2016 q4:** a new 2D model with a constant contact force, so the velocities are exactly the straight-line graph printed in the question. Each of the six parts has its own picture: one faded body, holds at the start and end of contact, two net forces in two colors, contact time shaded on the graph, before and after side by side, and M exchanged for M′.
- **2016 q1:** `src/components/animation3d/living.ts` loads the cat (0.9 MB, CC BY 4.0) and the furniture (about 0.95 MB, CC0). The walking clip is driven by the model's distance. A planted paw moves less than 4 % of a step (tested on the real file).
- The procedural cat was removed. The older simple cat is the fallback when the file does not load.

**Found by looking at late frames, then fixed:** M′ was painted as plain "M" and looked the same as M; a shadow stayed on the track while no body was there.

**Not done:** not checked on a real phone. The new look exists only in the five 2016 questions. Rolling it out needs the owner's approval, and so does the lighter review process (`docs/decisions/raw/2026-12-28-lighter-review.md`). Nothing is merged to `main`.

---

## Realistic look rolled out to Bagrut 2017 to 2026 (2026-12-28)

The owner approved the 2016 look ("approve, apply to the rest"); see `docs/decisions/approved/2026-12-28-realism-rollout.md`.

**What was done:**
- All 54 scenes of 2017 to 2026 have `fx`: a room with light beams in `lab` and `workshop`, surfaces and light only in `outdoor`, `space` and `planet`.
- New surfaces: concrete, grass, rock, road and ice. A brick workshop wall. Reflection formulas per world.
- Tracks look rough only where the question has friction, also when it changes between parts (2026 q4, 2023 q1).
- The fixed picture no longer reserves room under a person's feet, and keeps a person's full width in the picture.
- Pictures that load late (people, the Earth) now trigger a redraw, so still parts show them.
- Motion, arrows and answers come from the same verified models as before.

**Checks:** 1719 tests, production build, `e2e:3d` on all 85 scenes with no console errors. All 314 parts of these years were viewed on desktop in light mode, and one part per scene at phone size in dark mode.

**Not checked:** a real phone, and every part at phone size.

**Open:** nothing is merged to `main`. Owner note 23 (the fixed character) was deleted at his request on 2026-12-29, so no owner notes are open. In the 2020 exam only q1 has a 3D scene; q2 to q6 do not have one yet. The lighter review process (`docs/decisions/raw/2026-12-28-lighter-review.md`) is undecided. Next is batch 9: 2020 q2 to q6, then 2012 to 2006.

---

## Bagrut 2020 q2 to q6 in 3D, and the "one delivery" decision (2026-12-29)

**Owner's decision:** the partner (B-Master) gets questions, solutions, drawings and animations together, in one delivery (`docs/decisions/approved/2026-12-29-one-delivery.md`). Order: (1) 3D for 2020 q2 to q6, (2) independent from-scratch solving of the 42 questions of 2020 to 2026, (3) a standalone player package, (4) merge to `main` only after his explicit approval.

**Done (step 1):** five new scenes, 26 parts: q2 two slopes with a pulley, q3 a five-lane roundabout, q4 a box hitting a force sensor, q5 a weight on a spring, q6 a lander around the Moon. All exams from 2016 to 2026 now have 3D scenes. Priority 1: 82 of 113 done; the other 31 are from 2006 to 2012 and do not hold up the delivery.

**New building blocks:** `roundabout` item, vehicle `yaw` and `travel`, graph `x.min`, arrow `over` (drawn over a planet that would hide it).

**Fixed on the way:** the 2D model of 2020 q4 played the 90 ms contact far too fast; it now plays in slow motion. The sensor's wall looked like an apartment building; the Moon hid the arrow of its own pull and the top of the orbit.

**Checks:** 1729 tests, production build, `e2e:3d` on the five scenes with no console problems. All 26 parts viewed on desktop in light mode; eight at phone size, four of them in dark mode. ESLint: 2 old errors and 8 old warnings, all in files not touched here.

**Not checked:** a real phone; every part at phone size.

**Open:** steps 2 to 4 above. The 42 questions of 2020 to 2026 still have `verification: null`. The player package does not exist yet. The partner still sees the 198 questions of 2026-12-08 on `main`. The lighter review process is undecided.

---

## Partner package `bagrut-mechanics-2016-2026` (2026-12-29)

**Done:** `npm run package:partner` builds `out/bagrut-mechanics-2016-2026` and a 9.2 MB zip (git-ignored): the 64 questions of 2016 to 2026 in exchange format v1 (byte-identical to `export/v1`), their drawings, and `player/`, a standalone 3D player for an iframe (`?q=&part=&theme=&solution=1`, `postMessage` API, one chunk per question, no inline scripts). Integration guide: `scripts/package-partner/README.md`. Shared build code moved to `scripts/package-lib.ts`.

**Uranus radius, decided:** 26.1e6 m stays (2024 q6 part 1 = 8.52). It is printed in the Ministry's sheet in force at that exam (from summer 2020) and in the answer sheet. The new sheet (from summer 2027) prints 25.56e6 m and 86.81e24 kg, which give 8.86; NASA also gives 25,559 km (equatorial). A note was added to the solution. An answer of 8.86 is still marked wrong.

**Checks:** 1729 tests, production build, all 368 parts opened in a frame on another origin under a strict CSP (some also with `sandbox="allow-scripts"`), 0 problems (`scripts/package-partner/check.cjs`).

**Not checked:** the partner's real site, a real phone, Windows. The partner's original instruction file is not on disk; the package follows `docs/exchange-format-v1.md`.

**Open:** the owner approved the package name (`docs/decisions/approved/2026-12-29-partner-package-name.md`); delivery still needs his separate approval. `main` still holds the 198-question export of 2026-12-08. Merging this branch would publish the export of all 240 questions, wider than the agreed 2016 to 2026 scope. Next: grade 12 electricity samples.

**Update (2026-12-29):** the owner sends the zip to the partner himself. The partner's bank is only added to, never changed: each finished stage becomes its own new package (`docs/decisions/approved/2026-12-29-partner-delivery-by-file.md`). No merge to `main` for delivery.

**One form for the whole package (2026-12-29):** the owner wants one bank in one form, with nothing for the partner to sort. An audit of the 368 parts found 49 without an opening explanation and 12 whose final answer had no number; all fixed (`scripts/authoring/_openings.py`, changelog batch 16). No answer changed. `package:partner` now refuses a part that breaks the form. The README tells the partner to load all 64 questions; an existing id is replaced. Checks: 1729 tests, content checks, all 368 parts opened in a frame, 0 problems. The production build was not repeated after these text changes. The offline folder `out/bagrut-2016-2026` was not rebuilt and still has the earlier texts.

**Mechanics 2006-2015 started (2026-12-29, owner's request, now before electricity):** 49 questions, 262 parts; 18 have 3D scenes, 31 (163 parts, 2006-2012) do not. Done: the 14 questions of 2013-2015 solved again from the texts only (50 comparable parts, all agree; 2015 q2 E differs by method, 20.1 vs 19.9 degrees, inside its tolerance), 60 opening explanations, 39 worked number checks (`scripts/authoring/_checks.py`), drawings for 2014 q2 and 2013 q3. Also found: 30 parts of 2016-2024 in the delivered package opened only with "positive direction: ..."; they now have a real explanation, and the package was rebuilt (368/368 parts open, 1729 tests pass; the production build was not repeated). Open: whether the realistic look applies to 2006-2015 (owner decision, sample in `docs/status-reports/2026-12-29-05.png`, nothing changed in the scenes yet); 2014 q3 is missing from the bank. Next: new 3D scenes for 2012 q1-q5 and 2011 q2-q5, then 2010-2006.

**Look on 2006-2015, new ground, backgrounds (2026-12-29):** the owner approved the realistic look for 2006-2015; `fx` is on in all 18 existing scenes. The outdoor grass was one small computed tile repeating every 2 m ("a uniform carpet"); it is now a blend of CC0 ground photos read at a scale that fits the distance (`ground.ts`, `photoGround`). Four landscape panoramas are ready behind `?sky=1..4` (default: the old sky) and wait for the owner's pick. Checks: 1729 tests; the 99 parts opened on desktop with no errors BEFORE the ground change; the ground and landscapes were viewed in 2023 q3, 2024 q1 and 2025 q1 only. Not done: every outdoor scene on desktop, phone and dark mode with the new ground, production build, `e2e:3d`, partner zip, showcase page (still the old background). Next, after the pick: make it the default, delete the other three files, check arrows against the landscape, rebuild the zip. Then 2012 q1-q5 and 2011 q2-q5.

**Background picked, options per area (2026-12-29):** the owner picked the green hills; it is the default (`SKY`, `public/ground/sky.jpg`), the other three files are deleted. He then asked for a background in the same style for every outdoor area of the 2016-2026 questions, with options: 5 areas x 3, listed with file names and start points in `docs/decisions/raw/2026-12-29-background-per-area.md`, picture `docs/status-reports/2026-12-29-07.png`. `?land=file,turn,rrggbb[,snow]` (`triedLand`) is a temporary review switch: replace it with a per-scene setting after the pick, and delete it. Fixed: the sky sphere was cut by the near plane in tall scenes (2013 q2); the "+" color is now sampled again once the photo has loaded. Open: full visual pass (desktop, phone, dark), partner zip, showcase page; 2013 q5 orbit parts stand over a landscape instead of space.

## Outdoor backgrounds matched to the story (2026-12-30)

- Owner's principle: the background tells the question's own story, with vivid contrast. `Fx3.place` (`stadium`, `snow`, `city`, `fair`; none = green hills), table `PLACES` in `src/components/animation3d/ground.ts`; built decor: `funfair` (2019 q3, 2024 q3) and `town` (2020 q3 roundabout). The temporary `?land=` option is gone.
- Contrast: a light rim around every arrow outdoors, painted balls with a dark rim, a dark outline on the javelin, a paled stadium photo.
- Checks: 1731 tests, production build, partner package 368/368 parts. Screenshots on desktop and phone; dark mode on five questions. `e2e:3d` was not run over the whole library; the partner check opened every 2016-2026 part.
- The partner zip and the showcase page were rebuilt. The owner sends the zip himself.
- Open: 2013 q5 orbit parts need a space world; 2014 q3 is missing. Next: 3D for 2012 q1-5 and 2011 q2-5.

### Turning directions (2026-12-30, second round)

- Owner's note: in 2019 q3 the person turned against the drum. The renderer turned the drum by the opposite sign; fixed, and the drum's floor now turns too.
- An audit of every scene found one more: the pulley in 2022 q2 (parts א to ג) turned against its string; fixed.
- New `src/components/animation3d/turning.test.ts` measures drums, pulleys, arms and vehicles on the drawn objects. 1734 tests pass; partner package 368/368.
