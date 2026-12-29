"""Independent solution of the 42 questions of 2020-2026, written from the question texts only, before the stored
answers were opened. Then compared with content/. Run: python3 scripts/verify/independent-2020-2026.py"""
import json, glob, os, re, sys
from math import *
from fractions import Fraction as F

g = 10.0
# formula sheet data
Gc, ME, RE, MM, RM, DEM, MSUN = 6.67e-11, 5.98e24, 6.38e6, 7.35e22, 1.74e6, 3.84e8, 1.99e30
MU, RU = 8.68e25, 2.56e7
d2r = pi / 180

def fit(x, y):
    n = len(x); mx, my = sum(x) / n, sum(y) / n
    s = sum((a - mx) * (b - my) for a, b in zip(x, y)) / sum((a - mx) ** 2 for a in x)
    return s, my - s * mx

A = {}
def put(q, **parts): A[q] = parts   # number, tuple (several boxes), or "#n" = option n

# ---- 2020
m, gM = 164, 1.67
hstop = gM * 2.45 ** 2 / 2
put("2020-q1", ג=m * (gM + 2), ד=hstop, ה=hstop + 20 * 10 / 2, ו="#2")
s, c = sin(36.9 * d2r), cos(36.9 * d2r)
mu = ((4 - 1) * g * s - 5 * 2) / (5 * g * c)
put("2020-q2", ג=mu, ד=((1 - 4) * g * s - mu * 5 * g * c) / 5)
sl = fit([16, 20, 24, 28, 32], [128, 160, 192, 224, 256])[0]
put("2020-q3", ג="#1", ה1=sl, ה2=sl / g, ו="#2")
J = 0.5 * .01 * 40 + .02 * 40 + .5 * .06 * 40
put("2020-q4", א=-J, ג=abs(.8 - J / 2), ה=J / .09)
w = 2 * pi / .5; k = .06 * w * w; m2 = .06 * (1.2 ** 2 - 1)
put("2020-q5", א="#1", ב=-w * sqrt(.2 ** 2 - .1 ** 2), ג=m2, ד=m2 * g / k * 100, ה="#1")
rs = RM + 2e5
put("2020-q6", א=ME / MM * (rs / DEM) ** 2, ב=sqrt(Gc * MM / rs), ג="#2", ד=-Gc * MM * m / RM + Gc * MM * m / (2 * rs))
# ---- 2021
put("2021-q1", א="#4", ב=30 / 2, ג=30 ** 2 / 4, ד=30 / 5, ה=225 + .5 * 3 * 100 + .5 * 30 * 5)
put("2021-q2", ב="#1", ג1="#3", ג2="#2", ג3="#3", ד="#1", ה=(3 - 2) / 5 * g, ו=2 * 2 * (g + 2))
sl = fit([10, 20, 30, 40, 50], [449.4, 998.6, 1451.6, 1901.0, 2246.8])[0]; v0 = sqrt(sl * g / 2); vy = sqrt(2 * g * 25)
put("2021-q3", א1="#3", א2="#2", ב="#1", ד=v0, ה=(hypot(v0, vy), atan(vy / v0) / d2r))
put("2021-q4", א=(0, -.5 * g * 2), ב=0, ג=10, ד=sqrt(2 * g * 2), ה="#1", ו=2 / (.5 * g))
put("2021-q5", א="#1", ב=.5 * 1e4 * 1e-3 / 1.25, ה="#1")
r = RE + 3.2e6; T = 86400
put("2021-q6", ב=700 * (RE / r) ** 2, ג="#1", ד=2 * pi * sqrt(r ** 3 / (Gc * ME)), ה=(Gc * ME * T * T / (4 * pi * pi)) ** (1 / 3) - RE)
# ---- 2022
area = 36 + (12 + 13) / 2 + (13 + 13.5) / 2 + (13.5 + 13.8) / 2 + (13.8 + 14) / 2 + 42
put("2022-q1", א="#1", ב=(100 / 3.6 / 2.6) / 2, ג=area / 13, ד=14 / 3.5, ה=14 * .75 + 14 * 14 / 7, ו="#2")
put("2022-q2", ב="#1", ג=4 / 3, ד=asin(.25) / d2r, ה="#2", ו="#1")
w = sqrt(.1 * g / (.3 * .4))
put("2022-q3", ב=w / 2 / pi, ג=1.0, ד=1 / 3, ו="#1")
sl, h0 = fit([1, 2, 3, 4, 5], [1.30, 1.12, .88, .73, .53])
put("2022-q4", ב="#1", ג="#1", ה1=h0, ה2=-sl / (2 * .25), ו="#2")
v = sqrt(2 * g * 6)
put("2022-q5", א=v, ב="#1", ג=.4 * 2 * v, ד="#3", ה=(0, sqrt(v * v - 2 * g)), ו="#3")
put("2022-q6", א=DEM / (1 + sqrt(MM / ME)), ב=(10 / 9) ** (2 / 3), ג=Gc * MM / (RM + 2.6e5) ** 2, ד="#1", ה="#2")
# ---- 2023
BK = .5 * .62 + .5 * 5 * .62 ** 2
put("2023-q1", א="#1", ב=.5 * 5 * .3 ** 2, ג=.5 * 5 * .3 ** 2 - .1, ד=BK - .125, ה="?")
put("2023-q2", ב="#1", ג=1, ד=(40, 48, 40), ה="#1", ו="#3")
t = sqrt(12 / g)
put("2023-q3", א=t, ב=(hypot(3, g * t), atan(g * t / 3) / d2r), ג=1.5, ד="#4", ה="#2")
sl, b0 = fit([.6, .8, 1, 1.2, 1.4], [.2, .55, .75, .95, 1.2]); mb = -b0 / (5 * g); R = 2 * mb * g / sl
put("2023-q4", א2="#1", ג=(R, mb), ד=(.6 - b0) / sl, ה=sqrt(g * R))
put("2023-q5", א1="#2", א2="#4", ב=.6 / 1.5, ג="#2", ד=1.2 * (2 - 4), ה="#2")
Tb = 1.51 * 86400; MT = 4 * pi ** 2 * (1.73e9) ** 3 / (Gc * Tb ** 2)
put("2023-q6", א=(1.51 * (2.36 / 1.73) ** 1.5, 1.73e9 * (4.05 / 1.51) ** (2 / 3)), ב="#2", ג1="#1", ג2="#2", ד=MT, ה=MSUN / MT)
# ---- 2024
put("2024-q1", א=(-.4, .8), ב1="#1", ב2="#1", ג1=144 / .8, ג2=30, ד=10 + 2 * 140 / 8 - 30, ה="#4")
sl, b0 = fit([3.5, 4, 4.5, 5, 5.5], [1.9, 2.7, 3.4, 4.2, 5.0])
put("2024-q2", ב="#1", ד1=1 / sl, ד2=-b0 / g, ה=0)
def frq(al): return sqrt(g * tan(al) / (3 + sin(al))) / 2 / pi
put("2024-q3", א="#2", ב=20 / cos(30 * d2r), ג="#2", ד=frq(30 * d2r), ה=frq(acos(20 / 45)))
put("2024-q4", א="#2", ב=.14 * 2 / 7, ג=-.28, ד=-.28 / .005, ה="#2")
put("2024-q5", א=35, ב=-20, ג=sqrt(15), ד=5 + 15 / 4, ה="#3")
put("2024-q6", א=Gc * MU / RU ** 2, ב=Gc * MU / 1.3e8 ** 2, ג=2 * pi * sqrt(1.3e8 ** 3 / (Gc * MU)), ד=(19 / 13) ** 1.5, ה="#1")
# ---- 2025
vx = 74 / 3.6; vy = vx * tan(42 * d2r); H = vy ** 2 / 2 / g; L = vx * vy / g
put("2025-q1", ב=vx / cos(42 * d2r), ג=H, ד=L / sqrt(2 * (H - 1) / g), ה="#1")
a = 22 * d2r
put("2025-q2", ב="#2", ג2="#1", ד=sqrt(2 * g * (sin(a) - .24 * cos(a)) * .3 / sin(a)), ה="#3")
TA = 2 / cos(37 * d2r); r = .3 * tan(37 * d2r)
put("2025-q3", ב=TA, ג=sqrt((TA * sin(37 * d2r) + 3) / (.2 * r)) / 2 / pi, ד="#2", ה="#2", ו="#3")
put("2025-q4", ב=.3 * .6 / .2, ג=-.5 * .1 * .36, ד=.45, ה=.2 * 1.35 / .45)
k = -fit([.6, .4, .2, 0, -.1, -.3, -.5], [-9.4, -6.5, -3, 0, 1.7, 5, 7.8])[0]; w = sqrt(k / .5)
put("2025-q5", א="#2", ג=w, ד=(0, .6 * w), ה="#3")
r = (Gc * ME * 6000 ** 2 / 4 / pi ** 2) ** (1 / 3)
put("2025-q6", א="#2", ב="#1", ג=r, ד=Gc * ME * 14 / 2 * (1 / r - 1 / (r + 1e6)), ה="#3")
# ---- 2026
y = [0, .11, .20, .29, .35, .40, .43, .45, .45, .43, .40]; ts = [.04 * i for i in range(11)]
vs = [(y[i + 1] - y[i - 1]) / .08 for i in range(1, 10)]; acc, vv0 = fit(ts[1:10], vs)
put("2026-q1", א=vs[1], ב=tuple(vs), ד1=vv0, ד2=acc, ה="#1")
put("2026-q2", ג="#1", ד=1.2 / .8)
vf = sqrt(16 + 2 * g * .3)
put("2026-q3", א=.3 + 16 / 20, ב="#3", ג=(vf, acos(4 * cos(37 * d2r) / vf) / d2r), ד2=.25, ה="#2")
put("2026-q4", א=.8, ב=.64 - .8, ג=sqrt(2 * (.8 - .32) / .1), ד=.64 + .16, ה="#1")
put("2026-q5", א="#2", ב="#1", ג="#1", ד="#3", ה="#2")
put("2026-q6", א="#1", ב1="#2", ב2="#1", ב3="#2", ג=9.5 / 2.4e-14 / Gc, ד="#1", ה=1 / sqrt(2.4e-14))


