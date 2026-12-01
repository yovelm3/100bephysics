---
name: question-data-editor
description: Use when editing question text, answers, solutions, hints, interactive checks or per-question animation data.
---

# Question data editor

## Where data lives
- **Edit the source:** `scripts/authoring/<topic>/*.py` (helpers in `mk.py`).
- **Generate:** `python3 scripts/authoring/run.py <topic>` writes `content/bagrut/<topic>/<id>.json` and `.svg`. Never hand-edit generated files: the next run overwrites them. Review `git diff content` to confirm only the intended question changed.
- **Animation data:** `src/lib/animations/q/<id>.ts` (see `animation-qa`).
- Schema: `src/lib/content/schema.ts`.
- **Never** hardcode question-specific text, answers, hints or logic in pages or shared components.

## Interactive yes/no and hints
- Use `yesno(correct, hint, after_max_wrong, ...)` from `mk.py`, passed as `P(..., interaction=...)`. Format and behaviour: `docs/integration-notes.md`.
- Hint and message appear after two wrong attempts (`max_wrong=2`, the default).
- `interaction` and `rubric` are server-side only: never send them to the browser.
- The data is stored for an external platform; per `docs/integration-notes.md`, do not build UI for it on this site without the owner's request.
- If progressive hints need a shape the schema does not support, ask before changing the schema.

## Hebrew RTL
- Site text is Hebrew, `dir="rtl"`. Variables, numbers, units and formulas go in `$...$` (KaTeX) or `.ltr`.
- No Hebrew inside `tex` or `eq`. In strict files, `why` is Hebrew words only.

## Safety
- Rephrased text keeps all data, physics and answers identical. Run `physics-verification` before changing physics.
- Ask the owner before deleting data or changing anything live (including pushing to `main`, which deploys, and applying `content:sql`).
