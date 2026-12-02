import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { toPortable, visibleToTrack } from "@/lib/content/portable";
import { ExerciseSchema } from "@/lib/content/schema";
import { exerciseSql, lit, topicsSql } from "@/lib/content/sql";
import { asUser, createTestDb, createUser } from "./db";

const root = path.resolve(__dirname, "../../content");

describe("content files", () => {
  it("every file in content/ is valid", () => {
    const { errors, exercises } = loadContent(root);
    expect(errors).toEqual([]);
    expect(exercises.length).toBeGreaterThan(0);
  });

  it("the schema rejects broken exercises with clear messages", () => {
    const good = loadContent(root).exercises[0].exercise;
    const bad = (patch: object) => ExerciseSchema.safeParse({ ...good, ...patch }).success;
    expect(bad({ difficulty: 6 })).toBe(false);
    expect(bad({ id: "Bad Id" })).toBe(false);
    expect(bad({ pool: "bagrut", openToHighschool: true })).toBe(false);
    expect(bad({ status: "published", needsReview: true })).toBe(false);
    expect(bad({ level: "mechina" })).toBe(false); // bagrut must be high-school
    expect(bad({ highSchoolChallenge: true })).toBe(false); // must match openToHighschool
    expect(bad({ media3dUrl: "not a url" })).toBe(false);
    expect(bad({ media3dUrl: "https://example.com/v.mp4" })).toBe(true);
    expect(bad({ parts: [] })).toBe(false);
    expect(bad({ parts: [{ ...good.parts[0], skills: ["magic"] }] })).toBe(false);
  });

  it("all bagrut questions carry the portable audience fields", () => {
    for (const { exercise: e } of loadContent(root).exercises.filter((x) => x.exercise.pool === "bagrut")) {
      expect([e.level, e.highSchoolChallenge, e.media3dUrl]).toEqual(["high-school", false, null]);
    }
  });

  it("portable export: flat question with subQuestions, and the track rule", () => {
    const e = loadContent(root).exercises.find((x) => x.exercise.id === "bagrut-1987-q1")!.exercise;
    const q = toPortable(e);
    expect(q.subQuestions.map((s) => s.label)).toEqual(e.parts.map((p) => p.label));
    expect(q.subQuestions[0].answer).toEqual({ type: "number", value: 25, unit: "m/s", tolerancePct: null });
    expect(q.media3dUrl).toBeNull();
    const hs = (level: "high-school" | "mechina", c: boolean) => visibleToTrack("highschool", { level, highSchoolChallenge: c });
    expect([hs("high-school", false), hs("mechina", false), hs("mechina", true)]).toEqual([true, false, true]);
    expect(visibleToTrack("mechina", { level: "mechina", highSchoolChallenge: false })).toBe(true);
  });

  it("SQL literals escape quotes", () => {
    expect(lit("it's")).toBe("'it''s'");
    expect(lit(null)).toBe("null");
  });
});

describe("import into the database", () => {
  it("imports topics and exercises; content and answers are protected", async () => {
    const db = await createTestDb();
    const { topics, exercises } = loadContent(root);
    await db.exec(topicsSql(topics));
    for (const { exercise, svg } of exercises) await db.exec(exerciseSql({ ...exercise, status: "published", needsReview: false }, svg));
    // importing twice must not duplicate anything
    for (const { exercise, svg } of exercises) await db.exec(exerciseSql({ ...exercise, status: "published", needsReview: false }, svg));

    const t = await db.query<{ n: number }>(`select count(*)::int as n from public.subtopics`);
    expect(t.rows[0].n).toBe(26);
    const ex = exercises.find((x) => x.exercise.id === "bagrut-1987-q1")!.exercise;
    const parts = await db.query<{ n: number }>(`select count(*)::int as n from public.exercise_parts where exercise_id = 'bagrut-1987-q1'`);
    expect(parts.rows[0].n).toBe(ex.parts.length);

    const admin = await createUser(db, "a@x.com", { admin: true });
    const s = await createUser(db, "s@x.com", { track: "highschool" });
    await asUser(db, admin, () => db.query(`select public.admin_grant_subscription($1)`, [s]));
    await asUser(db, s, async () => {
      const r = await db.query<{ question: string }>(`select question from public.exercise_parts where exercise_id = 'bagrut-1987-q1' order by position`);
      expect(r.rows.map((x) => x.question)).toEqual(ex.parts.map((p) => p.question));
      await expect(db.query(`select * from public.part_answers`)).rejects.toThrow();
      const sol = await db.query<{ s: { final_answer: string } }>(`select public.get_solution('bagrut-1987-q1-2') as s`);
      expect(sol.rows[0].s.final_answer).toBe(ex.parts[1].finalAnswer);
    });
  });
});

describe("figure safety check", () => {
  it("accepts a plain drawing and rejects scripts, handlers and external links", async () => {
    const { checkSvg } = await import("@/lib/content/load");
    expect(checkSvg('<svg viewBox="0 0 10 10"><circle r="2"/></svg>')).toBeNull();
    expect(checkSvg('<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>')).not.toBeNull();
    expect(checkSvg('<svg viewBox="0 0 10 10" onload="x()"></svg>')).not.toBeNull();
    expect(checkSvg('<svg viewBox="0 0 1 1"><image href="https://x/y.png"/></svg>')).not.toBeNull();
    expect(checkSvg("<div>no</div>")).not.toBeNull();
  });
});
