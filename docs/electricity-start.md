# Starting grade-12 electricity (read this first in a new conversation)

Mechanics 2010-2026 is finished and delivered as two zips. The owner now uploads the electricity bagruyot and wants **identical work** on them. `CLAUDE.md` holds every rule; this page only says how to begin.

**Branch:** all the work is on `claude/3d-animations-pilot`. `main` is far behind and does not have these rules. Never merge to `main` without the owner's explicit approval.

## What the owner said
- "לעשות אותו דבר בדיוק רק לבגרות בחשמל של כיתה יב ושם ההנפשות יותר חשובות": electric field, potential, infinite (sheet) field, Coulomb's law, Ohm's law, Kirchhoff's laws "and more".
- One uniform shape for every part: a short opening, full solution step by step, a final answer with a number, and a 3D animation. The partner never sorts anything.
- Each finished stage is one new zip that the owner sends himself. The mechanics packages are not changed.
- First one or two sample questions for his approval (an electric field, a circuit), then the rest (`docs/decisions/approved/2026-12-29-partner-scope.md`).
- Chat: short, simple Hebrew, one file, one action. A visual question to him always comes with a screenshot.

## Order of work
1. Read the files he uploads: which years, which questions, whether the official answer pages are there. The source files are not kept in the repository. Tell him what is missing.
2. Propose the topic tree for electricity (`content/topics.json` has mechanics only) and get his approval: he sets the names.
3. Build the import like `docs/import-2020-2024.md` describes: solve from scratch **before** opening the answer page, then compare (`scripts/verify/independent-*.py` are examples). Rules: `docs/solution-rules.md`.
4. A verified 2D model per question (two independent constructions), then the 3D scene (`.claude/skills/physics-3d-scenes`).
5. Two samples to the owner. After approval: batches, newest year first.
6. Export, package, check, one zip.

## What does not exist yet
- Kits for electricity in `src/lib/animations`: charges and field, field lines, equipotentials, plates, circuits (battery, resistor, ammeter, voltmeter), magnetic field and induction if the exams have them.
- Drawing items for them in `primitives.ts`, and colors for field, current and charge sign. These need the owner's approval, and must not collide with the arrow palette in `CLAUDE.md`.
- `scripts/package-partner.ts` names the package `bagrut-mechanics-<from>-<to>` and takes every question of the years: it must learn to separate electricity from mechanics, and ids must not collide (`bagrut-2024-q1` is mechanics).
- The official formula sheet for electricity notation (`docs/formula-sheet-notation.md` covers mechanics).

Tools for checking pictures by eye: `scripts/review/README.md`.
