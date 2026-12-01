---
name: physics-verification
description: Use before editing or reviewing any Bagrut physics question, answer, solution or hint. Enforces blind-solving and rigorous physics checks.
---

# Physics verification

1. **Blind-solve first.** Solve every sub-question from the stem and figure only. Do not open `solution`, `finalAnswer`, `keyAnswer`, `answer`, `interaction.correct`, `reviewNotes`, the animation spec or external sources until your result is written down. The JSON and the `.py` source hold both stem and answers: print only `stem`, `figure.alt`, `parts[].label/intro/question`.
2. **Compare** with the stored solution, the answer key and external Bagrut sources (answers only, never copy text). Report every mismatch. Do not change an answer silently.
3. **Check:**
   - coordinate system, with the positive direction stated explicitly per part (and per body where it differs)
   - units, significant figures
   - sign consistency: diagram, equations, final answer
   - edge cases and validity: rejected roots, loss of contact, static vs kinetic friction, string going slack, limiting values
   - `g = 10 m/s^2` unless the question says otherwise
4. **Second route:** verify each numeric answer by an independent method where one exists.
5. **Flag** for the owner:
   - only one rigid solution method (no independent check)
   - physical or mathematical ambiguity, missing data, or wording that allows two readings
6. Follow `docs/solution-rules.md` and the owner decisions in `CLAUDE.md`.

Output: concise equations and steps, then mismatches and flags. No filler.
