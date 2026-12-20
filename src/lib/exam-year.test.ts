import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { examOf, groupByYear } from "./exam-year";

describe("question bank by bagrut exam", () => {
  it("reads the year, the session and the question number from the source label", () => {
    expect(examOf("2019 שאלה 3")).toEqual({ year: 2019, session: "", exam: "2019", q: 3 });
    expect(examOf("1980 חורף שאלה 2")).toEqual({ year: 1980, session: "חורף", exam: "1980 חורף", q: 2 });
    expect(examOf("1980 שאלה 2 (רחובות)")).toEqual({ year: 1980, session: "(רחובות)", exam: "1980 (רחובות)", q: 2 });
    expect(examOf(null)).toBeNull();
  });

  it("every bagrut question has an exam; years newest first; each exam's questions in order", () => {
    const labels = readdirSync(join("content", "bagrut")).flatMap((t) => readdirSync(join("content", "bagrut", t)).filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(readFileSync(join("content", "bagrut", t, f), "utf8")) as { id: string; source: { label: string } }));
    for (const q of labels) expect(examOf(q.source.label), q.id).not.toBeNull();
    const years = groupByYear(labels.map((q) => ({ key: q.id, label: q.source.label })));
    expect(years.reduce((n, y) => n + y.count, 0)).toBe(labels.length);
    for (let i = 1; i < years.length; i++) expect(years[i].year).toBeLessThan(years[i - 1].year);
    for (const y of years) for (const e of y.exams) for (let i = 1; i < e.items.length; i++) expect(e.items[i].ref.q).toBeGreaterThan(e.items[i - 1].ref.q);
    const y2019 = years.find((y) => y.year === 2019)!;
    expect(y2019.exams.map((e) => e.items.map((i) => i.key))).toEqual([[1, 2, 3, 4, 5, 6].map((n) => `bagrut-2019-q${n}`)]);
  });
});
