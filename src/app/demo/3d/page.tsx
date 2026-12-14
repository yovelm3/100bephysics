import type { Metadata } from "next";
import Link from "next/link";
import { Card, Page } from "@/components/ui";
import { SCENES3D } from "@/lib/animations3d/scenes";
import { BATCH, PILOT, TOPIC, type PilotQuestion } from "./content";

export const metadata: Metadata = {
  title: "הנפשות תלת-ממד (פיילוט) | 100 בפיזיקה",
  robots: { index: false, follow: false },
};

/** The 3D pilot: one question per topic. Public like /demo: stems and part questions only, no answers. */
export default function Demo3DIndex() {
  return (
    <Page title="הנפשות תלת-ממד">
      <Card>
        <p>חמש שאלות הפיילוט, ואחריהן שאלות הקינמטיקה של סבב 1. בכל סעיף אפשר לסובב את הציור, להתקרב, ולחזור בלחיצה אחת למבט הרגיל של ספר הלימוד.</p>
      </Card>
      <h2 className="text-lg font-bold">פיילוט: שאלה אחת מכל נושא</h2>
      <List qs={PILOT} />
      <h2 className="text-lg font-bold">סבב 1: עשר השאלות הראשונות בקינמטיקה</h2>
      <List qs={BATCH.filter((q) => q.id in SCENES3D)} />
    </Page>
  );
}

function List({ qs }: { qs: PilotQuestion[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {qs.map((q) => (
        <li key={q.id}>
          <Link href={`/demo/3d/${q.id}`} className="flex min-h-11 items-center justify-between rounded-xl border border-line bg-surface px-4 py-3 font-bold text-accent">
            <span>{q.label}</span>
            <span className="text-sm font-normal text-muted">{TOPIC[q.id]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
