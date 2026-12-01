---
name: animation-qa
description: Use when creating, changing or reviewing a physics animation. Covers checkpoints, required visuals, overlap and browser QA.
---

# Animation QA

Specs: `src/lib/animations/q/<id>.ts` (registry `q/index.ts`; engine `engine.ts`, kits `kits.ts`; 1987 q1 has its own files). Player: `src/components/animations/`. Question-specific drawing stays in the spec, never in the player or pages.

## Rules
- The question text is the script. One `parts[]` entry per sub-question, in order, each with its pause/checkpoint states (`holds`) at that part's key moments.
- Exception: if a part has no meaningful key moment, say so in the report instead of inventing one.
- Two independent builds (formula, step-by-step simulation) must agree on every event, value and order.
- **Never show an answer or computed value**, even after the solution opens. The sought quantity is marked in orange; use `hideClock` when a part asks for a time. Hold labels describe, without values.
- Show what the physics needs: force diagram, trajectory (curved vs. straight), energy bars, relative-motion frame. Directions and points of action match the question and the solution diagrams.
- No overlapping arrows, labels or text, and nothing clipped, at any moment.
- A change to the player or engine affects all questions: get the owner's approval first.

## QA before marking complete
1. `npx vitest run src/lib/animations`
2. With Playwright MCP: open the rendered animation in a real browser, desktop and phone width (390 px). Screenshot every sub-question at start, each hold and end. Look at the screenshots; also check arrows and moving frames, which a text-overlap script misses.
3. Fix and re-capture. If Playwright or the page is unavailable, say visual QA was **not** done; do not mark the task complete.

Screenshots go in `.playwright-mcp/` (git-ignored).
