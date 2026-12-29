"""Independent solution of the 14 questions of 2013-2015, written from the question texts only, before the stored
answers were opened. Then compared with content/. Run: python3 scripts/verify/independent-2013-2015.py"""
import json, glob, sys
from math import *
g, Gc, ME = 10.0, 6.67e-11, 5.98e24
A = {}
def put(q, **parts): A["bagrut-" + q] = parts   # number, tuple (several boxes), or "#n" = option n
def fit(x, y):
    n = len(x); mx, my = sum(x) / n, sum(y) / n
    s = sum((a - mx) * (b - my) for a, b in zip(x, y)) / sum((a - mx) ** 2 for a in x)
    return s, my - s * mx
put("2015-q1", א=(180 / 3, 180 / 3 / 3.6), ב="#1", ג=90 / 1.0, ד=90 / 1.5, ה="#1")
sl, a0 = fit([.1, .15, .2, .25, .3], [2.5, 2, 1.6, 1.1, .6])
put("2015-q2", ב="#1", ה=degrees(atan2(a0, -sl)))
put("2015-q3", א="#2", ג=((50 - 47.5) * g / 50, (52.5 - 50) * g / 50), ד="#2")
put("2015-q4", א1="#1", א2="#3", ב="#1", ג="#1", ד="#3", ה=sqrt(2))
r = 6.37e6 + 4e5; T = 2 * pi * sqrt(r ** 3 / (Gc * ME))
put("2015-q5", א=Gc * ME / r ** 2, ב="#1", ד=floor(86400 / T), ה="#1")
put("2014-q2", ג1=(25 ** 2 / 2, 25 ** 2 / 16), ד=(1200 - 400) / 1000)
al = radians(53)
put("2014-q4", א=sqrt(2 * g * 5), ב="#2", ג=12 - 5 / 2, ד=65 * g * cos(al), ה=100 * g * (12 - 8) / ((8 - 1) / sin(al)))
rp, Tp = 9.377e6, .3189 * 86400; M = 4 * pi ** 2 * rp ** 3 / (Gc * Tp ** 2)
put("2014-q5", א1=rp * (1.262 / .3189) ** (2 / 3), א2="#2", ב=M, ג=1.3 * 12.5 / 54.3, ד=sqrt(2 * 20 / (Gc * M / 3.4e6 ** 2)))
put("2013-q1", ב="#3", ג="#2", ד=2 * abs(1000 - 20 * 80) / 80 ** 2)
put("2013-q2", א="#1", ד=sqrt(100 / .25))
put("2013-q3", א="#1", ב=4, ג=1.5, ד=.5 * 1500 * 15 ** 2, ה=.5 * 1500 * 15 ** 2 / 3000)
put("2013-q4", ב=2.0, ג=(hypot(2 / .06, 5), degrees(atan(5 / (2 / .06)))), ד1="#1", ד2="#2", ד3="#2")
put("2013-q5", ב=1.16e7 / 7.3e5 - g, ג2="#1", ה="#1")
bad = n = 0
for f in sorted(glob.glob("content/bagrut/*/bagrut-201[345]-q*.json")):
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
