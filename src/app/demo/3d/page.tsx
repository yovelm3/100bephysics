import type { Metadata } from "next";
import Link from "next/link";
import { Card, Page } from "@/components/ui";
import { PILOT, TOPIC } from "./content";

export const metadata: Metadata = {
  title: "הנפשות תלת-ממד (פיילוט) | 100 בפיזיקה",
  robots: { index: false, follow: false },
};

/** The 3D pilot: one question per topic. Public like /demo: stems and part questions only, no answers. */
export default function Demo3DIndex() {
  return (
    <Page title="הנפשות תלת-ממד: פיילוט">
      <Card>
        <p>חמש שאלות, אחת מכל נושא. בכל סעיף אפשר לסובב את הציור, להתקרב, ולחזור בלחיצה אחת למבט הרגיל של ספר הלימוד.</p>
      </Card>
      <ul className="flex flex-col gap-3">
        {PILOT.map((q) => (
          <li key={q.id}>
            <Link href={`/demo/3d/${q.id}`} className="flex min-h-11 items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 font-bold text-accent">
              <span>{q.label}</span>
              <span className="text-sm font-normal text-muted">{TOPIC[q.id]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
