# Per-part checklist (run for every part of every scene)

Copy this list into your notes for each question and tick every line for every part. A line you cannot tick is a bug
or a question for the owner.

## Physics and honesty
- [ ] Every moving body is at `base.formula()`'s position at every sampled moment (test).
- [ ] Peaks, stops, meetings and event times equal the question's values (test, with the numbers in the test name).
- [ ] Any enlargement is documented in the scene comment and in `CLAUDE.md`, and hides no given data.
- [ ] A given height or distance looks right in the picture (measure line, feet or body at the right place).
- [ ] No computed value on screen. Every number in labels, panel and graph appears in the question text (test).
- [ ] Known arrows are `exact` (proportional); asked arrows are `asked` (fixed, dashed) with a steady `= ?`.
- [ ] Each moving body's velocity is one vector from the body along the motion, growing in proportion (`growing`),
      blue in every part; no separate arrow standing for the speed (owner, 2026-12-16).

## Teaching
- [ ] This part's highlight differs from the other parts: its segment, interval, force or mechanism.
- [ ] Nothing hints at which formula to use.
- [ ] Caption: simple, true, teen-friendly, different from every other part (test).
- [ ] Side panel: data from the question and "what is asked", Hebrew RTL, math LTR.
- [ ] A part with bodies at rest is `still`; a part not about a moment is `continuous`.

## Apparatus
- [ ] Pulleys, ropes, springs, scales, timers, wheels, nozzles look and connect like the real thing.
- [ ] Every force arrow starts at its point of action; arrows do not overlap; none sinks into the floor.
- [ ] No hidden or decorative geometry that costs performance.

## Rendering
- [ ] No flicker on roads, markings, tracks or ground when orbiting (try the longest view).
- [ ] Axes and measure lines are above the ground.
- [ ] Muted environment, no neon green; floor and bodies never share a color or material.
- [ ] Body names painted on solid bodies; track points have clear pins; labels in fixed lanes and do not jump while
      playing.
- [ ] Text never moves while the part plays: no label riding on a moving body or arrow (vectors named in
      `panel.legend`), vehicle names `onBody: "only"`, badges at fixed places; scene id added to `STILL_TEXT` (test).
- [ ] No environment map or PMREM anywhere; metal through `metallic` under the studio lights.
- [ ] Labels stay legible when zooming in (never shrink), within the min/max cap.
- [ ] Colors only from `var(--d-...)`.

## Camera and devices
- [ ] Default `fit`: level, front (or top for a flat orbit), whole path from the first frame, no automatic motion.
- [ ] `follow` or a close `views` only where the owner approved; a close-up starts with the body already in frame.
- [ ] Phone 375 px (4:5): every body and the whole path visible; bottom 64 px free.
- [ ] Arrows button works; one positive direction for the scene; no ring around a person or a single body.
- [ ] Desktop light, dark and phone screenshots taken with `run` and actually looked at.

## Gate
- [ ] `npm test` and `npm run build` pass.
- [ ] `npm run e2e:3d -- <ids>` reports zero console, page and WebGL errors on every part.
- [ ] `simplify` run after touching shared files.
- [ ] `CLAUDE.md`, `docs/ai-handoff.md` and a Hebrew status report updated; pushed only to the 3D branch.
