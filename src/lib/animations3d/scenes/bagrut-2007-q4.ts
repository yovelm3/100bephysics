import { hA, loop, r, riseToG, spec as base, start, xA } from "../../animations/q/bagrut-2007-q4";
import type { Model } from "../../animations/engine";
import type { Item, Panel3, Row3, Scene3D, V3 } from "../types";
import { ask, asked, at2, compact, exact, halo, partFrom, tex, trail } from "./_kit";

/**
 * 2007 q4 in 3D, in a physics lab: a frictionless track; a 0.2 kg body released at A, 1.2 m above C, enters a loop of
 * r = 0.4 m (C bottom, D and F the ends of the horizontal diameter, E the top). Part ה: released at B, 0.9 m above C.
 * The body's place and speed are the verified model's (energy conservation, checked against a step-by-step run).
 * The body rides on the track: its center is one body-radius from the track line, on the side the track pushes it.
 * Arrows: m·g and V in proportion; the track's force N is asked (at E in א, at F in ד), so it always has the exact
 * direction and a fixed length; the body's force on the track N' (ד) likewise.
 * Part ה ("does it reach E?"): the body stops at D, the end of the 2D window, and two see-through copies show the two
 * possible outcomes, with the same look and the same weight, never saying which one happens: (1) it stays on the track
 * and goes round the loop (energy conservation along the track), (2) it leaves the track at the point where the track's
 * force would become zero, and flies as a projectile until it meets the track again.
 */
const k = 4, g = 10, mass = 0.2, rb = 0.06, hB = 0.9;
const P = (x: number, y: number, z = 0) => at2(k, x, y, z);
const keyOf = (part: number) => (part === 4 ? "B:b" : "A:b");

/** The body's place, the unit direction of motion, the unit normal from the track toward the body, and the speed. */
function onTrack(m: Model, key: string, t: number) {
  const b = m.state(t)[key];
  let d: [number, number] = [b.vx, b.vy];
  if (Math.hypot(d[0], d[1]) < 1e-6) { const n = m.state(t + 1e-3)[key]; d = [n.x - b.x, n.y - b.y]; }
  const l = Math.hypot(d[0], d[1]) || 1, tx = d[0] / l, ty = d[1] / l;
  // the track pushes the body to the left of its motion: up on the ramp, toward the center inside the loop
  return { x: b.x, y: b.y, tx, ty, nx: -ty, ny: tx, v: Math.hypot(b.vx, b.vy) };
}

// ───────────── part ה: the two possible outcomes from D (released at B, 0.9 m above C) ─────────────

/** The loop's point at angle φ from C (counterclockwise: D at π/2, E at π, F at 3π/2), and its height. */
const loopPt = (phi: number): [number, number] => [r * Math.sin(phi), r - r * Math.cos(phi)];
/** Speed on the track at height y, from energy conservation (released from rest 0.9 m above C). */
const speedAt = (y: number) => Math.sqrt(Math.max(0, 2 * g * (hB - y)));
/** Where the track's force would become zero (v² = −g·r·cos φ together with the energy): cos φ = −2(h − r)/(3r). */
export const PHI_OFF = Math.acos((-2 * (hB - r)) / (3 * r));