six = [2, 3, 5, 7, 8, 9]
s6, i6 = fit([ts[i] for i in six], [vs[i - 1] for i in six])
assert abs(i6 - 3.091) < .002 and abs(s6 + 10.328) < .002
assert abs(Gc * MU / 26.1e6 ** 2 - 8.4990) < .001  # my mass; with the sheet's 86.98e24: 8.517

# ---- comparison with the stored answers
def near(a, b, tol):
    return abs(a - b) <= max(abs(b) * tol, 1e-9)

# looked at one by one and settled (2026-12-29)
SETTLED = {
    ('2020-q2', 'ד'): 'same size; the sign is the direction, which is written in the answer',
    ('2020-q4', 'א'): 'same size; the stored one is on the sensor (right), mine on the box (left)',
    ('2020-q5', 'ב'): 'same size; the sign is the direction (up)',
    ('2021-q6', 'ב'): 'ratio of distances (310 N) against mass from g = 10 (304 N): both are accepted now (2 %)',
    ('2023-q1', 'ה'): 'needs the drawing; diagram ב checked by eye',
    ('2024-q6', 'א'): "the exam's data sheet gives R = 26.1e6 m for Uranus, not 25.6e6",
    ('2026-q1', 'ד1'): 'fit over the six points of table ב (3.09), mine over nine points (3.00); within the 4 % accepted',
    ('2026-q1', 'ד2'): 'the same',
}
bad = n = opened = settled = 0
for f in sorted(glob.glob('content/bagrut/*/bagrut-202[0-6]-q*.json')):
    j = json.load(open(f)); q = j['id'][7:]; mine = A[q]
    for p in j['parts']:
        a, L = p['answer'], p['label']
        if a['type'] == 'open':
            opened += 1; continue
        n += 1; x = mine.get(L); note = ''
        if x is None: note = 'NOT SOLVED'
        elif a['type'] == 'choice':
            if x != f"#{a['correct'] + 1}": note = f"mine {x} stored #{a['correct'] + 1}"
        elif a['type'] == 'number':
            if not near(x, a['value'], .005): note = f"mine {x:.5g} stored {a['value']:.5g} {a['unit']}"
        elif a['type'] == 'multi':
            st = [i['value'] for i in a['items']]
            if q == '2026-q1': x = [vs[i - 1] for i in (2, 3, 5, 7, 8, 9)]
            if len(st) != len(x) or not all(near(u, v, .005) for u, v in zip(x, st)): note = f"mine {[round(u, 4) if abs(u)<1e5 else u for u in x]} stored {[i['label'] + ' ' + str(i['value']) for i in a['items']]}"
        if note and (q, L) in SETTLED: note = ''; settled += 1
        if note: bad += 1; print(q, L, note)
print(f"{n} checked parts, {settled} settled differences, {bad} open differences, {opened} open parts (read by eye)")
sys.exit(bool(bad))
