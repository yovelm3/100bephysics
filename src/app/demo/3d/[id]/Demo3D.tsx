"use client";

import { useState } from "react";
import { ANIMATIONS_3D } from "@/components/animation3d/registry";
import { InlineText, SolutionSteps, type SolutionStep } from "@/components/SolutionSteps";
import type { ReviewSolution } from "../content";

/**
 * Part tabs + the 3D figure of the chosen part. `review` (local development only): the full solution of each part under
 * the figure, opened by the "full solution" button beside it, and a switch that shows the part as answered correctly.
 */
export function Demo3D({ id, parts, review = null }: { id: string; parts: { label: string; question: string; intro?: string }[]; review?: ReviewSolution[] | null }) {
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);
  const [solved, setSolved] = useState(false);
  const Animation = ANIMATIONS_3D[id];
  const p = parts[current];
  const sol = review?.[current];
  const select = (i: number) => { setCurrent(i); setOpen(false); setSolved(false); };
  return (
    // the part tabs on the right side (owner, 2026-12-22): a column beside the part on a wide screen, a row on a phone
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
      <div className="flex flex-wrap gap-2 lg:sticky lg:top-4 lg:w-28 lg:shrink-0 lg:flex-col" role="tablist" aria-orientation="vertical" aria-label="סעיפים">
        {parts.map((x, i) => (
          <button key={x.label} role="tab" aria-selected={i === current} onClick={() => select(i)}
            className={`min-h-11 min-w-14 flex-1 rounded-xl border px-3 py-2 font-bold lg:flex-none ${i === current ? "border-cta bg-cta text-on-cta" : "border-line bg-surface text-accent"}`}>
            סעיף {x.label}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
      {p.intro && <p className="font-semibold leading-relaxed">{/* the text the exam prints before a part, as bold as the part (owner, 2026-12-22) */}<InlineText text={p.intro} /></p>}
      <p className="font-semibold">
        {p.label}. <InlineText text={p.question} />
      </p>
      {review && (
        <label className="flex items-center gap-2 self-start rounded-lg border border-line px-3 py-2 text-sm">
          <input type="checkbox" checked={solved} onChange={(e) => setSolved(e.target.checked)} />
          תצוגה לבדיקה: כאילו התלמיד ענה נכון על הסעיף
        </label>
      )}
      {Animation && <Animation key={current} part={current} solved={solved} onSolution={sol ? () => setOpen(true) : undefined} />}
      {open && sol && (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 md:p-5" aria-label={`פתרון סעיף ${p.label}`}>
          <h2 className="text-lg font-bold text-accent">פתרון מלא · סעיף {p.label}</h2>
          <SolutionSteps steps={sol.steps as SolutionStep[]} />
          {sol.final && (
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-line pt-3 font-bold">
              <span className="text-accent">תשובה סופית</span>
              <span><InlineText text={sol.final} /></span>
            </p>
          )}
        </section>
      )}
      </div>
    </div>
  );
}
