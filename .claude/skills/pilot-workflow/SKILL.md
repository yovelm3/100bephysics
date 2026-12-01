---
name: pilot-workflow
description: Use during pilot rounds and iterative question or animation upgrades. One question at a time, short reviews, summary kept current.
---

# Pilot workflow

- One question per cycle during pilot rounds, unless the user explicitly says otherwise.
- Read only what the cycle needs. Show diffs, not whole files. No extra summary files.
- After each cycle: a short structured summary (question, changes, test counts, visual QA, open flags). Then stop for review.
- Apply a pilot style to more questions only after the owner approves it.
- At the end of each completed cycle, update `docs/project-summary.md` (including its date). Record only what was verified; mark what is still open.
- Reply in Hebrew unless English is explicitly requested. In chat with the owner use plain Hebrew, without HTML tags or code (`CLAUDE.md`). Do not mix Hebrew and Latin-letter terms on one line; put the term on its own line.
- Any question or approval request about a specific Bagrut question must include a direct clickable live link, `https://100bephysics.vercel.app/exercise/<id>`, on its own line. If the change is not live yet, say the link shows the old version.
