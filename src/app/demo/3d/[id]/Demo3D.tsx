"use client";

import { useState } from "react";
import { ANIMATIONS_3D } from "@/components/animation3d/registry";
import { InlineText } from "@/components/SolutionSteps";

/** Part tabs + the 3D figure of the chosen part. */
export function Demo3D({ id, parts }: { id: string; parts: { label: string; question: string; intro?: string }[] }) {
  const [current, setCurrent] = useState(0);
  const Animation = ANIMATIONS_3D[id];
  const p = parts[current];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="tablist">
        {parts.map((x, i) => (
          <button key={x.label} role="tab" aria-selected={i === current} onClick={() => setCurrent(i)}
            className={`min-h-11 min-w-14 flex-1 rounded-xl border px-3 py-2 font-bold ${i === current ? "border-cta bg-cta text-on-cta" : "border-line bg-surface text-accent"}`}>
            סעיף {x.label}
          </button>
        ))}
      </div>
      {p.intro && <p className="leading-relaxed"><InlineText text={p.intro} /></p>}
      <p className="font-semibold">
        {p.label}. <InlineText text={p.question} />
      </p>
      {Animation && <Animation key={current} part={current} />}
    </div>
  );
}
