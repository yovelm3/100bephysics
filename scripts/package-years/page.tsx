/**
 * One exam of the offline folder: every question with its drawing, all its parts, the full solutions, and the 3D figure of
 * each part (opened by a button, one at a time, so an old computer never runs several). Data: `window.__EXAM__`.
 */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { InlineText, SolutionSteps, type SolutionStep } from "@/components/SolutionSteps";
import { ZoomFigure } from "@/components/ZoomFigure";
import { Player3D } from "@/components/animation3d/Player3D";
import { SCENES } from "virtual:year-scenes";

type Part = { label: string; intro?: string; question: string; choices?: string[]; steps: SolutionStep[]; final?: string | null };
type Question = { id: string; n: number; stem: string; svg: string | null; alt: string; parts: Part[] };
type Exam = { year: number; years: number[]; questions: Question[] };
const exam = (window as unknown as { __EXAM__: Exam }).__EXAM__;
const print = new URLSearchParams(location.search).has("print");

function QuestionPart({ q, i, open, toggle }: { q: Question; i: number; open: boolean; toggle: () => void }) {
  const p = q.parts[i], [solved, setSolved] = useState(false);
  const scene = SCENES[q.id], after = !!scene.parts?.[i]?.afterGraph;
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5" aria-label={`סעיף ${p.label}`}>
      {p.intro && <p className="leading-relaxed"><InlineText text={p.intro} /></p>}
      <h3 className="text-lg font-bold leading-relaxed">{p.label}. <InlineText text={p.question} /></h3>
      {p.choices && <ul className="flex flex-col gap-1 ps-6">{p.choices.map((c, k) => <li key={k} className="list-disc"><InlineText text={c} /></li>)}</ul>}
      {!print && (
        <div className="flex flex-wrap items-center gap-4 print:hidden">
          <button type="button" onClick={toggle} aria-expanded={open} className="min-h-11 rounded-xl bg-cta px-5 font-bold text-on-cta">
            {open ? "סגירת ההנפשה" : `הצגת ההנפשה של סעיף ${p.label}`}
          </button>
          {open && after && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={solved} onChange={(e) => setSolved(e.target.checked)} />
              הצגת הגרף שמופיע אחרי תשובה נכונה
            </label>
          )}
        </div>
      )}
      {open && <div className="print:hidden"><Player3D key={i} scene={scene} part={i} solved={solved} /></div>}
      <h4 className="mt-1 font-bold text-accent">פתרון סעיף {p.label}</h4>
      <SolutionSteps steps={p.steps} />
      {p.final && <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-bold"><span className="text-accent">תשובה סופית</span><span><InlineText text={p.final} /></span></p>}
    </section>
  );
}

function Page() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <header className="bg-accent text-on-accent print:hidden">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3" aria-label="בגרויות">
          <a href="start.html" className="font-bold underline">כל הבגרויות</a>
          {exam.years.map((y) => <a key={y} href={`${y}.html`} aria-current={y === exam.year ? "page" : undefined} className={y === exam.year ? "font-bold" : "underline"}>{y}</a>)}
        </nav>
      </header>
      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold">בגרות במכניקה <span className="ltr">{exam.year}</span></h1>
          <nav className="flex flex-wrap gap-2 print:hidden" aria-label="שאלות">
            {exam.questions.map((q) => <a key={q.id} href={`#q${q.n}`} className="flex min-h-11 items-center rounded-xl border border-line bg-surface px-4 font-bold text-accent">שאלה {q.n}</a>)}
          </nav>
        </div>
        {exam.questions.map((q, k) => (
          <article key={q.id} id={`q${q.n}`} className={`flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4 md:p-6 ${k ? "break-before-page" : ""}`}>
            <h2 className="text-2xl font-bold text-accent">שאלה {q.n}</h2>
            <p className="leading-relaxed"><InlineText text={q.stem} /></p>
            {q.svg && <ZoomFigure svg={q.svg} alt={q.alt} className="mx-auto max-w-xl" />}
            {q.parts.map((p, i) => <QuestionPart key={p.label} q={q} i={i} open={open === `${q.id}-${i}`} toggle={() => setOpen(open === `${q.id}-${i}` ? null : `${q.id}-${i}`)} />)}
          </article>
        ))}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
