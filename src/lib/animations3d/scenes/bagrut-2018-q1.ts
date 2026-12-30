import { spec as base } from "../../animations/q/bagrut-2018-q1";
import type { Graph3, Item, Label3, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, at2, compact, exact, measure, tex } from "./_kit";

/**
 * 2018 q1 in 3D (batch 2): from the top of a 100 m tower three identical balls leave at the same moment: A down at
 * 5 m/s, B up at 5 m/s, C from rest. Every height is the verified model's (`base.formula()`): B's top at 0.5 s, A lands
 * at 4 s, C at about 4.47 s, B at 5 s. The question gives only B's velocity graph (down positive), so that graph with
 * its printed ticks is in the side panel, with a cursor at the current moment.
 * Rule 2 (documented enlargement): on a 100 m tower a real ball is a speck on a phone, so each ball is drawn 3.2 m
 * across and the student on the roof 6 m tall. The model's point is the ball's lowest point, so the balls leave from the
 * roof's height and land exactly on the ground. The balls' lines are 8 m apart (the 2D model's), beside the tower.
 * Velocity (owner, 2026-12-16): one vector from each ball along its motion, in exact proportion (frictionless, as in
 * parts א–ד; down arrows end at the ball so they never sink into the ground). Text never moves: the arrows have no
 * labels (the legend names them), the balls' names stand still above their lines, and every badge has a fixed place.
 * ה adds a constant air friction that the verified model does not have, so ה is a still picture at the throw: the two
 * friction forces (asked direction, fixed length) and the two starting velocities (data, exact), nothing more.
 */
const k = 1 / 20;
const P = (x: number, y: number, z = 0): V3 => at2(k, x, y, z);
export const R_BALL = 1.6, PERSON = 6;
const H = 100;
/** ה's own scale: 5 m/s → 0.7 units (14 m), so the two starting velocities read beside the asked frictions. */
const E_SCALE = { vel: 0.14 };
const BALLS = [["a", "A"], ["b", "B"], ["c", "C"]] as const;

const given: Row3[] = [
  { heb: "שלושה כדורים זהים נזרקים באותו רגע מראש מגדל שגובהו", tex: "H", then: "." },
  { heb: "את A זורקים כלפי מטה ואת B כלפי מעלה, באותו גודל מהירות", tex: "V_0", then: ". את C משחררים ממנוחה." },
  { heb: "הכיוון החיובי כלפי מטה, כמו בגרף." },
];
const graph: Graph3 = {
  x: { label: "t (s)", max: 5.5, ticks: [1, 2, 3, 4, 5] },
  y: { label: "v (m/s)", min: -10, max: 50, ticks: [-10, 10, 20, 30, 40, 50] },
  lines: [{ pts: [[0, -5], [5, 45]], tone: "body" }],
  title: "הגרף שבשאלה: המהירות של אחד הכדורים",
};
const LEG: Record<string, Legend3> = {
  v: { tone: "vel", tex: "\\vec v", heb: "המהירות של כל כדור (ליד הכדור)" },
  f: { tone: "ask", tex: "\\vec f", heb: "חיכוך עם האוויר (האורך לא מראה את הגודל)" },
};
const panel = (a: Row3[], legend: Legend3[] = [LEG.v]): Panel3 => ({ given, asked: a, graph, legend });
const askHeb = (id: string, at: V3, s: string): Item => ({ kind: "label", id, at, label: { heb: s, tone: "ask" } as Label3, offsetPx: [0, 0] });

