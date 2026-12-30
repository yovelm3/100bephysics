import { spec as base } from "../../animations/q/bagrut-2025-q4";
import type { Item, Legend3, Panel3, Row3, Scene3D, V3 } from "../types";
import { impact, ask, asked, compact, exact } from "./_kit";

/**
 * 2025 q4 in 3D (batch 3): three carts on a smooth horizontal lab rail. A (0.1 kg) and B (0.2 kg) ride right together
 * at 0.6 m/s with a compressed spring between them; the spring lets go, A stops and B leaves; then B hits C (at rest)
 * elastically, comes back at half its speed, and C moves on. Two verified stories (`base.formula()`, joined on one
 * clock as in 2D): "s" the release (א–ג), "c" the collision of B and C (ד, ה). The release story holds both carts in place
 * once A stops, so ב and ג end right there (the moment both ask about); ד and ה end 0.6 s after B and C part. The push is the 2D model's constant
 * force for 0.1 s (its duration is not given; any short push gives the same speeds).
 * Widths are the model's (A 10 cm, B 12 cm, C 16 cm); the height and depth are enlarged to 14 cm, so the names read on a phone; the model's point is each cart's middle. The
 * spring stays on B after the release, at the length it had when A came off it. The model's B–C contact is a stiff
 * spring (they overlap by up to 1.7 cm), so C carries a 2.5 cm spring bumper inside its own 16 cm: the bumper takes the
 * overlap, and the two carts never pass into each other.
 * Arrows: B's speed is asked (ב) and C's (ד), so their velocities have the exact direction and a fixed length in every
 * part; A's speed is data (0.6 m/s, in proportion). Text never moves: the names are painted on the carts, the arrows
 * carry no labels (the legend names them), every badge has a fixed place.
 */
const k = 1;
export const WA = 0.1, WB = 0.12, WC = 0.16, HGT = 0.14, DEPTH = 0.14, BUMP = 0.025;
const Y = HGT / 2;
const cart = (id: string, x: number, w: number, tone: "body" | "b2" | "soft", L: string): Item =>
  ({ kind: "box", id, at: [x, Y, 0], size: [w, HGT, DEPTH], tone, look: "wood", label: { tex: L, tone: "text", onBody: true } });
const spring = (id: string, x0: number, x1: number): Item =>
  ({ kind: "spring", id, from: [x0, Y, 0], to: [x1, Y, 0], coils: 7, radius: 0.022, wire: 0.004, tone: "line" });

const given: Row3[] = [
  { heb: "מסילה אופקית חלקה. המסות:", tex: "m_A = 0.1\\,\\text{kg},\\ m_B = 0.2\\,\\text{kg}" },
  { heb: "A ו-B צמודים בעזרת קפיץ מכווץ חסר מסה, ונעים יחד ימינה במהירות", tex: "V = 0.6\\,\\text{m/s}" },
];
const givenC: Row3[] = [...given, { heb: "B מתנגש התנגשות אלסטית ב-C, שבמנוחה. אחרי ההתנגשות B נע הפוך, במהירות קטנה פי 2." }];
const LEG = {
  vA: { tone: "vel", tex: "\\vec v_A", heb: "המהירות של A" } as Legend3,
  vB: { tone: "vel", tex: "\\vec v_B", heb: "המהירות של B (האורך לא מראה את הגודל)" } as Legend3,
  vC: { tone: "vel", tex: "\\vec v_C", heb: "המהירות של C (האורך לא מראה את הגודל)" } as Legend3,
};
const panel = (gv: Row3[], q: Row3[], legend: Legend3[]): Panel3 => ({ given: gv, asked: q, legend });
const FIXED = 0.2;

