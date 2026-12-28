import { spec as base } from "../../animations/q/bagrut-2026-q4";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul } from "../math";
import { ask, asked, compact, measure, tex, moving } from "./_kit";

/**
 * 2026 q4 in 3D (batch 3): a 100 g block is sent from C at 4 m/s along a flat stretch CB and up a slope BA, in four
 * experiments. Every place is the verified model's (`base.formula()`: s, the distance along the track from C): 1, no
 * friction, up to A (h = 0.8 m); 2, with friction, up to A₁ (20% lower) and back to C; 3, a force F along the motion
 * all the way to A₁; 4, the same F, horizontal to the left. The slope's angle and the length of CB are not given: as in
 * the 2D model, 30° and 1 m (no answer depends on them).
 * Rule 2 (documented enlargement): the block is drawn 14 cm across, so it reads on a phone in the picture of the whole
 * 2 m track. The model's point is the middle of the block's face on the track.
 * Arrows: the speed at C is asked (ג), so the velocity has the exact direction and a fixed length in every part; F is
 * found only from ד's answer, so it is fixed-length too (exact direction: along the motion in ד, horizontal in ה);
 * friction's size is never given (fixed length, against the motion). ה asks *where* experiment 4 reaches 4 m/s, so its
 * part ends as the block reaches B: the picture never shows the place (the answer). Text never moves: the arrows carry
 * no labels (the legend names them), the points' names and every badge stand still.
 */
const k = 1, al = Math.PI / 6, sn = Math.sin(al), cs = Math.cos(al), LBC = 1;
export const SIZE = 0.14;
const HA = 0.8, HA1 = 0.64;
/** A point of the track at distance s from C (C at x = 1, B at 0, the slope up to the left). */
const onTrack = (s: number): V3 => (s <= LBC ? [LBC - s, 0, 0] : [-(s - LBC) * cs, (s - LBC) * sn, 0]);
const sAtHeight = (y: number) => LBC + y / sn;
/** The block's center at distance s: its face on the track, lifted half its size along the track's normal. */
export const blockCenter = (s: number): V3 => add(onTrack(s), mul(s <= LBC ? [0, 1, 0] : [sn, cs, 0], SIZE / 2));
const TOP = sAtHeight(0.95);
/** Which experiment each part plays. */
const RUN = ["e1", "e2", "e2", "e3", "e4"] as const;

