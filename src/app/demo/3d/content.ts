import q1999 from "../../../../content/bagrut/dynamics/bagrut-1999-q2.json";
import q2005 from "../../../../content/bagrut/energy/bagrut-2005-q5.json";
import q2007 from "../../../../content/bagrut/circular/bagrut-2007-q4.json";
import q2009 from "../../../../content/bagrut/kinematics/bagrut-2009-q1.json";
import q2015 from "../../../../content/bagrut/gravitation/bagrut-2015-q5.json";
import k2002 from "../../../../content/bagrut/kinematics/bagrut-2002-q1.json";
import k2008 from "../../../../content/bagrut/kinematics/bagrut-2008-q1.json";
import k2011 from "../../../../content/bagrut/kinematics/bagrut-2011-q1.json";
import k2015 from "../../../../content/bagrut/kinematics/bagrut-2015-q1.json";
import k2016 from "../../../../content/bagrut/kinematics/bagrut-2016-q1.json";
import k1980w from "../../../../content/bagrut/kinematics/bagrut-1980w-q2.json";
import k1981 from "../../../../content/bagrut/kinematics/bagrut-1981-q1.json";
import k1984 from "../../../../content/bagrut/kinematics/bagrut-1984-q1.json";
import k1984c from "../../../../content/bagrut/kinematics/bagrut-1984c-q2.json";
import k1988 from "../../../../content/bagrut/kinematics/bagrut-1988-q1.json";

/**
 * The questions with a 3D figure: the 5 pilot questions (one per topic), then batch 1 (the first 10 kinematics
 * questions, in the order the site lists them). Only the stem and the part questions leave the server.
 */
const ALL = [q2009, q1999, q2007, q2005, q2015];
const BATCH1 = [k2015, k2002, k2008, k2011, k2016, k1980w, k1984c, k1981, k1984, k1988];
export const TOPIC: Record<string, string> = {
  "bagrut-2009-q1": "קינמטיקה",
  "bagrut-1999-q2": "דינמיקה",
  "bagrut-2007-q4": "תנועה מעגלית",
  "bagrut-2005-q5": "עבודה ואנרגיה (קפיץ, תנועה הרמונית)",
  "bagrut-2015-q5": "כבידה",
  ...Object.fromEntries(BATCH1.map((q) => [q.id, q.subtopic === "kin-graphs" ? "קינמטיקה: גרפים של תנועה" : "קינמטיקה: תנועה בקו ישר"])),
};
export type PilotQuestion = { id: string; label: string; stem: string; parts: { label: string; question: string; intro?: string }[] };
const pick = (q: (typeof ALL)[number] | (typeof BATCH1)[number]): PilotQuestion => ({
  id: q.id,
  label: q.source.label,
  stem: q.stem,
  parts: (q.parts as { label: string; question: string; intro?: string }[]).map((p) => ({ label: p.label, question: p.question, ...(p.intro ? { intro: p.intro } : {}) })),
});
export const PILOT: PilotQuestion[] = ALL.map(pick);
export const BATCH: PilotQuestion[] = BATCH1.map(pick);
/** Every question with a 3D figure (the demo pages). */
export const QUESTIONS3D: PilotQuestion[] = [...PILOT, ...BATCH];
