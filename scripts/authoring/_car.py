"""A plain car on a level road, for questions the exam printed without a drawing (every question has one)."""
from mk import *


def _car(g, x, y, faint=False):
    kw = {"dash": "5 4", "fill": "none"} if faint else {"fill": "var(--d-fill)"}
    g.poly([(x - 48, y - 12), (x - 48, y - 28), (x - 28, y - 32), (x - 14, y - 50), (x + 16, y - 50), (x + 32, y - 32), (x + 48, y - 27), (x + 48, y - 12)], **kw)
    for dx in (-27, 27):
        g.circle(x + dx, y - 11, 11, fill="var(--d-paper)", stroke="var(--d-line)", **({"dash": "5 4"} if faint else {}))


def car_fig(alt, v, stop=None):
    g = Fig(460, 170 if stop else 150, alt)
    y = 110
    g.line(20, y, 440, y, width=2)
    _car(g, 90, y)
    g.arrow(144, y - 24, 200, y - 24, v, lx=172, ly=y - 36)
    if stop:
        _car(g, 370, y, faint=True)
        g.dim(90, y + 26, 370, y + 26, stop, ext=False)
    return g
