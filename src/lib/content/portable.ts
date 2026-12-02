import type { Exercise, SolutionStep } from "./schema";

/**
 * Portable question format: a flat, platform-neutral view of one exercise file, for exporting the pool to
 * other platforms later (an adapter per platform maps this shape to its own). Contains answers and solutions,
 * so it is built on the server / in scripts only, never sent to a student's browser.
 */
export type PortableAnswer =
  | { type: "number"; value: number; unit: string; tolerancePct: number | null }
  | { type: "multi"; items: { label: string; value: number; unit: string; tolerancePct: number | null }[] }
  | { type: "choice"; choices: string[]; correct: number }
  | { type: "open" };

export type PortableQuestion = {
  id: string;
  topic: string;
  subtopic: string;
  source: { year: number | null; label: string | null };
  level: "high-school" | "mechina";
  highSchoolChallenge: boolean;
  difficulty: number;
  /** Text with inline LaTeX as $...$ */
  stem: string;
  figure: { type: "svg" | "image"; file: string; alt: string } | null;
  media3dUrl: string | null;
  verified: boolean;
  subQuestions: {
    label: string;
    intro: string | null;
    prompt: string;
    answer: PortableAnswer;
    finalAnswer: string;
    solution: SolutionStep[];
  }[];
};

export function toPortable(e: Exercise): PortableQuestion {
  return {
    id: e.id,
    topic: e.topic,
    subtopic: e.subtopic,
    source: { year: e.source.year, label: e.source.label },
    level: e.level,
    highSchoolChallenge: e.highSchoolChallenge,
    difficulty: e.difficulty,
    stem: e.stem,
    figure: e.figure ? { type: e.figure.type, file: e.figure.file, alt: e.figure.alt } : null,
    media3dUrl: e.media3dUrl,
    verified: e.verification?.status === "verified",
    subQuestions: e.parts.map((p) => ({
      label: p.label,
      intro: p.intro ?? null,
      prompt: p.question,
      answer:
        p.answer.type === "number"
          ? { type: "number", value: p.answer.value, unit: p.answer.unit, tolerancePct: p.answer.tolerancePct ?? null }
          : p.answer.type === "multi"
            ? { type: "multi", items: p.answer.items.map((i) => ({ label: i.label, value: i.value, unit: i.unit, tolerancePct: i.tolerancePct ?? null })) }
            : p.answer.type === "choice"
              ? { type: "choice", choices: p.answer.choices, correct: p.answer.correct }
              : { type: "open" },
      finalAnswer: p.finalAnswer,
      solution: p.solution,
    })),
  };
}

/**
 * Who sees a question (same rule as my_track() in the database RLS):
 * high school: every "high-school" question + "mechina" questions marked highSchoolChallenge; mechina: everything.
 */
export function visibleToTrack(track: "highschool" | "mechina", q: { level: "high-school" | "mechina"; highSchoolChallenge: boolean }): boolean {
  if (track === "mechina") return true;
  return q.level === "high-school" || q.highSchoolChallenge;
}