/** Option 1, staying on the track from D: φ(τ) by small steps of dφ/dτ = v/r, until it is back at C (φ = 2π). */
const stay = (() => {
  const out: [number, number][] = [[0, Math.PI / 2]];
  const f = (phi: number) => speedAt(loopPt(phi)[1]) / r;
  let tau = 0, phi = Math.PI / 2;
  const h = 1e-3;
  while (phi < 2 * Math.PI) {
    const k1 = f(phi), k2 = f(phi + (h / 2) * k1), k3 = f(phi + (h / 2) * k2), k4 = f(phi + h * k3);
    phi += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4); tau += h;
    out.push([tau, Math.min(phi, 2 * Math.PI)]);
  }
  return out;
})();
const phiAt = (tau: number) => {
  if (tau <= 0) return Math.PI / 2;
  const i = Math.min(stay.length - 1, Math.floor(tau / 1e-3));
  if (i >= stay.length - 1) return stay[stay.length - 1][1];
  const [t0, p0] = stay[i], [t1, p1] = stay[i + 1];
  return p0 + ((p1 - p0) * (tau - t0)) / (t1 - t0);
};
export const STAY_T = stay[stay.length - 1][0];
/** The moment both options part: the body reaches the point where the track's force would be zero. */
export const OFF_T = (() => {
  const i = stay.findIndex(([, p]) => p >= PHI_OFF), [t0, p0] = stay[i - 1], [t1, p1] = stay[i];
  return t0 + ((PHI_OFF - p0) * (t1 - t0)) / (p1 - p0);
})();
const center = (phi: number): [number, number] => [(r - rb) * Math.sin(phi), r - (r - rb) * Math.cos(phi)];
/** Option 2, leaving the track at PHI_OFF: a projectile with the speed there, along the track; until it meets the track. */
// the drawn copy's center runs on a circle of radius r − rb with the same angular speed as the body on the track,
// so it leaves with that speed, and from there it is a projectile (g down)
const offStart = center(PHI_OFF), offV = (speedAt(loopPt(PHI_OFF)[1]) * (r - rb)) / r;
const flight = (s: number): [number, number] => [offStart[0] + offV * Math.cos(PHI_OFF) * s, offStart[1] + offV * Math.sin(PHI_OFF) * s - (g * s * s) / 2];
export const FLY_T = (() => {
  let s = 0.01;
  while (Math.hypot(flight(s)[0], flight(s)[1] - r) < r - rb && s < 3) s += 1e-3;
  return s;
})();
/** The two options at time τ after D (positions of the body's center, in meters). */
export function options(tau: number): { stay: [number, number]; leave: [number, number] } {
  const s = center(phiAt(Math.min(tau, STAY_T)));
  const leave = tau <= OFF_T ? center(phiAt(tau)) : flight(Math.min(tau - OFF_T, FLY_T));
  return { stay: s, leave };
}
/** A close view of the loop (part ד: the force at F). */
const loopView = {
  flat: { target: P(0, 0.42), dir: [0, 0, 1] as V3, span: [1.35 * k, 1.0 * k] as [number, number] },
  persp: { target: P(0, 0.4), dir: [0.6, 0.35, 1] as V3, span: [1.3 * k, 1.0 * k] as [number, number] },
};
export const OPTIONS_T = Math.max(STAY_T, OFF_T + FLY_T) + 0.4;