const base0: Row3[] = [
  { heb: "מסת הגוף:", tex: "m = 100\\,\\text{g}" },
  { heb: "המהירות ההתחלתית ב-C, לכיוון B:", tex: "V_0 = 4\\,\\text{m/s}" },
  { heb: "בלי התנגדות אוויר." },
];
const G: Record<string, Row3[]> = {
  e1: [...base0, { heb: "הניסוי הראשון: בלי חיכוך. הגוף נעצר לרגע ב-A, בגובה", tex: "h" }],
  e2: [...base0, { heb: "הניסוי השני: עם חיכוך. הגוף נעצר לרגע ב-", tex: "A_1", then: "שנמוכה ב-20% מ-A." }],
  e3: [...base0, { heb: "הניסוי השלישי: עם חיכוך, וכוח F קבוע בכיוון התנועה. ב-", tex: "A_1", then: "גודל המהירות שוב 4 m/s." }],
  e4: [...base0, { heb: "הניסוי הרביעי: עם חיכוך, אותו כוח F, אופקי שמאלה. במעלה המישור הגוף מגיע ל-4 m/s." }],
};
const LEG = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגוף (האורך לא מראה את הגודל)" } as Legend3,
  f: { tone: "contact", tex: "\\vec f_k", heb: "כוח החיכוך (האורך לא מראה את הגודל)" } as Legend3,
  fMain: { tone: "force", tex: "\\vec f_k", heb: "כוח החיכוך (האורך לא מראה את הגודל)" } as Legend3,
  F: { tone: "force", tex: "\\vec F", heb: "הכוח החיצוני (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  scale: {},
  views: {
    flat: { target: [0.1, 0.45, 0], dir: [0, 0, 1], span: [2.4, 1.2] },
    persp: { target: [0.1, 0.45, 0], dir: [0.1, 0.05, 1], span: [2.4, 1.2] },
  },
  framed: ["track", "roughTrack"],
  allowNumbers: ["20"],
  setting: () => [
    { kind: "ground", id: "floor", y: -0.02, center: [0.2, 0], size: [6, 3], rough: false },
  ],
  frame: (m, t, part) => {
    const run = RUN[part], st = m.state(t)[`${run}.b`], s = st.x, v = st.vx;
    const c = blockCenter(s), up = s > LBC;
    // the direction of motion along the track (s grows toward A)
    const along: V3 = up ? [-cs, sn, 0] : [-1, 0, 0];
    const dir = Math.sign(v);
    const items: Item[] = compact([
      // the track: from the slope's top down to B, then the flat stretch past C (the order sets the deck's underside);
      // polished in the first experiment (no friction), rough in the others
      { kind: "track", id: run === "e1" ? "track" : "roughTrack", pts: [onTrack(TOP), onTrack(LBC), [LBC + 0.2, 0, 0]], width: 0.3, smooth: run === "e1", floorY: -0.02 },
      { kind: "box", id: "block", at: c, size: [SIZE, SIZE, SIZE], rotZ: up ? -al : 0, tone: "body", look: "wood" },
      Math.abs(v) > 1e-6 && (part === 4 ? asked("v", add(c, mul(up ? [sn, cs, 0] : [0, 1, 0], SIZE * 0.75)), mul(along, dir), 0.24, undefined, "vel") : moving(scene, m, part, [`${run}.b`], "v", add(c, mul(up ? [sn, cs, 0] : [0, 1, 0], SIZE * 0.75)), mul(along, v), 0.24)),
      // friction against the motion (experiments 2–4), from the face on the track
      run !== "e1" && Math.abs(v) > 1e-6 && asked("f", add(add(onTrack(s), mul(up ? [sn, cs, 0] : [0, 1, 0], 0.015)), add(mul(along, (-dir * SIZE) / 2), [0, 0, SIZE / 2 + 0.01])), mul(along, -dir), 0.16, undefined, run === "e2" ? "force" : "contact"),
      // F: along the motion (ד), or horizontal to the left (ה)
      run === "e3" && asked("F", c, along, 0.2, undefined, "force"),
      run === "e4" && asked("F", c, [-1, 0, 0], 0.2, undefined, "force"),
    ]);
    // the points' names, still
    const name = (id: string, at: V3, L: string, off: [number, number]) => items.push({ kind: "label", id, at, label: tex(L, "data"), offsetPx: off });
    name("nC", onTrack(0), "C", [0, 18]);
    name("nB", onTrack(LBC), "B", [0, 18]);
    name("nA", onTrack(sAtHeight(HA)), "A", [-16, -8]);
    if (run !== "e1") name("nA1", onTrack(sAtHeight(HA1)), "A_1", [-18, -8]);
    const BADGE: V3 = [0.75, 0.55, 0];
    if (part === 0) items.push(...measure("h", [-HA / sn * cs - 0.18, 0.005, 0], [-HA / sn * cs - 0.18, HA, 0], "h = ?", [-30, 0]));
    if (part === 1) items.push(ask("askW", BADGE, "W_f = ?", [0, 0]));
    if (part === 2) items.push(ask("askVC", BADGE, "v_C = ?", [0, 0]));
    if (part === 3) items.push(ask("askWF", BADGE, "W_F = ?", [0, 0]));
    if (part === 4) items.push(ask("askWhere", BADGE, "v = 4\\,\\text{m/s}\\;?", [0, 0]));
    return items;
  },
  parts: [
    {
      caption: "בלי חיכוך האנרגיה המכנית נשמרת. בנקודה שבה הגוף נעצר לרגע, לאן נעלמה כל האנרגיה הקינטית שהייתה לו ב-C?",
      panel: panel(G.e1, [{ heb: "הגובה של A, שבה הגוף נעצר לרגע:", tex: "h = ?" }], [LEG.v]),
    },
    {
      stress: "חיכוך",
      caption: "עכשיו יש חיכוך, והגוף נעצר נמוך יותר. ההפרש בין האנרגיה שהייתה ב-C לבין האנרגיה ב-A₁ הוא בדיוק מה שהחיכוך לקח.",
      panel: panel(G.e2, [{ heb: "העבודה של כוח החיכוך מ-C עד", tex: "A_1", then: ":" }], [LEG.v, LEG.fMain]),
    },
    {
      caption: "בדרך חזרה החיכוך שוב נגד התנועה, ולכן הוא שוב לוקח אנרגיה. האם הדרך חזרה מ-A₁ ל-C ארוכה, קצרה או שווה לדרך הלוך?",
      panel: panel(G.e2, [{ heb: "גודל המהירות כשהגוף חולף שוב ב-C:", tex: "v_C = ?" }], [LEG.v, LEG.fMain]),
    },
    {
      caption: "האנרגיה הקינטית בסוף שווה לזו שבהתחלה, אבל הגוף עלה לגובה A₁, והחיכוך לקח אנרגיה. מי הכניס את כל האנרגיה הזאת?",
      panel: panel(G.e3, [{ heb: "העבודה של הכוח F מ-C עד", tex: "A_1", then: ":" }], [LEG.v, LEG.f, LEG.F]),
    },
    {
      caption: "אותו גודל של כוח, בכיוון אחר: במעלה המישור רק חלק מהכוח האופקי דוחף לאורך המסלול, והוא גם לוחץ את הגוף אל המישור. מה זה עושה לחיכוך?",
      to: (m) => m.events["e4.B"],
      panel: panel(G.e4, [{ heb: "האם הגוף מגיע ל-4 m/s לפני", tex: "A_1", then: ", בה או אחריה?" }], [LEG.v, LEG.f, LEG.F]),
    },
  ],
};
