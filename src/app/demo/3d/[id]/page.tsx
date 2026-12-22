// Reads the URL (params) when navigating.
export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineText } from "@/components/SolutionSteps";
import { Card, Page } from "@/components/ui";
import { getAccess } from "@/lib/access";
import { SCENES3D } from "@/lib/animations3d/scenes";
import { examOf, examParam } from "@/lib/exam-year";
import { QUESTIONS3D, reviewSolutions } from "../content";
import { Demo3D } from "./Demo3D";

export const metadata: Metadata = {
  title: "הנפשה תלת-ממדית | 100 בפיזיקה",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return QUESTIONS3D.map((q) => ({ id: q.id }));
}

/**
 * One question: the stem, the part tabs and the 3D figure of each part. The full solutions (and the after-answer
 * preview) are for review only (owner, 2026-12-22: the button must show where he reviews): on his own computer, on
 * a branch preview deployment (not the live site), or for an admin who is signed in. A student never gets them here.
 */
async function canReview() {
  if (process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview") return true;
  try {
    const a = await getAccess();
    return a.state === "ok" && a.profile.role === "admin";
  } catch {
    return false;
  }
}

export default async function Demo3DPage({ params, searchParams }: PageProps<"/demo/3d/[id]">) {
  const { id } = await params;
  const q = QUESTIONS3D.find((x) => x.id === id);
  if (!q) notFound();
  // opened from the year view: the previous and next 3D questions of the same exam, in the exam's order
  const exam = (await searchParams).exam, ref = examOf(q.label);
  const same = typeof exam === "string" && ref?.exam === exam
    ? QUESTIONS3D.filter((x) => x.id in SCENES3D && examOf(x.label)?.exam === exam).sort((a, b) => examOf(a.label)!.q - examOf(b.label)!.q)
    : [];
  const i = same.findIndex((x) => x.id === id), prev = same[i - 1], next = same[i + 1];
  return (
    <Page title={q.label} narrow={false}>
      <Card>
        <p className="leading-relaxed">
          <InlineText text={q.stem} />
        </p>
      </Card>
      {/* the full solutions for review only (see canReview), never for a student on the live site */}
      <Demo3D id={q.id} parts={q.parts} review={(await canReview()) ? reviewSolutions(q.id) : null} />
      {same.length > 0 && (
        <nav className="flex items-center justify-between gap-2">
          {prev ? <Link href={`/demo/3d/${prev.id}?exam=${examParam(exam as string)}`} className="rounded-lg border border-line px-3 py-2 font-semibold">→ {prev.label}</Link> : <span />}
          <span className="text-muted">שאלה <span className="ltr">{i + 1}</span> מתוך <span className="ltr">{same.length}</span> בבגרות <span className="ltr">{exam as string}</span></span>
          {next ? <Link href={`/demo/3d/${next.id}?exam=${examParam(exam as string)}`} className="rounded-lg border border-line px-3 py-2 font-semibold">{next.label} ←</Link> : <span />}
        </nav>
      )}
      <Link href="/demo/3d" className="self-start text-accent underline">לכל השאלות בתלת-ממד</Link>
    </Page>
  );
}
