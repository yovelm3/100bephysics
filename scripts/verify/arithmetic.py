"""Recomputes every numeric line of the written solutions: in 'a = b \\approx c' each side made of numbers only must be
equal to the next one, to the precision it is written in. Run: python3 scripts/verify/arithmetic.py [years regex]"""
import json, glob, re, sys, math
rx = sys.argv[1] if len(sys.argv) > 1 else r'20(1[6-9]|2\d)'

def group(s, i):
    d = 0
    for k in range(i, len(s)):
        if s[k] == '{': d += 1
        elif s[k] == '}':
            d -= 1
            if d == 0: return s[i + 1:k], k + 1
    raise ValueError

UNIT = r'\\(?:text|mathrm)\{[^{}]*\}'
def conv(s):
    s = re.sub(r'\\frac\{' + UNIT + r'(?:\^\{?-?\d+\}?)?\}\{' + UNIT + r'(?:\^\{?-?\d+\}?)?\}', '', s)
    s = re.sub(UNIT + r'(?:\^\{?-?\d\}?)?(?:/' + UNIT + r'(?:\^\{?-?\d\}?)?)?(?:\\cdot(?=\s*' + UNIT + '))?', '', s)
    s = s.replace('\\left', '').replace('\\right', '').replace('\\,', '').replace('\\;', '').replace('\\ ', '').replace('\\!', '').replace('\\quad', '').replace('\\dfrac', '\\frac').replace('\\tfrac', '\\frac')
    out, i = '', 0
    while i < len(s):
        if s.startswith('\\frac', i):
            a, i = group(s, i + 5); b, i = group(s, i); out += f'(({conv(a)})/({conv(b)}))'
        elif s.startswith('\\sqrt[3]', i):
            a, i = group(s, i + 8); out += f'(({conv(a)})**(1/3))'
        elif s.startswith('\\sqrt', i):
            a, i = group(s, i + 5); out += f'math.sqrt({conv(a)})'
        elif s.startswith('^\\circ', i): out += '*D'; i += 6
        elif s.startswith('^{\\circ}', i): out += '*D'; i += 8
        elif s[i] == '^':
            if s[i + 1] == '{': a, i = group(s, i + 1)
            else: a, i = s[i + 1], i + 2
            out += f'**({conv(a)})'
        else:
            for t, r in (('\\cdot', '*'), ('\\times', '*'), ('\\pi', 'P'), ('\\sin', 'F_sin'), ('\\cos', 'F_cos'), ('\\tan', 'F_tan'), ('{,}', '')):
                if s.startswith(t, i): out += r; i += len(t); break
            else:
                if s[i] in '0123456789.+-*/() ': out += s[i]; i += 1
                else: raise ValueError(s[i:i + 12])
    return out

def value(s):
    """(value, half a unit of the last written digit if it is a bare number) or None"""
    s = s.strip().rstrip('.,')
    try: e = conv(s)
    except (ValueError, IndexError): return None
    e = e.strip()
    if not re.search(r'\d', e): return None
    e = re.sub(r'F_(sin|cos|tan)\s*(\(?[\d.]+\)?\*D)', r'math.\1(\2)', e)
    e = re.sub(r'(\d|\)|P)\s*(?=math|P|\()', r'\1*', e); e = re.sub(r'math\.(sqrt|sin|cos|tan)\*\(', r'math.\1(', e); e = re.sub(r'(P|\)|D)\s*(?=[\d])', r'\1*', e)
    if 'F_' in e: return None
    try: v = eval(e, {'math': math, 'P': math.pi, 'D': math.pi / 180})
    except Exception: return None
    if isinstance(v, complex): return None
    m = re.fullmatch(r'(-?)\s*(\d+)(?:\.(\d+))?(\*10\*\*\((-?\d+)\))?', e.replace(' ', ''))
    ulp = 0.5 * 10 ** (-(len(m[3]) if m[3] else 0) + (int(m[5]) if m[5] else 0)) if m else 0
    return v, ulp, bool(m and (m[3] or m[4])), '*D' in e

n = bad = 0
for f in sorted(glob.glob('content/bagrut/*/*.json'), key=lambda f: f.split('/')[-1]):
    if not re.search(rx, f): continue
    j = json.load(open(f))
    for p in j['parts']:
        for st in p['solution']:
            for line in re.split(r'\\\\|\\Rightarrow|\\qquad', st.get('tex') or ''):
                sides = re.split(r'(=|\\approx)', line); vals = [value(x) for x in sides[::2]]
                for k in range(len(vals) - 1):
                    a, b = vals[k], vals[k + 1]
                    if not a or not b: continue
                    n += 1; approx = '\\approx' in sides[2 * k + 1]
                    tol = max(a[1] if approx or a[2] else 0, b[1] if approx or b[2] else 0) + 1e-9 * abs(a[0]) + (.0016 * abs(a[0]) if approx or a[2] or b[2] else 0)
                    if abs(a[0] - b[0]) > tol: bad += 1; print(j['id'][7:], p['label'], f'{a[0]:.6g} vs {b[0]:.6g} |', line.strip()[:170])
print(n, 'numeric equalities checked,', bad, 'to look at')
