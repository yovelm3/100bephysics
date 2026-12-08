import q1999 from "../../../../content/bagrut/dynamics/bagrut-1999-q2.json";
import q2005 from "../../../../content/bagrut/energy/bagrut-2005-q5.json";
import q2007 from "../../../../content/bagrut/circular/bagrut-2007-q4.json";
import q2009 from "../../../../content/bagrut/kinematics/bagrut-2009-q1.json";
import q2015 from "../../../../content/bagrut/gravitation/bagrut-2015-q5.json";

/** The 5 questions of the 3D pilot, in the order of the topics. Only the stem and the part questions leave the server. */
const ALL = [q2009, q1999, q2007, q2005, q2015];
export const TOPIC: Record<string, string> = {
  "bagrut-2009-q1": "קינמטיקה",
  "bagrut-1999-q2": "דינמיקה",
  "bagrut-2007-q4": "תנועה מעגלית",
  "bagrut-2005-q5": "עבודה ואנרגיה (קפיץ, תנועה הרמונית)",
  "bagrut-2015-q5": "כבידה",
};
export type PilotQuestion = { id: string; label: string; stem: string; parts: { label: string; question: string; intro?: string }[] };
export const PILOT: PilotQuestion[] = ALL.map((q) => ({
  id: q.id,
  label: q.source.label,
  stem: q.stem,
  parts: (q.parts as { label: string; question: string; intro?: string }[]).map((p) => ({ label: p.label, question: p.question, ...(p.intro ? { intro: p.intro } : {}) })),
}));
