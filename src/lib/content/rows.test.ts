import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exerciseRows } from "./rows";
import { ExerciseSchema } from "./schema";

describe("bridging text (intro)", () => {
  const e = ExerciseSchema.parse(JSON.parse(readFileSync("content/bagrut/kinematics/bagrut-2009-q1.json", "utf8")));
  const { parts } = exerciseRows(e);

  it("is saved at the start of the part's question, so the exercise page shows it", () => {
    const d = e.parts.findIndex((p) => p.intro);
    expect(parts[d].question).toBe(`${e.parts[d].intro} ${e.parts[d].question}`);
    expect(parts[d].question).toContain("ראשית הציר בכדור");
  });

  it("leaves parts without it unchanged, and never sends the server-only fields", () => {
    e.parts.forEach((p, i) => { if (!p.intro) expect(parts[i].question).toBe(p.question); });
    for (const row of parts) { expect(row).not.toHaveProperty("interaction"); expect(row).not.toHaveProperty("rubric"); }
  });
});
