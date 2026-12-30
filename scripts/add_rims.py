"""Add the caldera rims to site/data.json as DATA.rims.
Source points: traced by trace_rims.py from Fig. 1a of Sparice et al. (2024), J. Volcanol. Geotherm. Res. 455,
doi:10.1016/j.jvolgeores.2024.108209 (CC BY 4.0), which draws the Vitale and Isaia (2014) boundaries.
young: Neapolitan Yellow Tuff caldera (15 ka). old: Campanian Ignimbrite caldera (40 ka). Both are drawn on land.
Format matches DATA.coast: flat [x, y, ...] in hundredths of a km east and north of RITE.

Usage: python -I add_rims.py <rims_raw.json> <site dir> [--dry]"""
import sys, json, math
raw, site = sys.argv[1], sys.argv[2]
dry = "--dry" in sys.argv
r = json.load(open(raw))
LAT0, LON0, KX, KY = 40.8213, 14.1212, 84.2, 111.2
km = lambda p: (round((p[1]-LON0)*KX, 3), round((p[0]-LAT0)*KY, 3))

def chain(pts, start, jump):
    """Order the points by walking to the nearest one; a step longer than jump km ends the line."""
    pts = [km(p) for p in pts]; out = [min(pts, key=lambda q: math.dist(q, start))]; pts.remove(out[0])
    while pts:
        n = min(pts, key=lambda q: math.dist(q, out[-1]))
        if math.dist(n, out[-1]) > jump: break
        out.append(n); pts.remove(n)
    return out, pts

def simplify(line, tol=0.04):
    if len(line) < 3: return line
    a, b = line[0], line[-1]; dmax, k = 0, 0
    for i in range(1, len(line)-1):
        p = line[i]; L = math.dist(a, b) or 1e-9
        d = abs((b[0]-a[0])*(a[1]-p[1]) - (a[0]-p[0])*(b[1]-a[1])) / L
        if d > dmax: dmax, k = d, i
    if dmax <= tol: return [a, b]
    return simplify(line[:k+1], tol)[:-1] + simplify(line[k:], tol)

nyt, rest = chain(r["nyt"], km((40.7783, 14.0898)), 2.5)    # from Capo Miseno
print("nyt points", len(nyt), "left over", len(rest))
ci, rest = chain(r["ci"], km((40.7890, 14.0653)), 2.0)      # from the coast at Monte di Procida
print("ci points", len(ci), "left over", len(rest))
flat = lambda L: [int(round(v*100)) for p in simplify(L) for v in p]
rims = {"young": flat(nyt), "old": flat(ci)}
print("young", len(rims["young"])//2, "old", len(rims["old"])//2)
span = lambda L: (round(max(p[0] for p in L)-min(p[0] for p in L), 1), round(max(p[1] for p in L)-min(p[1] for p in L), 1))
print("east-west, north-south span km: young", span(nyt), "old", span(ci))
print("ends young", nyt[0], nyt[-1], "old", ci[0], ci[-1])
if dry:
    json.dump(rims, open(f"{raw}.rims.json", "w"))
else:
    d = json.load(open(f"{site}/data.json"))
    d["rims"] = rims
    json.dump(d, open(f"{site}/data.json", "w"), separators=(",", ":"))
