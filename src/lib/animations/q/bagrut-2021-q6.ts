import { orbitSpec } from "./_space";

/**
 * 2021 q6: a tennis ball on a circle 3200 km above the Earth (r = 9.57·10⁶ m), the model of the scene. The tower is
 * drawn turning with the Earth, once a day, out to the height where the floor stops pushing (r = 4.22·10⁷ m, one
 * turn a day, like a geostationary orbit). Jacob is drawn on the tower at 3200 km.
 */
const G = 6.67e-11, ME = 5.97e24, RE = 6.37e6, gm = G * ME, r = RE + 3.2e6, DAY = 86400;
const rG = ((gm * DAY * DAY) / (4 * Math.PI ** 2)) ** (1 / 3);
export const spec = orbitSpec({
  id: "bagrut-2021-q6", R: RE, r, gm, laps: 1, span: rG,
  answers: { v: [Math.sqrt(gm / r), 0.01] },
  extra: (P, _c, t) => {
    const a = Math.PI + (2 * Math.PI * t) / DAY, ca = Math.cos(a), sa = Math.sin(a);
    P.line(RE * ca, RE * sa, rG * ca, rG * sa, { tone: "line", w: 3 });
    P.circle(r * ca, r * sa, 4, { fill: "runner" });
    P.heb(r * ca, r * sa, "יעקב", { tone: "data", size: 11, dyPx: 16 });
    P.ring(0, 0, rG, { tone: "idle", w: 1, dash: "5 5" });
  },
  parts: [
    { caption: "יעקב עומד על רצפת המגדל, רחוק מאוד מכדור הארץ. מי מושך אותו, ומי דוחף אותו?", ask: "?", at: "center" },
    { caption: "בלי סיבוב, יעקב במנוחה. כמה חזק הרצפה צריכה לדחוף?", ask: "N = ?", at: "center" },
    { caption: "המגדל מסתובב עם כדור הארץ, ויעקב נע איתו במעגל. האם הרצפה צריכה לדחוף פחות או יותר?", ask: "N ?", at: "center" },
    { caption: "הכדור שנזרק משם מקיף את כדור הארץ לבד, בלי מגדל. כמה זמן לוקח לו סיבוב?", ask: "T = ?", at: "sat" },
    { caption: "ככל שעולים, המגדל צריך לדחוף פחות. באיזה גובה הוא כבר לא דוחף בכלל?", ask: "h = ?", at: "orbit" },
  ],
});
