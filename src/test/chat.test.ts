import { beforeEach, describe, expect, it } from "vitest";
import { asUser, createTestDb, createUser, visibleRows, type TestDb } from "./db";

let db: TestDb;
let student: string, other: string, admin: string, guest: string;

const q = async <T>(uid: string | null, sql: string, params: unknown[] = []) =>
  (await asUser(db, uid, () => db.query<T>(sql, params))).rows;

beforeEach(async () => {
  db = await createTestDb();
  await db.exec(`insert into public.topics (id, name, position) values ('kinematics', 'קינמטיקה', 1);
    insert into public.subtopics (id, topic_id, name, position) values ('kin-line', 'kinematics', 'קו ישר', 1);
    insert into public.exercises (id, pool, subtopic_id, difficulty, status, stem, position, source_label)
    values ('bagrut-1-q1', 'bagrut', 'kin-line', 2, 'published', 'גוף נע', 1, '1 שאלה 1');
    insert into public.exercise_parts (id, exercise_id, position, label, question, answer_type)
    values ('bagrut-1-q1-1', 'bagrut-1-q1', 1, 'א', 'חשבו את המהירות', 'number');
    insert into public.part_answers (part_id, correct_value, final_answer, solution)
    values ('bagrut-1-q1-1', 12.5, '$v = 12.5$', '[{"what":"משוואת המהירות","why":"כי","tex":"v = 12.5"},{"explain":"סוף"}]');`);
  student = await createUser(db, "s@x.com");
  other = await createUser(db, "o@x.com");
  admin = await createUser(db, "a@x.com", { admin: true });
  guest = await createUser(db, "g@x.com"); // signed up, no subscription and no trial
  for (const u of [student, other]) {
    await db.query(`insert into public.subscriptions (user_id, ends_at, source) values ($1, now() + interval '1 year', 'manual')`, [u]);
  }
});

describe("chat_take: 30 messages a day", () => {
  it("counts down and stops at the limit, without counting the refused message", async () => {
    await db.query(`update public.profiles set daily_chat_limit = 3 where id = $1`, [student]);
    const take = async () => (await q<{ r: number }>(student, `select public.chat_take('bagrut-1-q1-1') as r`))[0].r;
    expect([await take(), await take(), await take(), await take()]).toEqual([2, 1, 0, -1]);
    expect((await db.query<{ m: number }>(`select messages as m from public.chat_usage where user_id = $1`, [student])).rows[0].m).toBe(3);
  });

  it("the default allowance is 30", async () => {
    expect((await q<{ r: number }>(student, `select public.chat_take('bagrut-1-q1-1') as r`))[0].r).toBe(29);
  });

  it("refuses a user who may not open the exercise, and a guest cannot call it", async () => {
    expect((await q<{ r: number }>(guest, `select public.chat_take('bagrut-1-q1-1') as r`))[0].r).toBe(-1);
    await expect(q(null, `select public.chat_take('bagrut-1-q1-1')`)).rejects.toThrow();
  });
});

describe("chat_context never leaks the answer", () => {
  it("gives the stem, the question and the steps' names only", async () => {
    const c = (await q<{ c: Record<string, unknown> }>(student, `select public.chat_context('bagrut-1-q1-1') as c`))[0].c;
    expect(c).toMatchObject({ stem: "גוף נע", question: "חשבו את המהירות", label: "א", steps: ["משוואת המהירות"] });
    expect(JSON.stringify(c)).not.toMatch(/12\.5/);
  });

  it("is empty for a user who may not open the exercise", async () => {
    expect((await q<{ c: unknown }>(guest, `select public.chat_context('bagrut-1-q1-1') as c`))[0].c).toBeNull();
  });
});

describe("feedback earns a video-solution request", () => {
  it("only an admin's reward gives a credit, and a credit buys one request", async () => {
    await q(student, `select public.submit_chat_feedback('bagrut-1-q1', 'יותר דוגמאות', 'ההסבר על הניסוח')`);
    const credits = async () => (await q<{ c: number }>(student, `select public.video_credits() as c`))[0].c;
    expect(await credits()).toBe(0);
    await expect(q(student, `select public.request_solution_video('bagrut-1-q1')`)).rejects.toThrow(/no credit/);

    const [fb] = await q<{ id: string; email: string }>(admin, `select id, email from public.admin_list_feedback()`);
    expect(fb.email).toBe("s@x.com");
    await expect(q(student, `select public.admin_review_feedback($1, true)`, [fb.id])).rejects.toThrow(/admin only/);
    await q(admin, `select public.admin_review_feedback($1, true)`, [fb.id]);
    expect(await credits()).toBe(1);

    await q(student, `select public.request_solution_video('bagrut-1-q1')`);
    expect(await credits()).toBe(0);
    const [r] = await q<{ id: string; status: string }>(admin, `select id, status::text from public.admin_list_video_requests()`);
    expect(r.status).toBe("open");
    await expect(q(admin, `select public.admin_send_video($1, 'javascript:alert(1)')`, [r.id])).rejects.toThrow(/bad url/);
    await q(admin, `select public.admin_send_video($1, 'https://example.com/v')`, [r.id]);
    expect((await q<{ u: string }>(student, `select video_url as u from public.video_requests`))[0].u).toBe("https://example.com/v");
  });

  it("a dismissed feedback gives nothing, and a student sees only their own rows", async () => {
    await q(student, `select public.submit_chat_feedback('bagrut-1-q1', 'x', '')`);
    const [fb] = await q<{ id: string }>(admin, `select id from public.admin_list_feedback()`);
    await q(admin, `select public.admin_review_feedback($1, false)`, [fb.id]);
    expect((await q<{ c: number }>(student, `select public.video_credits() as c`))[0].c).toBe(0);
    expect(await asUser(db, other, () => visibleRows(db, `select * from public.chat_feedback`))).toBe(0);
    expect(await q(student, `select * from public.admin_list_feedback()`)).toHaveLength(0);
  });

  it("empty feedback is refused, and at most 5 a day", async () => {
    await expect(q(student, `select public.submit_chat_feedback('bagrut-1-q1', ' ', '')`)).rejects.toThrow();
    for (let i = 0; i < 5; i++) await q(student, `select public.submit_chat_feedback('bagrut-1-q1', $1, '')`, [`n${i}`]);
    await expect(q(student, `select public.submit_chat_feedback('bagrut-1-q1', 'n6', '')`)).rejects.toThrow(/too many/);
  });

  it("students cannot write the tables directly", async () => {
    await expect(q(student, `insert into public.chat_feedback (user_id, improve, status) values ($1, 'x', 'rewarded')`, [student])).rejects.toThrow();
    await expect(q(student, `insert into public.video_requests (user_id, exercise_id) values ($1, 'bagrut-1-q1')`, [student])).rejects.toThrow();
  });
});
