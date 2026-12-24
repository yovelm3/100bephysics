# Raw: character quality (stylized people) and local folders (2026-12-24)

Owner request: characters should look like his AI reference images (stylized, Pixar-like footballers), play the
role in each question, with real grass and goal; apply to all scenes with people. Also: organize project folders on
his computer and have the project work from them. Slow chat helper moved to the end list.

Complexity score: 4 (design + technology + legal/licensing; hard to reverse once 88 scenes depend on it) -> board of 4.

- Product/design: the gap is real. Code-drawn people (spheres and cylinders) cannot reach the reference level;
  repeated small fixes will not close it. Quality needs ready 3D character models with skeletal animation (run, kick,
  throw, jump), plus textured grass and a real goal net.
- CTO: three.js loads GLB models with animations (GLTFLoader, AnimationMixer). The model's point stays driven by
  base.formula(); the character's clip is only a pose on top (feet or ball contact pinned to the model point).
  Costs: model files (2-8 MB each, compressed), phone performance, the standalone B-Master player must ship them.
- Legal: never real players' faces, names, numbers or club/brand kits (the reference images show real famous players).
  Invented characters only. Assets must be CC0 or generated with commercial rights.
- Operations (folders): this session is a cloud container; no computer is attached. GitHub + Supabase stay the
  source of truth. A local folder is good for source files the repo must not hold (bagrut PDFs, inspiration images,
  reports), reachable through Remote Control in the Claude desktop app.

Disagreement: source of the characters. AI-generated 3D (unique look, closest to the reference, uneven rigs and
licensing to check) vs. free ready libraries (reliable rigs and licences, more generic look).

Decision point for owner: AI-generated characters vs. ready free library, sample first on 2017 q1 (penalty kick).