const given: Row3[] = [
  { heb: "מסת הגוף:", tex: "m = 0.2\\,\\text{kg}" },
  { heb: "רדיוס הלולאה:", tex: "r = 0.4\\,\\text{m}" },
  { heb: "הגובה של A מעל C:", tex: "1.2\\,\\text{m}" },
  { heb: "מסילה בלי חיכוך,", tex: "g = 10\\,\\text{m/s}^2" },
];
const panel = (asked: Row3[], extra: Row3[] = []): Panel3 => ({ given: [...given, ...extra], asked });

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  base,
  k,
  // 1 N → 0.5 units (m·g = 2 N ≈ 1 unit); 1 m/s → 0.3 units
  scale: { force: 0.5, vel: 0.3 },
  // the camera follows the body along the track (never closer than 1.1 m across, about the whole loop)
  follow: { min: 1.1 * k },
  views: {
    // from A to the loop, close enough to read the forces at E, F and D (G is at the right edge)
    flat: { target: P(-0.5, 0.58), dir: [0, 0, 1], span: [2.3 * k, 1.3 * k] },
    persp: { target: P(-0.45, 0.5), dir: [0.6, 0.35, 1], span: [2.2 * k, 1.25 * k] },
  },
  allowNumbers: ["10"],
  setting: () => {
    const pts: V3[] = [...start(hA), ...loop, ...riseToG().slice(1)].map(([x, y]) => P(x, y));
    const sB = start(hB)[0];
    const items: Item[] = [
      { kind: "ground", id: "ground", y: -0.02 * k, center: [-0.4 * k, 0], size: [3.6 * k, 1.6 * k], rough: true },
      { kind: "track", id: "track", pts, width: 0.22 * k, smooth: true, floorY: -0.02 * k },
    ];
    // the points of the question's drawing, each with a small mark on the track
    const pts2: [string, number, number, [number, number]][] = [
      ["A", xA, hA, [-18, -12]], ["B", sB[0], hB, [-18, -10]], ["C", 0, 0, [0, 20]], ["D", r, r, [22, 0]],
      ["E", 0, 2 * r, [0, -20]], ["F", -r, r, [-22, 0]], ["G", 1.15, 0.85, [18, 0]],
    ];
    for (const [lab, x, y, off] of pts2) {
      items.push({ kind: "sphere", id: `mark${lab}`, at: P(x, y, 0.13), r: 0.012 * k, tone: "text" });
      items.push({ kind: "label", id: `pt${lab}`, at: P(x, y, 0.13), label: tex(lab, "data"), offsetPx: off });
    }
    return items;
  },
  frame: (m, t, part) => {
    const key = keyOf(part), from = partFrom(scene, m, part);
    const ev = (n: string) => m.events[`${part === 4 ? "B" : "A"}:${n}`];
    // part ה: after D the body stays there (the moment of the question), and the two options go on
    const tEnd = part === 4 ? ev("end") : Infinity, tau = t - tEnd;
    const b = onTrack(m, key, Math.min(t, tEnd));
    const c: V3 = P(b.x + rb * b.nx, b.y + rb * b.ny);
    const inLoop = part !== 4 && t >= ev("C") - 1e-9;
    const items: Item[] = compact([
      { kind: "sphere", id: "body", at: c, r: rb * k, tone: "body", look: "ball", label: tex("m", "text") },
      trail("trail", m, key, from, Math.min(t, tEnd), (x, y) => P(x, y, 0.07)),
      b.v > 0.05 && exact(scene, "V", c, [b.v * b.tx, b.v * b.ty, 0], "vel", "vel", "\\vec V"),
      // what the part asks about (owner, 2026-12-13: an orange ring in every part): the body at E (א), the body all the
      // way (ב, ג), the point where the body presses on the track at F (ד), the top point E (ה)
      ((part === 0 && t >= ev("E") - 1e-9) || part === 1 || part === 2) && halo("haloBody", c, rb * k * 1.25),
    ]);
    // inside the loop: unit vector from the body to the loop's center (0, r)
    const ux = -b.x, uy = r - b.y, ul = Math.hypot(ux, uy) || 1;
    const toCenter: V3 = [ux / ul, uy / ul, 0];
    if (part === 0 && t >= ev("E") - 1e-9) {
      // at E both forces point down: side by side, never on top of each other
      items.push(exact(scene, "W", P(b.x - 0.05, b.y + rb * b.ny), [0, -mass * g, 0], "force", "weight", "m\\vec g"));
      items.push(asked("N", P(b.x + 0.05, b.y + rb * b.ny), [0, -1, 0], 1.1, "\\vec N = ?"));
    }
    if (part === 1 && b.v > 0.05) {
      // N is always across the motion: the right-angle mark between N and V
      const n: V3 = [b.nx, b.ny, 0], tt: V3 = [b.tx, b.ty, 0], q = 0.045;
      // the force the part asks about (its role): orange, with the question mark
      items.push(asked("N", c, inLoop ? toCenter : n, 1.1, "\\vec N\\;?", "ask"));
      items.push({ kind: "line", id: "square", pts: [P(c[0] / k + q * n[0], c[1] / k + q * n[1], 0.02), P(c[0] / k + q * (n[0] + tt[0]), c[1] / k + q * (n[1] + tt[1]), 0.02), P(c[0] / k + q * tt[0], c[1] / k + q * tt[1], 0.02)], tone: "text", width: 1 });
    }
    if (part === 2) {
      items.push(exact(scene, "W", c, [0, -mass * g, 0], "force", "weight", "m\\vec g"));
      // the part of the weight along the motion (against it on the way up); hidden where it is the whole weight (at D)
      // or nothing (at C and E), so two arrows never lie on each other
      const along = -mass * g * b.ty;
      if (Math.abs(b.ty) > 0.08 && Math.abs(b.ty) < 0.96) {
        items.push(exact(scene, "Wt", c, [along * b.tx, along * b.ty, 0], "force", "weight", "m\\vec g_{\\parallel}"));
        items.push({ kind: "line", id: "tangent", pts: [P(c[0] / k - 0.16 * b.tx, c[1] / k - 0.16 * b.ty, 0.02), P(c[0] / k + 0.16 * b.tx, c[1] / k + 0.16 * b.ty, 0.02)], tone: "line", dashed: true });
      }
    }
    if (part === 3 && t >= ev("F") - 1e-9) {
      items.push(exact(scene, "W", c, [0, -mass * g, 0], "force", "weight", "m\\vec g"));
      items.push(asked("N", c, toCenter, 0.8, "\\vec N", "contact"));
      // the force of the body on the track, at the touching point: away from the center (Newton's third law)
      items.push(asked("Nt", P(b.x, b.y, 0), [-toCenter[0], -toCenter[1], 0], 1.1, "\\vec N' = ?"));
      items.push(halo("haloF", P(b.x, b.y, 0), rb * k * 1.25));
    }
    if (part === 4 && tau > 0) {
      // the two options: the same see-through copy, the same trail, the same kind of label
      const o = options(tau);
      const path = (pick: "stay" | "leave") => {
        const pts: V3[] = [];
        for (let i = 0; i <= 60; i++) { const p = options((tau * i) / 60)[pick]; pts.push(P(p[0], p[1], 0.09)); }
        return pts;
      };
      items.push({ kind: "sphere", id: "opt1", at: P(o.stay[0], o.stay[1], 0.09), r: rb * k, tone: "body", look: "ball", opacity: 0.55 });
      items.push({ kind: "sphere", id: "opt2", at: P(o.leave[0], o.leave[1], 0.09), r: rb * k, tone: "body", look: "ball", opacity: 0.55 });
      items.push({ kind: "line", id: "optPath1", pts: path("stay"), tone: "line", dashed: true });
      items.push({ kind: "line", id: "optPath2", pts: path("leave"), tone: "line", dashed: true });
      if (tau > OFF_T + 0.05) {
        items.push({ kind: "label", id: "opt1L", at: P(o.stay[0], o.stay[1], 0.09), label: { heb: "אפשרות א: נשאר על המסילה", tone: "text" }, offsetPx: [0, -26] });
        items.push({ kind: "label", id: "opt2L", at: P(o.leave[0], o.leave[1], 0.09), label: { heb: "אפשרות ב: עוזב את המסילה", tone: "text" }, offsetPx: [0, -26] });
      }
      items.push(ask("askE", P(0, 2 * r), "E\\;?", [20, -18]));
      items.push(halo("haloE", P(0, 2 * r, 0.13), rb * k * 1.25));
    }
    return items;
  },
  parts: [
    {
      continuous: true,
      holds: (m) => [{ at: m.events["A:E"], label: "הנקודה הגבוהה בלולאה", where: [0, 2 * r] }],
      caption: "הגוף מחליק בלי חיכוך מ-A, צולל ללולאה ועולה עד הנקודה הכי גבוהה, E. שם הוא הפוך, עם הראש למטה. מה המסילה עושה לו בדיוק באותו רגע: באיזה כוח ולאיזה כיוון?",
      panel: panel([{ heb: "הכוח של המסילה על הגוף בנקודה E:", tex: "\\vec N = ?" }, { heb: "(גודל וכיוון)" }]),
    },
    {
      continuous: true,
      caption: "עקבו אחרי שני חצים לאורך כל הדרך: הכוח של המסילה ומהירות הגוף. מה הזווית ביניהם כל הזמן, ומה זה אומר על העבודה שהמסילה עושה?",
      panel: panel([{ heb: "למה האנרגיה המכנית נשמרת? מה התפקיד של הכוח הנורמלי?" }]),
    },
    {
      continuous: true,
      caption: "בדרך מ-C למעלה עד E הגוף מאט. תסתכלו על כוח הכובד: חלק ממנו מכוון לאורך המסילה. הוא עוזר לתנועה או מפריע לה?",
      panel: panel([{ heb: "למה המהירות קטנה בדרך מ-C ל-E?" }]),
    },
    {
      caption: "עכשיו הגוף בנקודה F, בצד של הלולאה. הפעם לא שואלים מה המסילה עושה לגוף, אלא מה הגוף עושה למסילה.",
      views: loopView,
      note: "שימו לב לניסוח: מבקשים את הכוח שהגוף מפעיל על המסילה, ולא את הכוח שהמסילה מפעילה עליו. החוק השלישי של ניוטון!",
      panel: panel([{ heb: "הכוח שהגוף מפעיל על המסילה בנקודה F:", tex: "\\vec N' = ?" }]),
    },
    {
      to: (m) => m.events["B:end"] + OPTIONS_T,
      caption: "הפעם משחררים את הגוף מ-B, נמוך יותר. בנקודה D הוא נעצר, ושני העתקים שקופים מראים שתי אפשרויות: להישאר על המסילה ולהשלים את הלולאה, או לעזוב אותה וליפול. איזו מהן קורית באמת? את זה צריך להוכיח.",
      panel: panel([{ heb: "האם הגוף מגיע ל-E? אם כן, מה המהירות שלו שם? אם לא, נמקו." }], [{ heb: "הפעם משחררים מ-B, הגובה של B מעל C:", tex: "0.9\\,\\text{m}" }]),
    },
  ],
};
