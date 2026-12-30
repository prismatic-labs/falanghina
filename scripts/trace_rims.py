"""Trace the caldera rims from Fig. 1a of Sparice et al. (2024), J. Volcanol. Geotherm. Res. 455,
doi:10.1016/j.jvolgeores.2024.108209, CC BY 4.0. The figure draws the Vitale and Isaia (2014) boundaries:
Campanian Ignimbrite (CI, 40 ka) as a black solid line, Neapolitan Yellow Tuff (NYT, 15 ka) as a yellow dashed line.

The map is georeferenced with its frame ticks (N40.86, N40.82, N40.78 on the left, E14.1 and E14.2 at the bottom);
the OpenStreetMap coastline drawn with the same numbers falls on the coast of the satellite image.
Lines are found by colour. A few short pieces of the black line are hidden under the red Orsi et al. (1996) line,
the green site markers or labels: their corners were read by eye from the figure and are listed in MANUAL.

Usage: python -I trace_rims.py <gr1_lrg.jpg> <out.json>"""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage

img, out = sys.argv[1], sys.argv[2]
X0, SX = 767.5, 8285.0      # E14.1 at x = 767.5 px, 0.1 degree = 828.5 px
Y0, SY = 996.0, 11337.5     # N40.82 at y = 996 px, 0.04 degree = 453.5 px
ll = lambda x, y: [round(40.82 - (y - Y0) / SY, 5), round(14.1 + (x - X0) / SX, 5)]

a = np.asarray(Image.open(img).convert("RGB")).astype(int)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
keep = np.zeros(R.shape, bool); keep[14:1630, 14:1900] = True   # panel a, west of the port of Naples
keep[1000:1640, 1700:2760] = False      # legend
keep[0:130, 0:130] = False              # panel letter
keep[1380:1640, 940:1500] = False       # scale bar
keep[1250:1440, 1040:1140] = False      # north arrow

# black line pieces whose corners are read by eye (pixels of the 2762 x 2856 figure)
MANUAL = {
    "ci": [
        [(290, 1112), (362, 1216), (395, 1216), (480, 1347)],                        # Torregaveta to the coast at Monte di Procida
        [(1027, 96), (1052, 140), (1122, 130), (1150, 194), (1222, 152), (1260, 165), (1272, 192)],   # Punta Marmolite to Trefola
        [(1530, 627), (1550, 615), (1622, 587), (1645, 625), (1702, 607)],          # Torre di Franco to Camaldoli
    ],
    # the yellow line is hidden for about 2.7 km under the Torre di Franco and Soccavo labels: joined straight
    "nyt": [[(1490, 647), (1732, 757)]],
}
SKIP = {"ci": [(260, 1080, 500, 1360), (1000, 60, 1300, 215), (1500, 560, 1705, 660)]}

lime = (G > 200) & (R > 150) & (B < 120) & (G > R + 15)          # the green site markers and their labels
lime = ndimage.binary_dilation(lime, iterations=10)
black = (a.max(axis=2) < 40) & keep & ~lime
yellow = (R > 215) & (G > 195) & (B < 110) & (R > G - 15) & keep

def dense(line, step=6):
    pts = []
    for (x1, y1), (x2, y2) in zip(line, line[1:]):
        n = max(1, int(np.hypot(x2 - x1, y2 - y1) // step))
        pts += [(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n) for k in range(n)]
    return pts + [line[-1]]

res = {}
for name, m in (("ci", black), ("nyt", yellow)):
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    pts = []
    for i, s in enumerate(ndimage.find_objects(lab), 1):
        part = lab[s] == i
        cnt, h, w = int(part.sum()), s[0].stop - s[0].start, s[1].stop - s[1].start
        # black: long and thin (a line about 8 px wide); yellow: any dash
        if name == "ci" and not (max(h, w) > 120 and cnt / max(h, w) < 16): continue
        if name == "nyt" and cnt <= 60: continue
        ys, xs = np.nonzero(part); ys = ys + s[0].start; xs = xs + s[1].start
        cells = {}
        for x, y in zip(xs, ys):
            cells.setdefault((x // 8, y // 8), []).append((x, y))
        pts += [tuple(np.mean(v, 0)) for v in cells.values() if len(v) >= 6]
    pts = [p for p in pts if not any(x0 <= p[0] <= x1 and y0 <= p[1] <= y1 for x0, y0, x1, y1 in SKIP.get(name, []))]
    for line in MANUAL.get(name, []):
        pts += dense(line)
    res[name] = [ll(x, y) for x, y in pts]
    res[name + "_px"] = [[round(float(x), 1), round(float(y), 1)] for x, y in pts]
    print(name, "points", len(pts))
json.dump(res, open(out, "w"))
