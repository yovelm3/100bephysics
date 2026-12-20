/**
 * The question bank by bagrut exam (owner, 2026-12-20): a student picks a year and solves that exam's questions in
 * order, from the first to the last, beside the topic view. Pure functions (no server, no browser), tested.
 *
 * An exam is the year plus its session words, read from the source label: "2019 שאלה 3" → exam "2019", question 3;
 * "1980 חורף שאלה 2" → exam "1980 חורף"; "1980 שאלה 2 (רחובות)" → exam "1980 (רחובות)". A year can hold more than one
 * exam (winter, completion, another region), each solved on its own.
 */
export type ExamRef = { year: number; exam: string; session: string; q: number };

export function examOf(label: string | null | undefined): ExamRef | null {
  const m = label?.match(/^\s*(\d{4})\s*(.*?)\s*שאלה\s*(\d+)\s*(.*)$/);
  if (!m) return null;
  const year = Number(m[1]), session = [m[2], m[4]].map((s) => s.trim()).filter(Boolean).join(" ");
  return { year, session, exam: session ? `${year} ${session}` : String(year), q: Number(m[3]) };
}

export type ExamItem<T> = T & { ref: ExamRef };
export type ExamGroup<T> = { exam: string; session: string; items: ExamItem<T>[] };
export type YearGroup<T> = { year: number; exams: ExamGroup<T>[]; count: number };

/** Groups items by year (newest first) and exam (the main exam first, then the other sessions), questions in order. */
export function groupByYear<T extends { label: string }>(items: T[]): YearGroup<T>[] {
  const years = new Map<number, Map<string, ExamGroup<T>>>();
  for (const it of items) {
    const ref = examOf(it.label);
    if (!ref) continue;
    const exams = years.get(ref.year) ?? new Map<string, ExamGroup<T>>();
    years.set(ref.year, exams);
    const g = exams.get(ref.exam) ?? { exam: ref.exam, session: ref.session, items: [] };
    exams.set(ref.exam, g);
    g.items.push({ ...it, ref });
  }
  return [...years.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, exams]) => {
      const list = [...exams.values()].sort((a, b) => (a.session ? 1 : 0) - (b.session ? 1 : 0) || a.session.localeCompare(b.session, "he"));
      for (const g of list) g.items.sort((a, b) => a.ref.q - b.ref.q);
      return { year, exams: list, count: list.reduce((n, g) => n + g.items.length, 0) };
    });
}

/** The exam key as a URL value (`?exam=`), and back. */
export const examParam = (exam: string) => encodeURIComponent(exam);
