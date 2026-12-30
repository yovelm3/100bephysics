"""Independent solution of the 15 questions of 2010-2012, computed here from the question texts and their graphs only,
then compared with content/. Run: python3 scripts/verify/independent-2010-2012.py"""
import json, glob, sys
from math import *
g, Gc, ME, RE = 10.0, 6.67e-11, 5.98e24, 6.37e6
A = {}
def put(q, **parts): A["bagrut-" + q] = parts   # number, tuple (several boxes), or "#n" = option n
def fit(x, y):
    n = len(x); mx, my = sum(x) / n, sum(y) / n
    s = sum((a - mx) * (b - my) for a, b in zip(x, y)) / sum((a - mx) ** 2 for a in x)
    return s, my - s * mx
# 2012
t = [0.08 * i for i in range(7)]; y = [.016, .15, .43, .81, 1.4, 2, 2.84]
v = [(y[i + 1] - y[i - 1]) / .16 for i in range(1, 6)]
gs = fit(t[1:6], v)[0]
put("2012-q1", א=v[2], ב=(v[0], v[1], v[3], v[4]), ד=gs, ה=round(gs) / g)
# numbers for the letters: m=2, th=35deg (at 30 two of the options are equal), V0=4, F=6, t=2
th = radians(35); mu = tan(th); a = g * sin(th) + mu * g * cos(th); dx = 16 / 2 / a
opts = [16 / (4 * g * sin(th)), 16 / (2 * g * sin(th)), 16 / (2 * g), 16 / (4 * g * cos(th))]
vt = (6 + 2 * g * sin(th) - mu * 2 * g * cos(th)) / 2 * 2
opt2 = [6, (3 + g * sin(th)) * 2, (3 - g * sin(th)) * 2, 3]
pick = lambda x, o: "#%d" % (1 + min(range(len(o)), key=lambda i: abs(o[i] - x)))
put("2012-q2", ג=pick(dx, opts), ד1=pick(vt, opt2), ד2="#1")
s, b = (11 - 1) / 2, 1.0; H = s / 4
put("2012-q3", ג=H, ד=sqrt(b * g / (2 * H)))
put("2012-q4", א="#1", ב=.5 * 1e-3 * 1e4 / 1.25, ה="#1")
w = 2 * pi * 90 / 60
put("2012-q5", ב=.6 * g / w ** 2, ג=((90 / 60) ** 2, .6 * .005 * g), ד="#1")
# 2011
d = [.5, .7, .9, 1.1, 1.3, 1.5, 1.7]
put("2011-q1", א="#2", ב=sum(d) / 100 / (7 * .02), ג=(d[4] + d[5]) / 100 / .04, ד=.002 / .02 ** 2, ה=.019)
s, b = fit([1, 2, 3, 4, 5, 6], [.07, .09, .115, .135, .15, .17]); sl = round(s, 2); mu = sl * 12 / (.08 * g)
put("2011-q2", ב=sl, ד=mu, ה=round(b, 2) * 12 / (mu * g), ו=12 * .02)
vb = .1 * .6 / .2; J = .1 * 1.2
put("2011-q3", א1=0.0, א2=vb, ב1=.6, ב2=J, ג1="#1", ג2=2 * J / .08, ד1=.2 * vb / .4, ד2="#1")
s, b = fit([.6, .7, .8, .9, 1.2], [1.45 ** 2, 4, 6.25, 2.8 ** 2, 3.75 ** 2]); h0 = -b / s
put("2011-q4", א2="#2", ג=h0, ד=round(.5 * .2 * (2 * g) * (1.1 - .5) + .2 * g * .3 - .2 * g * 1.1, 6))
r = (Gc * ME * 86400 ** 2 / 4 / pi ** 2) ** (1 / 3); r2 = (Gc * ME * 43200 ** 2 / 4 / pi ** 2) ** (1 / 3)
put("2011-q5", א=24, ב=r - RE, ג=4 * pi ** 2 * r / 86400 ** 2, ד=r2 - RE, ה="#2")
# 2010
F = [1 + 3 * i for i in range(6)]; ac = [.43, 1.66, 2.91, 4.16, 5.4, 6.67]
put("2010-q1", ג1=pick(F[3] / 2.4, [F[3] / (.5 + .1 + 1.8), F[3] / .5, F[3] / 1.5, (F[3] - 5) / 2.4]), ג2="#1", ד=1 / fit(F, ac)[0] - 1.9)
al = radians(30); V = sqrt(g * .2)
put("2010-q2", ב="#1", ג="#1", ה1=V, ה2=2 * pi * .2 * tan(al) / V)
u1 = (25 - 50) / 75 * .3; u2 = 2 * 25 / 75 * .3
put("2010-q3", א1=u1, א2=u2, ב=pick(u2, [50 / 75 * .3, -25 / 75 * .3, 25 / 75 * .3, 100 / 75 * .3]), ד1="#2", ד2="#2")
vc = sqrt(2 * g * 2); vd = sqrt(vc ** 2 - 2 * .3 * g * 1)
put("2010-q4", ב1=vc, ב2=vd, ג=1.5 * vd ** 2 / .01, ד=1 + (vd ** 2 - 2 * .3 * g) / 2 / g, ה="#3")
Ms, rE = 1.99e30, 1.5e11
put("2010-q5", א2=2 * pi * rE / (365 * 86400), ב=(1.01e13 / rE) ** 1.5, ג=Gc * Ms * 800 / 2 / rE, ד="#2")
bad = n = 0
for f in sorted(glob.glob("content/bagrut/*/bagrut-201[012]-q*.json")):
    q = json.load(open(f)); mine = A.get(q["id"], {})
    for p in q["parts"]:
        a = p["answer"]; m = mine.get(p["label"])
        if m is None:
            print("  --", q["id"], p["label"], json.dumps(a, ensure_ascii=False)[:200] if a.get("type") not in ("choice",) else a); continue
        n += 1
        if isinstance(m, str): ok = a.get("correct") == int(m[1:]) - 1; st = a.get("correct")
        else:
            st = [a["value"]] if "value" in a else [x.get("value") for x in a.get("parts", a.get("fields", a.get("values", a.get("items", []))))]
            mm = list(m) if isinstance(m, tuple) else [m]
            ok = len(mm) == len(st) and all(s is not None and abs(s - v) <= .005 * abs(v) for s, v in zip(st, mm))
        if not ok: bad += 1; print("DIFF", q["id"], p["label"], "mine", m, "stored", st, json.dumps(a, ensure_ascii=False)[:300])
print(n, "compared,", bad, "differ"); sys.exit(bool(bad))
