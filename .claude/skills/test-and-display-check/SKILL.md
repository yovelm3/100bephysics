---
name: test-and-display-check
description: Use after every data or code modification, before reporting it done. Runs tests, build checks and display checks.
---

# Test and display check

## Always
1. `npm run content:check`
2. `npm test` (full suite)
3. `npm run lint`
4. `npm run build` when code, animations or content changed (`prebuild` re-checks content and animations)

## After content changes
- `python3 scripts/verify/answers-snapshot.py check <topic>` (compares with the saved snapshot; explain intended differences, do not re-save to hide them)
- `python3 scripts/verify/consistency.py`
- `node scripts/verify/katex-check.mjs`
- `node scripts/verify/figure-check.cjs <topic>`
- `node scripts/verify/solution-overflow.cjs 255`

The last two need the `playwright` package and its Chromium, which are not in `package.json`. If missing, report them as not run.

## Display
In a real browser (Playwright MCP), on desktop and phone width (390 px), check changed pages: formulas render, no horizontal scroll or overlap, Hebrew is RTL, numbers, units and formulas read LTR. `e2e/` scripts use real Supabase test users: see `e2e/README.md`, and ask first.

## Report
Exact pass/fail counts per command, and anything not run with the reason. Fix regressions before concluding; never weaken or skip a test to pass. Separate pre-existing failures from new ones.
