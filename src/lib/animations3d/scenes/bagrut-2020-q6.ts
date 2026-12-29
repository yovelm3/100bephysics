import { spec as base } from "../../animations/q/bagrut-2020-q6";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { add, mul, unit } from "../math";
import { ask, asked, compact, tex } from "./_kit";

/**
 * 2020 q6 in 3D (batch 9): an imaginary lander, after the flight plan of "Beresheet", seen from above its orbit. The
 * verified model (`base.formula()`) is the lander on its circle around the Moon, 200 km above it (r_S = 1.94·10⁶ m). The
 * Moon and the orbit are to one scale (k = 10⁻⁶); the lander is drawn far larger (rule 2, space). A is where the
 * question's drawing has it: above the Moon (a quarter turn from the model's start).
 * א and ג are about the Earth too: still pictures with the true radii of the Earth and the Moon, the distance between
 * them drawn shorter, as in the question's drawing ("not to scale"; said in a note). ד and ה are about the landing, which
 * the verified model does not run: still pictures; in ד a dashed line, only a sketch, leads from A to the ground.
 * Arrows: the pulls (א) and the speed (ב) are asked: exact direction, fixed length (both pulls the same length, so
 * their ratio is not hinted). ה: the velocity and the jet of gas, whose direction is the question's data; the push on the
 * lander is what the student has to explain, so it is not drawn. Text never moves.
 */
const k = 1e-6, RM = 1.74e6, RE = 6.37e6, rS = RM + 2e5, LANDER = 0.17;
const P = (x: number, y: number): V3 => [x * k, 0, -y * k];
/** The Earth's center, drawn 15 000 km from the Moon's (schematic), to the right as in the question's drawing. */
const EARTH = P(15e6, 0), A = P(0, rS);
export const A_AT = A;

