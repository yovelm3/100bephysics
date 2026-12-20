import Link from "next/link";
import type { CatalogItem, CatalogTopic } from "@/lib/catalog";
import { examParam, groupByYear } from "@/lib/exam-year";

/**
 * The question bank by bagrut exam (owner, 2026-12-20): years newest first; inside a year each exam's questions in the
 * order of the exam (question 1, 2, 3 …), so a student can solve a whole exam from start to finish. Every link carries
 * the exam (`?exam=`), so the question page's "previous" and "next" walk through the same exam. Native <details>.
 */
export function YearTree({ topics }: { topics: CatalogTopic[] }) {
  const items = topics.flatMap((t) => t.subtopics.flatMap((s) => s.items.map((i) => ({ ...i, topic: t.name }))));
  const years = groupByYear<CatalogItem & { topic: string }>(items);
  return (
    <div className="flex flex-col gap-3">
      {years.map((y) => (
        <details key={y.year} className="rounded-2xl border border-line bg-surface">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
            <span className="text-lg font-bold text-accent">בגרות <span className="ltr">{y.year}</span></span>
            <span className="flex items-center gap-3 text-muted">
              <span className="text-sm"><span className="ltr">{y.count}</span> שאלות</span>
              <span aria-hidden className="transition-transform [details[open]>summary_&]:rotate-180">▾</span>
            </span>
          </summary>
          <div className="flex flex-col gap-3 px-3 pb-4">
            {y.exams.map((e) => (
              <section key={e.exam} className="flex flex-col gap-2">
                {y.exams.length > 1 && <h3 className="px-1 font-semibold">{e.session ? `מועד ${e.session.replace(/[()]/g, "")}` : "המועד הראשי"}</h3>}
                <ol className="grid gap-2 sm:grid-cols-2">
                  {e.items.map((i) => {
                    const inner = (
                      <>
                        <span className="flex flex-col">
                          <span>שאלה <span className="ltr">{i.ref.q}</span></span>
                          <span className="text-sm text-muted">{i.topic}</span>
                        </span>
                        <span className="flex items-center gap-2 text-sm text-muted">
                          קושי <span className="ltr">{i.difficulty}/5</span>
                          {i.mark === "solved" && <span className="text-key" aria-label="נפתרה">✓</span>}
                          {i.mark === "locked" && <span aria-label="נעול">🔒</span>}
                        </span>
                      </>
                    );
                    const cls = "flex min-h-11 items-center justify-between gap-2 rounded-xl bg-background px-4 py-3";
                    return (
                      <li key={i.key}>
                        {i.href ? <Link href={`${i.href}?exam=${examParam(e.exam)}`} className={`${cls} hover:text-accent`}>{inner}</Link> : <div className={cls}>{inner}</div>}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

/** The two ways to browse the bank: by topic (the default) and by bagrut exam. Plain links, so it works without JavaScript. */
export function BankTabs({ view }: { view: "topic" | "year" }) {
  const tab = (v: "topic" | "year", text: string) => (
    <Link href={v === "year" ? "/practice?view=year" : "/practice"} aria-current={view === v ? "page" : undefined}
      className={`flex min-h-11 flex-1 items-center justify-center rounded-xl px-4 py-2 font-bold ${view === v ? "bg-accent text-on-accent" : "border border-line bg-surface text-accent"}`}>{text}</Link>
  );
  return <nav className="flex gap-2" aria-label="דרך העיון במאגר">{tab("topic", "לפי נושא")}{tab("year", "לפי שנת בגרות")}</nav>;
}
