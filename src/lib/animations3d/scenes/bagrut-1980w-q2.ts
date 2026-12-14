import { spec as base } from "../../animations/q/bagrut-1980w-q2";
import type { Graph3, Item, Panel3, Row3, Scene3D } from "../types";
import { ask, heb, compact, exact, trail } from "./_kit";

/**
 * 1980 winter q2 in 3D: a 20 g body moves by the question's velocity graph: 500 m/s for 0.02 s, a sharp slow-down to
 * 100 m/s in 0.002 s, then 100 m/s up to 0.03 s. Every place is the verified model's (`base.formula()`, the areas under
 * the graph): 10 m fast, 0.6 m while slowing down, 0.8 m slow.
 * Part א asks the student to invent a story for the graph, so the body is a plain steel ball with nothing around it
 * that would give a story away. Rule 2 (owner): a 20 g ball is drawn 36 cm across, so it shows on a phone; its center is
 * the model's point.
 * Arrows: the velocity is data (the graph), in proportion. The net force is asked (ב) and would give the answer by its
 * presence or length, so ב marks it only with its badge.
 */
const k = 1;
export const R = 0.18;
const H = 1.2;
const SETTING: Item[] = [{ kind: "ground", id: "ground", y: 0, center: [5.7, 0], size: [24, 10], rough: false }];

/** The question's graph (data): v (m/s) against t (s), with the numbers printed on it. */
export const GRAPH: Graph3 = {
  x: { label: "t\\,(\\text{s})", max: 0.033, ticks: [0.01, 0.02, 0.03] },
  y: { label: "v\\,(\\text{m/s})", min: 0, max: 550, ticks: [100, 200, 300, 400, 500] },
  lines: [{ pts: [[0, 500], [0.02, 500], [0.022, 100], [0.03, 100]], tone: "body" }],
  title: "הגרף בשאלה (השבירה השנייה ב-0.022):",
};
const given: Row3[] = [{ heb: "מסת הגוף:", tex: "20\\,\\text{g}" }, { heb: "מהירות הגוף לפי הזמן: בגרף." }];
const panel = (a: Row3[]): Panel3 => ({ given, asked: a, graph: GRAPH });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  base,
  k,
  // 500 m/s → 3 units
  scale: { vel: 0.006 },
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [5.7, 1.5, 0], dir: [0, 0, 1], span: [13, 4] },
    persp: { target: [5.7, 1.5, 0], dir: [0.12, 0.08, 1], span: [13, 4] },
  },
  allowNumbers: ["0.01", "0.02", "0.03", "0.022", "100", "200", "300", "400", "500"],
  setting: () => SETTING,
  frame: (m, t, part) => {
    const b = m.state(t).b;
    const items = compact([
      { kind: "sphere", id: "ball", at: [b.x, H, 0], r: R, tone: "body", look: "ball" },
      trail("path", m, "b", 0, t, (x) => [x, H, 0]),
      b.vx > 1e-6 && exact(scene, "v", [b.x, H + 0.45, 0], [b.vx, 0, 0], "vel", "vel", "\\vec v"),
    ]);
    // א: the student invents the story; the picture only asks what happened where the ball slowed down
    if (part === 0 && t >= m.events.brakeEnd - 1e-9) items.push({ kind: "label", id: "askWhat", at: [(m.values["x@brakeStart"] + m.values["x@brakeEnd"]) / 2, H, 0], label: heb("מה קרה כאן?", "ask"), offsetPx: [0, 46] });
    if (part === 1) items.push(ask("askF", [b.x, H, 0], "\\Sigma F = ?", [0, 46]));
    return items;
  },
  parts: [
    {
      caption: "גוף קטן טס מהר מאוד, ובבת אחת, בתוך זמן קצרצר, מאבד את רוב המהירות שלו וממשיך לאט. מה יכול לגרום לדבר כזה במציאות? המציאו סיפור עם המספרים מהגרף.",
      panel: panel([{ heb: "בעיה מציאותית שמתאימה לגרף, עם המספרים שבו." }]),
    },
    {
      caption: "שלושה שלבים: מהירות קבועה, בלימה חדה, ושוב מהירות קבועה. לפי החוק השני של ניוטון, הכוח השקול קשור לשינוי במהירות. מה הוא בכל שלב?",
      panel: panel([{ heb: "גודל הכוח השקול בכל אחד משלושת השלבים:", tex: "\\Sigma F = ?" }]),
    },
  ],
};