const given: Row3[] = [
  { heb: "הגשושית הגיעה לנקודה", tex: "A", then: ", ומשם היא נעה סביב הירח." },
  { heb: "גובה הנקודה מעל פני הירח:", tex: "h = 200\\,\\text{km}" },
];
const both: Row3[] = [...given, { tex: "r_M", then: "הוא רדיוס מסלול הירח סביב כדור הארץ." }, { tex: "r_S", then: "הוא המרחק של הנקודה ממרכז הירח." }];
const land: Row3[] = [...given, { heb: "המנועים מאטים את הגשושית, והיא נוחתת במהירות אפס.", tex: "m = 164\\,\\text{kg}" }];
const LEG = {
  FE: { tone: "ask", tex: "\\vec F_E", heb: "המשיכה של כדור הארץ (האורך לא מראה את הגודל)" } as Legend3,
  FM: { tone: "ask", tex: "\\vec F_M", heb: "המשיכה של הירח (האורך לא מראה את הגודל)" } as Legend3,
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של הגשושית (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[] = []): Panel3 => ({ given: gv, asked: q, legend });
const VIEW = (target: V3, w: number, h = w): Scene3D["views"] => ({
  flat: { target, dir: [0, 1, 0.002], span: [w, h] },
  // hardly tilted: from lower down the Moon's bulge would hide the top of the orbit, where A is
  persp: { target, dir: [0, 1, 0.05], span: [w, h] },
  flatLabel: "מבט מלמעלה (2D)",
});
const NEAR = VIEW([0, 0, 0], 5.6), FAR = VIEW(P(9e6, 0), 26, 15);
/** ד: a sketch of the way down, from A to the ground, a quarter turn on (not data). */
const DOWN: V3[] = Array.from({ length: 41 }, (_, i) => { const u = i / 40, a = Math.PI / 2 + (u * Math.PI) / 2, r = rS - (rS - RM) * u * u; return P(r * Math.cos(a), r * Math.sin(a)); });
/** The Moon's bulge would hide an arrow toward its center: such an arrow is drawn over it. */
const over = (a: Item): Item => (a.kind === "arrow" ? { ...a, over: true } : a);
const NOTE_FAR = "המרחק בין כדור הארץ לירח מקוצר בציור, כמו בתרשים של השאלה. הרדיוסים שלהם אמיתיים.";

export const scene: Scene3D = {
  id: base.id,
  world: "space",
  fx: {},
  base,
  k,
  scale: {},
  views: NEAR,
  setting: () => [{ kind: "planet", id: "moon", r: RM * k, spin: 0, look: "moon" }],
  frame: (m, t, part) => {
    const lander = (at: V3, dir: V3): Item => ({ kind: "sphere", id: "lander", at, r: part === 0 || part === 2 ? 0.32 : LANDER, tone: "paint", look: "station", dir });
    const nameA: Item = { kind: "label", id: "nA", at: A, label: tex("A", "data"), offsetPx: [-18, -16] };
    if (part === 0 || part === 2) {
      const toE = unit(add(EARTH, mul(A, -1)));
      return compact([
        { kind: "planet", id: "earth", r: RE * k, spin: 0, at: EARTH },
        { kind: "ring", id: "orbit", center: [0, 0, 0], r: rS * k, normal: "y", tone: part === 2 ? "ask" : "line", dashed: true },
        // the Moon's own way around the Earth, a stretch of it
        { kind: "line", id: "moonWay", pts: Array.from({ length: 41 }, (_, i): V3 => { const a = Math.PI + 0.42 * (i / 20 - 1); return [EARTH[0] + EARTH[0] * Math.cos(a), 0, EARTH[0] * Math.sin(a)]; }), tone: "line", dashed: true },
        lander(A, [-1, 0, 0]), nameA,
        part === 0 && over(asked("FE", A, toE, 3)),
        part === 0 && over(asked("FM", A, [0, 0, 1], 3)),
        { kind: "label", id: "nEarth", at: add(EARTH, [0, 0, RE * k]), label: { heb: "כדור הארץ", tone: "data" }, offsetPx: [0, 16] },
        { kind: "label", id: "nMoon", at: P(0, -rS), label: { heb: "הירח", tone: "data" }, offsetPx: [0, 18] },
        part === 0 ? ask("ask", P(6e6, 6.4e6), "\\dfrac{F_E}{F_M} = ?", [0, 0])
          : { kind: "label", id: "ask", at: P(6e6, 6.4e6), label: { heb: "עומר או דנה?", tone: "ask" }, offsetPx: [0, 0] },
      ]);
    }
    const name: Item = { kind: "label", id: "nMoon", at: [0, RM * k, 0], label: { heb: "הירח", tone: "data" }, offsetPx: [0, 0] };
    const BADGE = P(0, 1.42 * rS);
    if (part === 4) {
      // ה: on the way down, a moment before the ground: moving toward the Moon, the gas thrown out ahead of it
      const at = P(0, 1.42 * RM);
      return [
        lander(at, [0, 0, 1]), name,
        over(asked("v", add(at, [0.55, 0, -0.15]), [0, 0, 1], 0.6, undefined, "vel")),
        ...[-0.09, 0, 0.09].map((x, i): Item => ({ kind: "line", id: `gas${i}`, pts: [add(at, [x * 0.4, 0, 0.18]), add(at, [x * 2, 0, 0.52])], tone: "paint", width: 2 })),
        { kind: "label", id: "nGas", at: add(at, [-0.22, 0, 0.36]), label: { heb: "גזים", tone: "data" }, offsetPx: [-20, 0] },
        { kind: "label", id: "ask", at: P(0, -2.25e6), label: { heb: "למה זה מאט אותה?", tone: "ask" }, offsetPx: [0, 0] },
      ];
    }
    const b = m.state(part === 3 ? m.events.lap1 / 4 : t).b, c = P(b.x, b.y), l = Math.hypot(b.vx, b.vy), dir: V3 = [b.vx / l, 0, -b.vy / l];
    return compact([
      { kind: "ring", id: "orbit", center: [0, 0, 0], r: rS * k, normal: "y", tone: "line", dashed: true },
      lander(c, dir), name,
      { kind: "sphere", id: "dotA", at: A, r: 0.035, tone: "text" }, nameA,
      part === 1 && asked("v", c, dir, 0.9, undefined, "vel"),
      part === 3 && { kind: "line", id: "down", pts: DOWN, tone: "ask", dashed: true },
      ask("ask", BADGE, part === 1 ? "v_A = ?" : "W = ?", [0, 0]),
    ]);
  },
  parts: [
    {
      still: 0, follow: false, views: FAR,
      caption: "שני גופים מושכים את הגשושית. כדור הארץ כבד הרבה יותר, אבל הוא גם רחוק הרבה יותר. בחוק הכבידה המרחק בריבוע, אז מי מהם מנצח?",
      note: NOTE_FAR,
      panel: panel(both, [{ heb: "היחס בין הכוח של כדור הארץ לכוח של הירח בנקודה", tex: "A:\\ \\dfrac{F_E}{F_M} = ?" }], [LEG.FE, LEG.FM]),
    },
    {
      follow: false,
      caption: "במסלול מעגלי הכבידה של הירח היא הכוח היחיד שמושך את הגשושית אל המרכז. זהירות: הרדיוס נמדד ממרכז הירח, לא מהקרקע שלו.",
      panel: panel(given, [{ heb: "גודל המהירות של הגשושית במסלול המעגלי:", tex: "v_A = ?" }], [LEG.v]),
    },
    {
      still: 0, follow: false, views: FAR,
      caption: "החוק השלישי של קפלר משווה בין שני גופים שמקיפים את אותו מרכז. בדקו: את מי מקיף הירח, ואת מי מקיפה הגשושית?",
      note: NOTE_FAR,
      panel: panel([...both, { heb: "עומר: אפשר לחשב את", tex: "T_S", then: "מתוך" }, { tex: "r_M,\\ T_M", then: "בעזרת קפלר. דנה לא מסכימה." }], [{ heb: "מי צודק, עומר או דנה? נמקו." }]),
    },
    {
      still: 0, follow: false, views: NEAR,
      caption: "השוו את האנרגיה המכנית הכוללת בשני רגעים: במסלול יש גם אנרגיה קינטית וגם כבידתית, ועל הקרקע נשארת רק אחת מהן. ההפרש הוא העבודה של המנועים.",
      note: "קו הנחיתה המקווקו הוא איור בלבד. העבודה לא תלויה בצורה של הדרך.",
      panel: panel(land, [{ heb: "העבודה על הגשושית מהמסלול ועד הנחיתה:", tex: "W = ?" }]),
    },
    {
      still: 0, follow: false, views: NEAR,
      caption: "המנוע דוחף את הגזים קדימה. מה הגזים עושים למנוע באותו רגע? חשבו על שני אנשים על גלגיליות שדוחפים זה את זה.",
      note: "ההנפשה לא מראה את הנחיתה עצמה.",
      panel: panel([...land, { heb: "בנחיתה המנועים פולטים גזים בכיוון התנועה של הגשושית." }], [{ heb: "למה המנועים פולטים את הגזים דווקא בכיוון הזה?" }], [LEG.v]),
    },
  ],
};
