# "100 בפיזיקה" (100bephysics): the whole project in one file

Written by Claude Code on 2026-12-15, for the owner and for Gemini (or any other AI assistant that picks up the work).
This one file covers everything done so far: what the project is, how it is built, every stage and round, every decision the owner made, what is open, and what comes next.
If anything here conflicts with `CLAUDE.md`, **`CLAUDE.md` wins**. It is the live decision log (in Hebrew).

---

## 0. Quick facts

| Item | Value |
|---|---|
| Owner | A physics teacher, not a developer. Speak to him in simple Hebrew, step by step, with no code and no HTML tags in chat |
| Repository | `yovelm3/100bephysics` on GitHub |
| Live site | https://100bephysics.vercel.app (auto-deploys from every push to `main`) |
| Hosting | Vercel, team `yovel6`, project `100bephysics`, servers in Dublin (`dub1`) |
| Database | Supabase project `100bephysics`, ref `tizopvycienggfrmghwe`, region `eu-west-1` |
| Content | 198 mechanics questions from past Israeli bagrut exams, all verified |
| Delivery to students | Through the partner site **B-Master**, from the export folder `export/v1/` on `main` |
| Current work | 3D animations, on branch `claude/3d-animations-pilot`. **Not merged to `main`** |
| Latest commit on that branch | `b623c2b` (3D batch 1), plus this document |
| Language of the site | Hebrew, right-to-left. Formulas, numbers and units are left-to-right (KaTeX or `.ltr`) |

### Branches
- `main`: the live site and the B-Master export (last content commit `f0f1616`).
- `claude/data-batch-01` … `claude/data-batch-13`: the 13 data-verification rounds (all merged into `main` on 2026-12-08).
- `claude/export-bmaster-v1`: the first export (merged).
- `claude/3d-animations-pilot`: the 3D pilot and 3D batch 1. **Do not merge to `main` without the owner's word.**

---

## 1. What the project is

A subscription site where Israeli high-school students practise physics for the bagrut exam (later also "mechina", the pre-university preparatory program). It starts with mechanics.

The core idea:
1. **Real exam questions**, one per page, laid out like the owner's own source files ("1987 שאלה 1", one dense data paragraph, parts א, ב, ג…).
2. **Answer checking on the server**, part by part, with clear feedback ("check the direction", "check the units").
3. **A full worked solution** in a 3-column table: "מה עושים" (what we do), "למה" (why), "חישוב" (calculation). "Why" is the important column and is never empty.
4. **An animated drawing for every part**, which explains the part but **never shows the answer**.

The full original spec is `docs/spec.md`. The approved solution example is `docs/solution-format-example.md`.

---

## 2. Technology

