// reads the search params (round or year view), so it renders on request
export const instant = false;
import type { Metadata } from "next";
import Link from "next/link";
import { Card, Page } from "@/components/ui";
import { SCENES3D } from "@/lib/animations3d/scenes";
import { examParam, groupByYear } from "@/lib/exam-year";
import { BATCH, BATCH_2, BATCH_3, BATCH_4, BATCH_5, BATCH_6, BATCH_7, BATCH_8, BATCH_9, BATCH_10, PILOT, QUESTIONS3D, TOPIC, type PilotQuestion } from "./content";

export const metadata: Metadata = {
  title: "הנפשות תלת-ממד | 100 בפיזיקה",
  robots: { index: false, follow: false },
};

/**
 * The 3D questions, by round (the default) or by bagrut exam (owner, 2026-12-20: a year's questions in the exam's order,
 * so a whole exam can be gone through from start to finish). Public like /demo: stems and part questions only.
 */
export default async function Demo3DIndex({ searchParams }: PageProps<"/demo/3d">) {
  const byYear = (await searchParams).view === "year";
  const ready = (qs: PilotQuestion[]) => qs.filter((q) => q.id in SCENES3D);
  const tab = (on: boolean, href: string, text: string) => (
    <Link href={href} aria-current={on ? "page" : undefined} className={`flex min-h-11 flex-1 items-center justify-center rounded-xl px-4 py-2 font-bold ${on ? "bg-accent text-on-accent" : "border border-line bg-surface text-accent"}`}>{text}</Link>
  );
  return (
    <Page title="הנפשות תלת-ממד">
      <Card>
        <p>בכל סעיף אפשר לסובב את הציור, להתקרב, ולחזור בלחיצה אחת למבט הרגיל של ספר הלימוד.</p>
      </Card>
      <nav className="flex gap-2" aria-label="סדר הרשימה">{tab(!byYear, "/demo/3d", "לפי סבב")}{tab(byYear, "/demo/3d?view=year", "לפי שנת בגרות")}</nav>
      {byYear ? (
        groupByYear(ready(QUESTIONS3D).map((q) => ({ ...q, key: q.id }))).map((y) => (
          <section key={y.year} className="flex flex-col gap-2">
            <h2 className="text-lg font-bold">בגרות <span className="ltr">{y.year}</span></h2>
            {y.exams.map((e) => <List key={e.exam} qs={e.items} exam={e.exam} />)}
          </section>
        ))
      ) : (
        <>
          <h2 className="text-lg font-bold">סבב 10: בגרות <span className="ltr">2012</span>, <span className="ltr">2011</span> ו-<span className="ltr">2010</span></h2>
          <List qs={ready(BATCH_10)} />
          <h2 className="text-lg font-bold">סבב 9: בגרות <span className="ltr">2020</span>, שאלות <span className="ltr">2</span> עד <span className="ltr">6</span></h2>
          <List qs={ready(BATCH_9)} />
          <h2 className="text-lg font-bold">סבב 8: בגרות <span className="ltr">2022</span>, <span className="ltr">2021</span> ו-<span className="ltr">2020</span></h2>
          <List qs={ready(BATCH_8)} />
          <h2 className="text-lg font-bold">סבב 7: בגרות <span className="ltr">2024</span>, <span className="ltr">2023</span> ו-<span className="ltr">2022</span></h2>
          <List qs={ready(BATCH_7)} />
          <h2 className="text-lg font-bold">סבב 6: בגרות <span className="ltr">2015</span>, <span className="ltr">2014</span> ו-<span className="ltr">2013</span></h2>
          <List qs={ready(BATCH_6)} />
          <h2 className="text-lg font-bold">סבב 5: בגרות <span className="ltr">2024</span>, <span className="ltr">2016</span> ו-<span className="ltr">2015</span></h2>
          <List qs={ready(BATCH_5)} />
          <h2 className="text-lg font-bold">סבב 4: בגרות <span className="ltr">2025</span>, <span className="ltr">2018</span>, <span className="ltr">2017</span> ו-<span className="ltr">2016</span></h2>
          <List qs={ready(BATCH_4)} />
          <h2 className="text-lg font-bold">סבב 3: בגרות <span className="ltr">2026</span> ו-<span className="ltr">2025</span> (מהחדשה לישנה)</h2>
          <List qs={ready(BATCH_3)} />
          <h2 className="text-lg font-bold">סבב 2: בגרות 2019 ו-2018 (מהחדשה לישנה)</h2>
          <List qs={ready(BATCH_2)} />
          <h2 className="text-lg font-bold">פיילוט: שאלה אחת מכל נושא</h2>
          <List qs={PILOT} />
          <h2 className="text-lg font-bold">סבב 1: עשר השאלות הראשונות בקינמטיקה</h2>
          <List qs={ready(BATCH)} />
        </>
      )}
    </Page>
  );
}

function List({ qs, exam }: { qs: PilotQuestion[]; exam?: string }) {
  return (
    <ul className="flex flex-col gap-3">
      {qs.map((q) => (
        <li key={q.id}>
          <Link href={`/demo/3d/${q.id}${exam ? `?exam=${examParam(exam)}` : ""}`} className="flex min-h-11 items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 font-bold text-accent">
            <span>{q.label}</span>
            <span className="text-sm font-normal text-muted">{TOPIC[q.id]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