export const scene: Scene3D = {
  id: base.id,
  world: "outdoor",
  fx: { place: "city" },
  base,
  k,
  // 50 m/s → 2.5 units (50 m): arrows in proportion
  scale: { vel: 0.05 },
  axis: { dir: [0, -1, 0] },
  fitWindow: (m) => [0, m.events.landB],
  views: {
    flat: { target: P(0, 50), dir: [0, 0, 1], span: [80 * k, 115 * k] },
    persp: { target: P(0, 50), dir: [0.1, 0.05, 1], span: [80 * k, 115 * k] },
  },
  allowNumbers: ["1", "2", "3", "4", "5", "10", "20", "30", "40", "50", "-10"],
  growing: ["va", "vb", "vc"],
  setting: () => [
    { kind: "ground", id: "ground", y: 0, center: [0, -10 * k], size: [140 * k, 80 * k], rough: true },
    { kind: "box", id: "tower", at: P(22, H / 2), size: [20 * k, H * k, 16 * k], tone: "soft", look: "building" },
    { kind: "actor", id: "student", at: P(15, H), facing: -1, height: PERSON * k, pose: "stand", character: "student" },
  ],
  frame: (m, t, part) => {
    const s = m.state(t);
    const items: Item[] = [];
    for (const [key, L] of BALLS) {
      const q = s[key];
      const c = P(q.x, q.y + R_BALL);
      items.push({ kind: "sphere", id: `ball${L}`, at: c, r: R_BALL * k, tone: "body", look: "ball" });
      // the name stands still above the ball's line (text never moves)
      items.push({ kind: "label", id: `name${L}`, at: P(q.x, H + (part === 6 ? 21 : 9)), label: tex(L, "text"), offsetPx: [0, 0] });
      if (part !== 6 && Math.abs(q.vy) > 1e-6) {
        const side = P(q.x + R_BALL * 1.4, q.y + R_BALL);
        const from: V3 = q.vy > 0 ? side : [side[0], side[1] - q.vy * scene.scale.vel!, side[2]];
        items.push(exact(scene, `v${key}`, from, [0, q.vy, 0], "vel", "vel"));
      }
    }
    const BADGE = P(-30, 70);
    if (part === 0) items.push(ask("askW", BADGE, "A\\,?\\;B\\,?\\;C\\,?", [0, 0]));
    if (part === 1) items.push(...measure("H", P(36, 0.3), P(36, H), "H = ?", [30, 0]));
    if (part === 2 && t >= 2 - 1e-9) items.push(...measure("dy", P(-4, s.a.y + R_BALL), P(-4, s.b.y + R_BALL), "\\Delta y = ?", [-34, 0]));
    if (part === 3) items.push(askHeb("askS", BADGE, "מה המשמעות של השיפוע?"));
    if (part === 4) items.push(askHeb("askI", BADGE, "מה המשמעות של נקודת החיתוך?"));
    if (part === 5) items.push(askHeb("askA", BADGE, "מה המשמעות של השטח?"));
    if (part === 6) {
      const a = s.a, b = s.b;
      // the starting velocities are data (exact, in this part's larger scale); the frictions are asked (fixed length)
      const sc = { scale: E_SCALE }, F = 14 * k;
      const ca = P(a.x - R_BALL * 1.1, a.y + R_BALL), cb = P(b.x - R_BALL * 1.1, b.y + R_BALL);
      items.push(...compact([
        exact(sc, "va0", [ca[0] + 2.2 * R_BALL * k, ca[1] + 5 * E_SCALE.vel, 0], [0, -5, 0], "vel", "vel"),
        exact(sc, "vb0", [cb[0] + 2.2 * R_BALL * k, cb[1], 0], [0, 5, 0], "vel", "vel"),
        asked("fa", ca, [0, 1, 0], F),
        asked("fb", [cb[0], cb[1] + F, 0], [0, -1, 0], F),
      ]));
      items.push(ask("askV", P(-4, 8), "|\\vec v_A|\\;?\\;|\\vec v_B|", [0, 0]));
    }
    return items;
  },
  parts: [
    {
      caption: "איך מזהים גרף מהירות-זמן? מסתכלים על שני דברים: מה המהירות ברגע 0 (ובאיזה סימן), והאם המהירות עוברת דרך אפס בדרך. בדקו כל כדור מול שני הסימנים האלה.",
      panel: panel([{ heb: "הגרף מתאר את המהירות של כדור A, B או C?" }]),
    },
    {
      caption: "מהגרף אפשר לקרוא את המהירות ההתחלתית ואת זמן הנפילה. כתבו משוואת מקום אחת מראש המגדל עד הקרקע, ושימו לב לסימנים לפי הכיוון החיובי.",
      panel: panel([{ heb: "גובה המגדל:", tex: "H = ?" }]),
    },
    {
      caption: "המרחק בין שני גופים ברגע מסוים הוא ההפרש בין המקומות שלהם. כתבו משוואת מקום לכל כדור מאותה נקודת ראשית, הציבו את אותו זמן, והחסירו.",
      panel: panel([{ heb: "המרחק האנכי בין A ל-B ברגע", tex: "t = 2\\,\\text{s}", then: ":" }, { heb: "", tex: "\\Delta y = ?" }]),
    },
    {
      caption: "בכל גרף, השיפוע הוא 'כמה הגודל שעל הציר האנכי משתנה בכל שנייה'. כשהציר האנכי הוא מהירות, איך קוראים לגודל הזה?",
      continuous: true,
      panel: panel([{ heb: "מה המשמעות הפיזיקלית של השיפוע של הגרף?" }]),
    },
    {
      caption: "נקודת החיתוך עם הציר האנכי היא תמיד הערך ברגע t = 0. מה קורה לכדור בדיוק ברגע הזה?",
      continuous: true,
      panel: panel([{ heb: "מה המשמעות הפיזיקלית של נקודת החיתוך עם ציר המהירות?" }]),
    },
    {
      caption: "שטח מתחת לגרף מהירות-זמן הוא 'מהירות כפול זמן'. מה מקבלים כשכופלים מהירות בזמן? ושימו לב: שטח מתחת לציר נספר בסימן שלילי.",
      continuous: true,
      panel: panel([{ heb: "מה המשמעות הפיזיקלית של השטח שבין הגרף לציר הזמן?" }]),
    },
    {
      caption: "כשיש חיכוך, האנרגיה המכנית לא נשמרת: כל מטר של דרך עולה בעבודה של כוח החיכוך. השוו: איזה כדור עובר דרך ארוכה יותר עד הקרקע?",
      still: 0,
      scale: E_SCALE,
      panel: panel([{ heb: "גודל המהירות של A בפגיעה בקרקע לעומת זה של B:", tex: "|\\vec v_A|\\;?\\;|\\vec v_B|" }], [LEG.v, LEG.f]),
    },
  ],
};