- **Next.js 16** (App Router, Cache Components). **Breaking changes vs. older versions**, so read `node_modules/next/dist/docs/` before writing code. Examples: `proxy.ts` replaces middleware. A page that reads cookies needs `export const instant = false` or `<Suspense>`.
- **TypeScript**, **Tailwind 4**.
- **Supabase**: Auth (verified email), Postgres with Row Level Security (RLS), Storage.
- **Vercel** for hosting.
- **KaTeX** for formulas, rendered on the server (`src/components/Math.tsx`).
- **three.js** for the 3D animations.
- **Vitest** for tests (`npm test`), **Playwright** for browser checks and screenshots.
- Other dependencies: `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `server-only`.

### Folders
| Folder | What is in it |
|---|---|
| `src/app` | Pages and API routes |
| `src/components` | UI components (`ExercisePlayer`, `SolutionSteps`, `Math`, `animations/`, `animation3d/`) |
| `src/lib` | Logic: answer checking, devices, access, content schema, B-Master export, 2D animations (`animations/`), 3D scenes (`animations3d/`) |
| `supabase/migrations` | Database: tables, RLS, SQL functions. **A new file for every change; never edit a file that already ran** |
| `supabase/email-templates` | Hebrew email templates to paste into Supabase |
| `src/test` | Database tests against in-memory Postgres (PGlite), including RLS and the device limit |
| `content/bagrut/<topic>/*.json` | One file per question. `content/topics.json` is the topic tree |
| `scripts/` | `content.ts` (check content, make SQL), `authoring/` (writing questions), `verify/`, `export-bmaster.ts`, `generate-changelog-pdf.mjs` |
| `export/v1/` | The export for B-Master (198 questions, 181 figures, `manifest.json`, `topics.json`) |
| `e2e/` | End-to-end browser checks against the live site |
| `docs/` | Owner guides, decisions, reports |

### Commands
```bash
npm run dev            # local server
npm test               # all tests (1247 at last run)
npm run build          # full build; "prebuild" first runs the content check and the animation/answer tests
npm run content:check  # check every content file
npm run content:sql    # make the SQL to import content
npm run export:bmaster # write export/v1/
```

### Fixed rules (from `CLAUDE.md`)
- Secret keys only in environment variables (`.env.local` and Vercel settings), never in code or GitHub. List in `.env.example`.
- Phone first.
- Permissions are enforced on the server and in RLS, not only in the UI.
- **A locked exercise and a correct answer are never sent to the browser.**
- Never invent names of question groups or tricks; the owner chooses them.
- g = 10 m/s² unless the question says otherwise.
- **Ask the owner before deleting data or changing anything that is live.**
- Stop at the end of every stage and show the owner.
- When the owner writes "הערה:" (note:), add it to `docs/owner-notes.md` with a date and confirm.
- Save to GitHub after every working stage.
- At the end of every job: update `docs/ai-handoff.md` (English, for Gemini) and write a new status report `docs/status-reports/YYYY-MM-DD-NN.md` (simple Hebrew, no code), commit, push and send both to the owner.

---

## 3. Build history, stage by stage

### Stage 1: skeleton (done)
- Project set up, deployed on Vercel, auto-deploy from `main`.
- Design chosen: **"Mint and Sun" palette** with the Heebo font.
  - Background `#f3fbf7`, surfaces `#ffffff`, text `#133328`, secondary text `#48665a`, lines `#cfe9dd`.
  - Brand accent mint-teal `#0f766e` (top bar, headings, links, focus).
  - Main buttons in sun-yellow `#ffc83d` with dark text `#2b2100`.
  - Every text/background pair checked for WCAG AA. Body text 16 px (18 px on phone), large buttons.
  - The dark slate-and-gold look was rejected ("feels like an investment site").

### Stage 2: sign-up and subscription (done, checked on the live site: 44/44 in `e2e/stage2.cjs`)
- Supabase Auth with verified email. The owner's account is admin.
- **Tracks:** at sign-up the student picks "high-school student" (`highschool`) or "mechina student" (`mechina`), saved in `profiles.track`. Only an admin can change it (`admin_set_track`).
- **Subscriptions:** table `subscriptions`. Manual from the admin panel (3 months from today) or after payment (`apply_payment`). Access is decided by `has_access()`.
- **Payments:** a `PaymentProvider` interface in `src/lib/payments`, only `manual` exists.
- **Device limit:** a random ID in an httpOnly cookie `bp_device`, backed up in localStorage. `getAccess()` in `src/lib/access.ts` registers the device on every protected page. The 6th device locks the account. Admins are never locked. Only an admin unlocks (optionally clearing the device list).
- **Permissions:** a student can only read their own rows (RLS). Every change goes through SQL functions (`register_device`, `admin_*`, `apply_payment`) that check permission themselves.
- Advisor warnings about SECURITY DEFINER functions reachable by `authenticated`/`anon` are intentional: every `admin_*` checks `is_admin()` itself, and `is_admin`/`has_access` return false for guests.

### Stage 3: content and practice (done)
- **A. Content infrastructure:** `content` migration, topic tree, schema in `src/lib/content/schema.ts`, `content:check` / `content:sql`.
- **B. Exercise page and answer checking** (checked live: 37/37, `e2e/stage3.cjs`):
  - `/exercise/[id]` with `ExercisePlayer`.
  - Checking on the server in `/api/answer` (`src/lib/answer-check.ts`), solution from `/api/solution`.
  - Attempts saved in `attempts`.
  - **Free trial:** a signed-up user without a subscription unlocks 2 exercises of their choice (with animations and full solution). On the 3rd, an invitation to subscribe. A guest sees only the landing page and the locked list.
- **C. Importing all mechanics questions:** 198 questions from the owner's 7 PDF files (one per topic), written in `scripts/authoring`, compared to the official answer sheet (`compare_key.py`), double-checked (`scripts/verify`). All 198 were later rewritten by the solution rules in `docs/solution-rules.md`.
- **D. Locked library list and landing page:** done.
- **E. 2D animations for all 198 questions:** done (see section 6).

### Stage 4: handover to B-Master (2026-12-08)
- The content is served to students through the partner's site, **B-Master**, from `export/v1/` on `main`.
- **Cancelled by the owner** (do not suggest them again unless he asks): emails (Resend and a domain), payment company and pricing, landing page and images, device reset and sign-up flows, chat, progress tracking, "what I learned", free search, help from the author, payment.
- **Exception (2026-12-09):** the owner asked again for a live AI tutor chat next to the question, for later (see section 10).
- Answer to the partner's questions: `docs/bmaster-partner-response.md`. Partner brief: `docs/bmaster-partner-brief.md`.

---

## 4. Content: the 198 questions

### Topics (approved, in bagrut order)
| # | Topic | Sub-topics | Questions |
|---|---|---|---|
| 1 | Kinematics | straight-line motion, motion graphs, free fall and vertical throw, horizontal and oblique throw | 37 |
| 2 | Dynamics | Newton's laws and force diagrams, friction, inclined plane, systems with strings and pulleys, springs | 39 |
| 3 | Circular motion | uniform circular motion, horizontal circle, vertical circle | 26 |
| 4 | Impulse and momentum | impulse and change of momentum, conservation of momentum, collisions | 28 |
| 5 | Work and energy | work and the work-energy theorem, conservation of mechanical energy, friction work, power | 16 |
| 6 | Gravitation | law of gravitation, satellites and orbits, Kepler's laws, energy in a gravitational field | 32 |
| 7 | Harmonic motion | spring oscillator, pendulum, energy in harmonic motion | 20 |
| | **Total** | | **198** |

- All source files belong to the bagrut pool (approved). They include multiple-choice questions ("שאלון השלמה") and "draw"/"explain" parts that are not auto-checked.
- **The PDF source files are not stored in the repo.** In a new conversation, ask the owner to upload them again.
- Each question file: `content/bagrut/<topic>/<id>.json`. Correct answers and solutions go to the table `part_answers`, which only the server reads.

### Answer checking (`src/lib/answer-check.ts`)
- Correct if equal to the exact answer after rounding to the number of significant figures the student wrote, with **at least 2 significant figures** (27.39 → 27.4 and 27 are correct, 28 is not).
- Fewer than 2 significant figures: a message, and it is not counted as a wrong attempt.
- An exact answer with one significant figure (like 0.5) is correct as written.
- 2% tolerance only in parts marked for it.
- Opposite sign: "check the direction". Off by ×10/100/1000: "check the units".

### Solution format and writing rules (`docs/solution-rules.md`)
- 3-column table; on a phone each row is a card. A short explanation before each part, a final answer at the end, a check row in another way when possible. Solve with the tools of the chapter the question belongs to.
- All solution rows in one color (the green/red highlighting was cancelled).
- When a mass cancels: first the full force equation, then a separate row "divide the force equation by the mass" with the reason.
- An extra explanation (e.g. an analogy from the answer sheet) goes at the end, in a row starting "* דוגמה נוספת למי שרוצה:".
- A part that asks to draw a table, graph or diagram gets the final drawing in the solution (`{draw: svg, caption}`).
- Rules 14–21 (from the data rounds): explicit positive direction in every part (upwards in throws, unless the question fixes it); the name of Newton's law in every force equation; capital V for speed; in radial equations "Newton's second law along the radial axis, positive towards the centre"; in momentum conservation, why the net external force is zero; in energy parts, the reference level and why mechanical energy is or is not conserved; potential energy zero at infinity in gravitation; key points for every "explain" part; yes/no parts as a choice.
- Force names by type; equations from the official formula sheet (`docs/formula-sheet-notation.md`).
- **Parts like in the exam:** a numbered sub-part that needs its own answer is a separate part (ב1, ב2); a list of options inside a part stays one part. A part whose answer is an expression is a choice of 4 full formulas. Ask the owner before merging split parts (in 1995 q1 he asked to merge ג1–ג3 into one ג).
- **Review notes for the owner** are in simple Hebrew without formulas or abbreviations: first line is the kind ("אי-התאמה לדף התשובות" / "הבדל" / "צריך החלטה שלך" / "הנחה שלי"), then "בדף התשובות:", "אצלי:", "למה:", "מה לבדוק:". Say "דף התשובות", never "מפתח". Texts in `scripts/authoring/_review_notes.py`.

### Approval flow
- The owner approves on the site: on the question page (as admin) there is a review note and a button "אשר ופרסם"; all drafts are listed at `/admin/review` (mismatches with the answer sheet first). SQL: `admin_set_exercise_status`.
- Re-importing from files does not cancel an approval given on the site.

### Portable schema (in every question)
- `level` (`high-school` / `mechina`, matches `pool`), `highSchoolChallenge` (matches `openToHighschool`), `media3dUrl` (currently `null`), `verification` (round and date).
- **Who sees what:** high-school sees all `high-school` questions plus `mechina` questions marked `highSchoolChallenge`; mechina sees everything. Enforced in RLS (`my_track()`) and in code (`visibleToTrack`). Counts, search and recommendations count only what the track sees. No "bagrut"/"mechina" label on an exercise; source (year and number) shown only on bagrut questions; the student's track name is never shown.

---

## 5. The data-verification rounds ("data first" mode, 2026-12-02 → 2026-12-08)

The owner paused animation work so the question bank would be mathematically verified first. Work was done in rounds of 12–15 questions on branches `claude/data-batch-NN`. For every part: an independent solution from zero **before** comparing to the stored answer and the answer sheet; then rules 14–21. Every change was logged in `docs/changelog-data.json`, and from there `docs/changelog-he.pdf` / `docs/changelog-he.md` (`node scripts/generate-changelog-pdf.mjs`) and the `verification` field.

| Round | Topic | Questions | Main findings |
|---|---|---|---|
| 1 | Kinematics | 12 | All stored answers correct. **Answer-sheet error:** 1995 q1 ב, ג, ה (speed 0.72 not 0.6, acceleration 12 not 6) |
| 2 | Kinematics | 15 | All correct. Answer-sheet error 1999 q1 ב (0.96 not 0.8). Vertical axis flipped upwards in 2004 q1, 2005 q1; kept downwards in 2001 q1 because the question fixes it |
| 3 | End of kinematics, start of dynamics | 15 | All correct. Axis flipped in 2013 q2; kept downwards where the question or graph fixes it (2012, 2014, 2018 q1) |
| 4 | Dynamics | 15 | All correct. In pulleys the positive direction is set per body (rule 15) |
| 5 | End of dynamics | 19 | Fix: 2016 q2 ו → 1.0 kg (was 1.0174). Difference kept by owner: 2009 q2 ד (statement 3, as in the answer sheet). Both approved 2026-12-02 |
| 6 | Circular motion | 13 | All correct. Radial-axis sentence everywhere (rule 16) |
| 7 | End of circular motion | 13 | All correct |
| 8 | Impulse and momentum | 14 | All correct. Difference kept by owner: 1992 q2 ג (jump speed relative to ground) |
| 9 | End of momentum | 14 | All correct. 2013 q4 ג tolerance 5% → 10%. Linking text (`intro`) as in the original exam in 9 questions |
| 10 | Work and energy | 16 | All correct. Missing height of point D (1 m) added to the 2014 q4 figure. 2005 q5 ה decision opened (spring vs. rubber rope) |
| 11 | Gravitation (first 16) | 16 | All checked values correct. Three display fixes. New force-diagram helper `orbit_fbd` |
| 12 | Gravitation (last 16) | 16 | 2015 q5 ד now accepts 15 (and 15.6). 1984 q3 ב and 1992 q5 ב1 confirmed as answer-sheet errors |
| 13 | Harmonic motion | 20 | 1993 q5 ב now two boxes (1.2 s and 0.83 Hz). **2005 q5 ה closed: a spring, so the rise is half a period, 2.43 s** |
| 14 | All | — | Part structure as in the original exam; expressions as multiple choice. **Merged to `main` 2026-12-08** |

**Result: 198/198 verified. Every open decision on questions is closed.**

---

## 6. The 2D animation system (all 198 questions)

- Files: `src/lib/animations/q/<id>.ts`, registered in `q/index.ts`. Kits in `kits.ts`: `graphMotion`, `storySpec`, `trackMotion`, `spinMotion` with `gm`, `collision`, `springApart`, `radialMotion` (RK4, optional second body). Helpers `q/_space.ts`, `q/_shm.ts`. Components in `src/components/animations/`.
- **Working method (mandatory for every question):**
  1. The question text is the script: every sentence becomes an event with a time.
  2. Two independent builds: (1) closed formulas (`formula()`), (2) a step-by-step simulation that detects events from the state and finds unknowns by search (`simulation()`).
  3. Compare every event (time, place, size) and their order (`verifySpec`). The animation is shown only if everything matches; otherwise it is blocked.
  4. A self-check dialogue: for every sentence in the question, how and when it appears.
- One clock from the start of the story. Hard-to-see moments get a label ("מתחיל לרוץ!").
- **The animation explains and never solves (owner decision):** never the answer or computed values, not even after solving. What is asked is marked in orange ("v = ?").
- `specs.test.ts` compares the two builds at every event and checks values against the answers. `prebuild` runs these tests, so a build with an unverified animation fails.
- **2D pilot (2026-11-25):** 7 questions upgraded (one per topic: 2009 q1, 1999 q2, 2007 q4, 1988 q2, 2010 q4, 1996 q5, 1990 q4) with short pauses at key moments and a label strip at the top.
- 2005 q5 ה updated to the spring decision: the part runs from the lowest point to the highest, exactly half a period.

---

## 7. The B-Master export

- Contract: `docs/exchange-format-v1.md`. Code: `src/lib/content/exchange.ts`, `scripts/export-bmaster.ts`. Starting point: `src/lib/content/portable.ts`.
- `npm run export:bmaster` writes `export/v1/`: `manifest.json` (format version 1, subject physics, export date, source commit, question count, SHA-256 of every file, list of CSS variables used by figures), `topics.json`, `questions/<id>.json` (198), `figures/<id>.svg` (181).
- Exports only `published` questions without `needsReview`. `reviewNotes` is not exported.
- After every published content change: commit the content, then export and commit the folder.
- Question IDs, part `label`s and topic IDs never change after export.
- Figures use no fixed colors, only `var(--d-...)` (checked by `content:check`).
- `source.reworded: false` in v1 (light rewording may come later, without changing physics, numbers or parts). `source.origin: "ministry-bagrut"`, except `bagrut-1980r-q2` ("Rehovot"), marked `other` (`ORIGIN_OTHER`).
- **Stage 2 of the partnership:** a standalone animation-player package for B-Master (not started).

---

## 8. The 3D animations (branch `claude/3d-animations-pilot`)

### Architecture
- **Pure scene layer, no DOM:** `src/lib/animations3d/` (`types.ts`, `math.ts`, `scenes/_kit.ts`, `scenes/<id>.ts`, registered in `scenes/index.ts`). A scene returns a list of items for every moment: body, spring, arrow, label, measure line, ground, pulley, track, planet, person, vehicle.
- **Rendering only in** `src/components/animation3d/` (`primitives.ts`, `Viewport3D.tsx`, `Player3D.tsx`, `environment.ts`, `actor.ts`, `registry.ts`). No dependency on sign-up or the database.
- Review pages: `/demo/3d` (list) and `/demo/3d/<id>`.
- **Physics only from the verified 2D model:** every scene is built on the same question's 2D `spec` (`base`). Positions and speeds come from `base.formula()`, which was checked against the simulation. Part windows, captions, the hidden clock and the stops at key moments come from the 2D. One scale per metre (`k`) for the whole scene.

### The top rule (owner decision 2026-12-14): the animation comes from the maths
Every motion (path, peak, meeting point, stopping height, speed and timing) comes exactly from the verified equations. No number "by eye". A visual change of scale is allowed only when documented in code and in `CLAUDE.md` (e.g. an enlarged person so they are visible on a phone), and only if it does not change what the question says. A stopping height above the ground is drawn so the feet stop exactly there, with a dashed measure line. Every part has an automatic test that the body is at the model's position and that stops, peaks and meetings have the question's values.

### The 11 fixed rules (2026-12-10)
1. The animation never solves: no answer and no computed value on screen.
2. Arrow length: known quantities in exact proportion (`exact`); asked quantities in fixed length (`asked`, drawn dashed). **Final owner approval 2026-12-09.**
3. A part where bodies are at rest: a still picture (`still`), no play button, only rotate and zoom.
4. Less clutter: a big clear name on each body; on the drawing only vectors and positive directions; data and "what is asked" in the side panel (`panel`). Every number in the panel must appear in the question text (tested).
5. A part that does not ask about a specific moment: continuous animation (`continuous: true`).
6. When an arrow disappears, its label disappears too. Labels never cover each other, a small body or another arrow (`layoutLabels`).
7. "Will … happen?" parts: the body stops and two identical see-through copies show both options with no hint (2007 q4 ה; their physics is tested).
8. The caption above the play button: a simple, real explanation in teen language, different in every part (tested). A special note: `note`.
9. Force diagrams clear even without experience: one arrow per force from its point of action, no overlapping arrows.
10. Real look: materials and surroundings that fit the story.
11. Standalone player: no sign-up, no database, colors only from CSS variables (`var(--d-...)`).

### The 8 mandatory rules (2026-12-13), applied retroactively to every part of every question
1. **Fixed camera that sees the whole path:** level and from the front (or from above for a flat orbit like 2015), holding the whole path and all structures from the start of the part, from the first frame. No automatic pan or zoom; the student can still rotate and zoom by hand. Default `fit` (`fitPoints`, `structurePoints`); refits on screen-shape change until touched. **A following camera only with explicit owner approval: only 2009 q1 ב and all of 2007 q4.**
2. **Phone (375 px) and a free bottom strip:** the whole path and all bodies visible in the first picture on a phone (4:5). Enlarging a person or body is allowed only when it hides no data of the question. The bottom 64 px stay free for the view buttons.
3. **"Hide arrows / show arrows" button** in every part (force, velocity and acceleration arrows and their labels; axes, "+" and rings stay).
4. **Highlight only when it helps (updated 2026-12-14):** what is asked is orange with a fixed `= ?` badge, no animation. Extra highlight only to tell parts apart or mark a small body: the flashing rope when tension is asked (1999 q2), the orange test spring (2005 q5 א), the orange normal force (2007 q4 ב), an orange ring only when several bodies must be told apart (the two balls in 2009, the two crates in 1999). **Never a ring around a person or around the only body in the scene, and never a ring over a measure line.**
5. **The body's name on the body:** on a solid body (crate, block) the name (`A`, `B`) is painted on the front face (`onBody: true`, colors `--d-stamp`, `--d-stamp-ink`). Mass stays in the data panel. Small bodies (ball, space station) keep a side label.
6. **Clean labels and one axis:** compact labels on a see-through halo (`--d-halo`); a colored "pill" only for what is asked. The positive direction is drawn once per scene (margin `axis`, or one curved arrow over a pulley), never "+" beside every body.
7. **Equilibrium or force comparison: big forces, small velocity** (`scale` per part, still in exact proportion). In 2005 q5 ד the scales were swapped.
8. **Light, dark and standalone player:** high contrast in light and dark mode (`data-theme="dark"`), on desktop and phone. All colors from `--d-*`. `src/lib/animations/engine.ts` does not depend on the browser (tested).

### Other fixed 3D decisions
- **Fixed color palette (light/dark):** crimson `#DC2626`/`#EF4444` applied and net force; cobalt `#1D4ED8`/`#3B82F6` velocity; teal `#0D9488`/`#14B8A6` normal, tension, spring; amber `#D97706`/`#F59E0B` weight; violet acceleration; orange what is asked.
- **Figure vs. background:** floors, walls and sky never share a color or material with bodies, pulleys, tracks or springs. Worlds: `outdoor` (sky, clouds, grass), `workshop` (dark concrete, brick, steel windows; 1999 q2), `lab` (light tiles; 2007 q4), `space` (stars), `planet` (rock floor, black sky; batch 1). All drawn in code.
- **Materials:** oak or walnut crates with iron corners, `building`, `steel`; balls and a space station; anodised pulley with spokes and chrome axle; graphite track with chrome rails; chrome spring with a fixed number of coils and wire thickness (only the pitch changes; a slack spring bends at the right length, `slackFor`); lattice tower. Earth: NASA Blue Marble with atmosphere (`public/textures`). Zoom goes to the mouse pointer.
- **Person (`actor`):** the site mascot (apple / robot / young scientist) was **rejected for now**. In its place a realistic person (`actor.ts`) behind a swappable `CharacterActor` interface: natural proportions, face and hair, everyday clothes, hands that grip the target (2-bone IK), poses `stand`/`reach`/`fall`, bungee harness.
- **Asked tension:** the rope itself flashes between crimson and a bright white-amber (`--d-flash`), about 1.5 times a second, even when paused (`pulse: true`). The `T = ?` badge stays still. With "reduce motion" the rope stays crimson and thick.
- **Labels:** maths in KaTeX left-to-right, Hebrew right-to-left, never in the same string (`texAfter` for a formula after words). An arrow's label starts at the arrow's tip.
- **Camera:** smooth rotate and zoom (OrbitControls) and a big button "מבט צד (2D)" (in an orbit: "מבט מלמעלה (2D)") that returns to the textbook view in one click.
- **Part options (`Part3`):** `still`, `continuous`, `holds`, `to`, `pace`, `scale`, `views`, `follow`, `caption`, `note`, `fine`, `panel` (with `graph` in batch 1).

### History of the 3D work
| Step | Date | What happened |
|---|---|---|
| Pilot start | 2026-12-08 | 5 pilot questions: 2009 q1, 1999 q2, 2007 q4, 2005 q5, 2015 q5 |
| 1 | 2026-12-10 | Full pilot upgrade: realistic person, palette, worlds, the 11 rules, per-question fixes (`7633363`) |
| 2 | 2026-12-11 | Following camera and real proportions (`f5da9ee`) |
| 3 | — | Read-only reports (sync report, B-Master spec check) |
| 4 | 2026-12-13 | Owner's final pilot fixes: fixed `fit` camera, phone first, arrows button, highlights, labels, per-question fixes (`bbb417a`) |
| 5 | 2026-12-13 | Last 3 tweaks; **pilot approved** for 1999 q2, 2009 q1, 2015 q5 and 2005 q5 א, ב, ד, ה |
| 6 | 2026-12-13 | Retroactive audit: all 8 rules in every part of all 5 pilots (`scenes.test.ts` "retroactive audit") |
| 7–9 | 2026-12-14 | 2005 q5 ג: a close view was tried and **rejected**; back to the whole-tower picture from t = 0, the jumper enlarged to 3.3 m, his feet stop exactly 2 m above the ground, dashed "2 m" line |
| 10 | 2026-12-14 | No orange rings around a person or a single body (removed from 2005 q5, 2015 q5, 2007 q4) |
| 11 | 2026-12-14 | **Production batch 1** (below), commit `b623c2b` |

The pilot is approved; do not change it without the owner's request.
Also done: in 2009 q1 ה the given speeds appear only at the throw moment and point, marked "ביחס לקרקע" (relative to the ground), beside the asked "ביחס לציר y*", and "B itself rises" near B.

### Batch 1: the first 10 kinematics questions (2026-12-14, waiting for the owner's review)
IDs (review at `/demo/3d/<id>`):
`bagrut-2015-q1`, `bagrut-2002-q1`, `bagrut-2008-q1`, `bagrut-2011-q1`, `bagrut-2016-q1`, `bagrut-1980w-q2`, `bagrut-1984c-q2`, `bagrut-1981-q1`, `bagrut-1984-q1`, `bagrut-1988-q1`.

- **New shared pieces:** a `vehicle` item (car, truck, police motorcycle with rider, lab cart, rocket with a flame while the engine burns, cat); the `planet` world; the question's own graph in the side panel (`panel.graph`, only printed numbers, tested); the positive-direction arrow in the top-left corner for horizontal motion; `road` and `measure` in `_kit.ts`. The side panel now uses `--d-paper` / `--d-label`, so it is readable in dark mode (also in the pilots).
- **Documented enlargements (rule 2):** 2002 car 56 m, motorcycle 40 m; 2008 car 32 m, motorcycle 24 m; 2015 trucks 14 km; 2016 cat 1.8 m, toys 60 cm; 1980w ball 70 cm; 1981 rocket 800 m (110 m in ג, ד); 1984 rocket 260 m, plus an enlarged spring scale beside it in ה; 1988 cart 3 m. The model's point is the middle of the body (rocket: bottom of the nozzle), tested at every moment.
- **2016 ד:** a weight arrow from the toy's middle went into the floor, so the forces are drawn on a larger see-through copy of the toy above it, moving with it, with a dashed line and the caption "תרשים כוחות".
- **Measure lines and axes always above the ground** (fixed in 2002 and 1988).
- **Tests checked:** meetings, stops and peaks (e.g. 2002 catch at 17.5 s / 612.5 m; 2008 at 15 s; 1981 burnout 900 m at 10 s, top 9000 m at 100 s; 1984 top 3000 m at 30 s; 1988 turns at 7 s and 16 s); known speeds in proportion, asked ones fixed; fixed camera everywhere; no rings in single-body scenes; at most one "+"; an orange ask in every part; graph numbers from the question.
- **Checks passed:** `tsc` and eslint clean; `npm test` **1247/1247**; `npm run build` passed; Playwright screenshots of every part in desktop light, dark and phone 375 px.
- **Honest limitation:** in the long scenes (2002, 2008, 2015, 1981) the vehicles and rockets are small in the whole-path picture, especially on a phone. A following camera there needs the owner's approval.
- Lab scenes look the same in dark mode on desktop (the world sets the room colors); labels and panels do switch.

### Mandatory checks before every 3D push
`npm test` and `npm run build`, **plus a visual check in three modes**: desktop light, dark (`data-theme="dark"`) and phone 375 px, as Playwright screenshots (dev server on port 3123).

---

## 9. Owner notes (`docs/owner-notes.md`)

23 notes recorded. **22 are done.** #23 (a fixed cute site mascot, apple / robot / young scientist) is **postponed** by the owner: a realistic person is used instead and can be swapped later. **No open notes right now.**

---

## 10. What is open

### For the owner
1. **Review 3D batch 1** at `/demo/3d/<id>` (desktop and phone), and decide whether the long scenes may use a following camera.
2. Upload the additional questions when he wants (they will need a pool and topic; ask before starting).

### For the AI assistant
1. After batch 1 is approved: **3D batch 2**, the next 10 kinematics questions in topic order, same rules and checks.
2. **Compare to Yoel Geva's solutions** from 2004 onwards (compare only, never copy).
3. **Light rewording** in a later export, without changing physics, numbers or parts.
4. **Animation-player package for B-Master** (partnership stage 2).
5. Small part fixes the owner set aside, until he decides to return to them.

### Future features (after the important stages)
- **Live AI tutor chat (owner request 2026-12-09):** a small window beside the question where the student talks in real time with an AI model (Gemini, Claude or another). It knows the current question, the active part and the student's previous questions, to resolve confusions like relative velocity in 2009 q1 ה. To decide before building: where it lives (here or at B-Master), text or voice, hints rather than answers, cost per student.

---

## 11. Supabase and working lessons

- Every migration is applied to the project through the session's Supabase connection (`apply_migration`) **and** saved as a file in `supabase/migrations`. At the end, check that `list_migrations` matches the folder.
- New projects do not grant table permissions automatically: every new table needs `grant select ... to authenticated` (and `service_role`) explicitly. PGlite tests grant nothing by default, to catch this.
- With two relations between tables, a PostgREST embed must name the relation: `subscriptions!subscriptions_user_id_fkey(...)`.
- Foreign keys to the profile of whoever performed an action (like `granted_by`) are `on delete set null`, so users can be deleted.
- End-to-end checks: `e2e/README.md`. Temporary test users are created and deleted in SQL.
- A local server in the Claude Code cloud container needs `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`. The container may reach `tizopvycienggfrmghwe.supabase.co` and `100bephysics.vercel.app`.
- `createClient` reads cookies first, so protected pages are never built as static.
- Solution step format: `{explain}` or `{what, why, tex, check?}`, the same in content files and in `SolutionSteps`.
- Commits end with the co-author and session lines; no model names in commits or code. No pull request unless the owner asks.

---

## 12. Document index

| File | What it is |
|---|---|
| `CLAUDE.md` | **The live decision log (Hebrew). Wins over everything** |
| `docs/full-project-handoff.md` | This file: the whole project in one place |
| `docs/ai-handoff.md` | Step-by-step English log of the 3D work, for Gemini |
| `docs/status-reports/` | Hebrew status report after every job (latest: `2026-12-15-01.md`) |
| `docs/project-summary.md` | Hebrew summary of stages 1–3 and data rounds 1–13 |
| `docs/3d-status.md` | Detailed 3D status by round |
| `docs/owner-notes.md` | The owner's notes and their status |
| `docs/owner-tasks.md` | Open tasks and future features |
| `docs/spec.md`, `docs/project-prompt.md` | The original spec and prompt |
| `docs/solution-rules.md`, `docs/solution-format-example.md`, `docs/formula-sheet-notation.md` | How solutions are written |
| `docs/exchange-format-v1.md` | The B-Master export contract |
| `docs/bmaster-partner-brief.md`, `docs/bmaster-partner-response.md` | Partner documents |
| `docs/changelog-he.md`, `docs/changelog-he.pdf`, `docs/changelog-data.json` | Every content change in the data rounds |
| `docs/setup-supabase.md`, `docs/integration-notes.md`, `docs/pending-changes.md` | Setup and integration notes |

---

## 13. Next step

The owner reviews 3D batch 1. After his approval (and his answer on a following camera for long scenes), start 3D batch 2 with the next 10 kinematics questions, on the same branch, with the same rules, tests and three-mode screenshots, and stop to show him at the end.