export const scene: Scene3D = {
  id: base.id,
  world: "lab",
  fx: { room: true, beams: true },
  base,
  k,
  // 0.6 m/s → 0.24 m: A's velocity in proportion
  scale: { vel: 0.4 },
  axis: { dir: [1, 0, 0] },
  views: {
    flat: { target: [0.6, 0.15, 0], dir: [0, 0, 1], span: [2.2, 0.6] },
    persp: { target: [0.6, 0.15, 0], dir: [0.1, 0.1, 1], span: [2.2, 0.6] },
  },
  setting: () => [
    { kind: "track", id: "rail", pts: [[-0.12, 0, 0], [1.3, 0, 0]], width: 0.18, smooth: true, floorY: -0.15 },
    { kind: "ground", id: "floor", y: -0.15, center: [0.6, 0], size: [5, 3], rough: false },
  ],
  frame: (m, t, part) => {
    const items: Item[] = [];
    // left of the middle: the top middle is where the hold label ("A נעצר!") shows (QA 2026-12-26: it covered the badge)
    const BADGE: V3 = [0.25, 0.42, 0];
    if (part <= 2) {
      const s = m.state(t), A = s["s:A"], B = s["s:B"], apart = t >= m.events["s:apart"] - 1e-9;
      // the spring: between A's right face and B's left face until A comes off it, then on B at that length
      const rest = m.state(m.events["s:apart"])["s:B"].x - m.state(m.events["s:apart"])["s:A"].x - (WA + WB) / 2;
      const bl = B.x - WB / 2;
      items.push(...compact([
        cart("A", A.x, WA, "body", "A"),
        cart("B", B.x, WB, "b2", "B"),
        spring("spring", apart ? bl - rest : A.x + WA / 2, bl),
        Math.abs(A.vx) > 1e-6 && exact(scene, "vA", [A.x, HGT + 0.05, 0], [A.vx, 0, 0], "vel", "vel"),
        Math.abs(B.vx) > 1e-6 && asked("vB", [B.x, HGT + 0.05, 0], [Math.sign(B.vx), 0, 0], FIXED, undefined, "vel"),
        // א: the system (A, the spring and B), outlined
        part === 0 && { kind: "line", id: "system", pts: [[A.x - WA / 2 - 0.03, -0.01, 0.08], [B.x + WB / 2 + 0.03, -0.01, 0.08], [B.x + WB / 2 + 0.03, HGT + 0.03, 0.08], [A.x - WA / 2 - 0.03, HGT + 0.03, 0.08], [A.x - WA / 2 - 0.03, -0.01, 0.08]], tone: "ask", dashed: true },
      ]));
      items.push(ask("ask", BADGE, ["\\Sigma \\vec F_{ext}\\;?", "u_B = ?", "W_A = ?"][part], [0, 0]));
      return items;
    }
    const s = m.state(t), B = s["c:a"], C = s["c:b"];
    // C's bumper: on its left face, inside C's own width; it takes the overlap of the model's stiff contact
    const cl = C.x - WC / 2, front = Math.min(Math.max(B.x + WB / 2, cl), cl + 0.9 * BUMP);
    items.push(...compact([
      cart("B", B.x, WB, "b2", "B"),
      { kind: "box", id: "C", at: [C.x + BUMP / 2, Y, 0], size: [WC - BUMP, HGT, DEPTH], tone: "body", look: "wood", label: { tex: "C", tone: "text", onBody: true } },
      { kind: "box", id: "plate", at: [front + 0.003, Y, 0], size: [0.006, HGT * 0.7, 0.07], tone: "line", look: "steel" },
      spring("bumper", front + 0.006, cl + BUMP),
      Math.abs(B.vx) > 1e-6 && asked("vB", [B.x, HGT + 0.05, 0], [Math.sign(B.vx), 0, 0], FIXED, undefined, "vel"),
      Math.abs(C.vx) > 1e-6 && asked("vC", [C.x, HGT + 0.05, 0], [Math.sign(C.vx), 0, 0], FIXED, undefined, "vel"),
    ]));
    const boom = impact(scene, m, part, "boom", [front, Y, DEPTH / 2], t, m.events["c:hit"], 0.12);
    if (boom) items.push(boom);
    items.push(ask("ask", BADGE, part === 3 ? "u_C = ?" : "m_C = ?", [0, 0]));
    return items;
  },
  parts: [
    {
      continuous: true,
      caption: "מערכת סגורה היא מערכת שהכוחות החיצוניים עליה מתאזנים. הכוח של הקפיץ הוא כוח בין חלקי המערכת. אילו כוחות פועלים מבחוץ?",
      panel: panel(given, [{ heb: "למה A, B והקפיץ הם מערכת סגורה?" }], [LEG.vA, LEG.vB]),
    },
    {
      to: (m) => m.events["s:apart"] + 1e-3,
      caption: "במערכת סגורה התנע הכולל נשמר, גם כשהקפיץ דוחף. כתבו את התנע לפני השחרור ואחריו, כש-A כבר עומד.",
      panel: panel(given, [{ heb: "המהירות של B מיד אחרי ההתנתקות (גודל וכיוון):", tex: "u_B = ?" }], [LEG.vA, LEG.vB]),
    },
    {
      to: (m) => m.events["s:apart"] + 1e-3,
      caption: "משפט העבודה והאנרגיה: העבודה על A שווה לשינוי באנרגיה הקינטית שלו. מה הייתה לו לפני, ומה נשאר לו אחרי?",
      panel: panel(given, [{ heb: "העבודה שהתבצעה על A בזמן ההתנתקות:", tex: "W_A = ?" }], [LEG.vA, LEG.vB]),
    },
    {
      continuous: true,
      to: (m) => m.events["c:sep"] + 0.6,
      caption: "בהתנגשות אלסטית יש שני חוקי שימור. כאן מספיק אחד: כתבו את התנע של B ו-C לפני ואחרי, ושימו לב לסימן של המהירות של B אחרי.",
      panel: panel(givenC, [{ heb: "גודל המהירות של C אחרי ההתנגשות:", tex: "u_C = ?" }], [LEG.vB, LEG.vC]),
    },
    {
      continuous: true,
      to: (m) => m.events["c:sep"] + 0.6,
      caption: "בהתנגשות אלסטית גם האנרגיה הקינטית נשמרת. כשיש לכם את המהירויות של B לפני ואחרי ואת המהירות של C, נשאר נעלם אחד.",
      panel: panel(givenC, [{ heb: "המסה של C:", tex: "m_C = ?" }], [LEG.vB, LEG.vC]),
    },
  ],
};
