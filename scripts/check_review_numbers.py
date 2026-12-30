"""Recompute the numbers proposed in the copy review the way story.js computes them."""
import json, math, datetime as dt
import numpy as np
d = json.load(open("site/data.json"))
T0 = dt.datetime(2000, 1, 1)
KX, KY, R0 = 84.2, 111.2, (40.8213, 14.1212)
ZB = d["zones"]["bounds"]
def az(x, y): return (math.degrees(math.atan2(x, y)) + 360) % 360
def zone(x, y):
    a = az(x, y)
    for i in range(3):
        lo, hi = ZB[(i+2) % 3], ZB[i]
        if (a >= lo and a < hi) if lo < hi else (a >= lo or a < hi): return i
    return 0
def dec(c):
    t = np.array(c["t"]); lat = np.array(c["lat"])/1e4; lon = np.array(c["lon"])/1e4
    dep = np.array(c["dep"], dtype=np.float32)/np.float32(1000 if d.get("depUnit") == "m" else 100); mag = np.array(c["mag"], dtype=np.float32)/np.float32(100)
    x = (lon-R0[1])*KX; y = (lat-R0[0])*KY
    return dict(t=t, day=t//1440, x=x, y=y, dep=dep, mag=mag, z=np.array([zone(a, b) for a, b in zip(x, y)]),
                d0=(dt.datetime.fromisoformat(c["start"])-T0).days, d1=(dt.datetime.fromisoformat(c["end"])-T0).days)
TAN, ING, OV = dec(d["catalogues"]["tan"]), dec(d["catalogues"]["ingv"]), dec(d["ov"])
P = np.where(TAN["mag"] >= 0)[0]; print("N", len(P), "| Tan rows in site file", len(TAN["t"]))
z, dep, day = TAN["z"][P], TAN["dep"][P], TAN["day"][P]
print("zone counts", [int((z == i).sum()) for i in range(3)], "NE share", round((z == 0).mean()*100, 1), "%")
print("zone medians", [round(float(np.median(dep[z == i])), 2) for i in range(3)])
sh = dep < 1.5; print("shallow <1.5:", int(sh.sum()), "in NE:", round((z[sh] == 0).mean()*100, 1), "%")
yr = np.array([(T0+dt.timedelta(days=int(v))).year for v in day])
for i in range(3): print(" zone", i, "2022:", int(((z == i) & (yr == 2022)).sum()), "2024:", int(((z == i) & (yr == 2024)).sum()))
print("deep >3.7 (float32 vs double):", int((dep.astype(float) > 3.7).sum()), "| >=3.70 exact:", int((np.round(dep.astype(float), 2) >= 3.70).sum()), "| >3.70 exact:", int((np.round(dep.astype(float), 2) > 3.70).sum()))
r = np.hypot(TAN["x"][P], TAN["y"][P]); print("deeper than 2:", int((dep > 2).sum()), "of them within 1 km:", int(((dep > 2) & (r < 1)).sum()))
m = TAN["mag"][P]; print("shallow", int(sh.sum()), "M3+", int((sh & (m >= 3)).sum()), "| deeper", int((~sh).sum()), "M3+", int((~sh & (m >= 3)).sum()))
# diamonds
Y2024 = (dt.datetime(2024, 1, 1)-T0).total_seconds()/60
D = [("ov", j) for j in range(len(OV["t"])) if OV["mag"][j] >= 3 and OV["t"][j] < Y2024] + [("ing", j) for j in range(len(ING["t"])) if ING["mag"][j] >= 3 and ING["t"][j] >= Y2024]
cat = {"ov": OV, "ing": ING}
big = [(cat[c]["day"][j], float(cat[c]["mag"][j])) for c, j in D if cat[c]["mag"][j] >= 4]
months = [(T0+dt.timedelta(days=int(dd))).month for dd, _ in big]
print("M4+:", len(big), "May-Jul:", sum(5 <= mo <= 7 for mo in months), sorted((str((T0+dt.timedelta(days=int(dd))).date()), mg) for dd, mg in big))
rain = np.array(d["weather"]["rain"])/10; tan_ = np.array(d["weather"]["tanom"])/100; print("weather start", d["weather"]["start"])
pre = np.concatenate([[0], np.cumsum(rain)]); preT = np.concatenate([[0], np.cumsum(tan_)])
w = lambda p, dd: p[dd] - p[dd-30]   # days dd-30 .. dd-1
for s in ["2025-03-13", "2025-06-30"]:
    dd = (dt.datetime.fromisoformat(s)-T0).days; print(s, "rain 30 d before:", round(w(pre, dd), 1), "mm")
lo, hi = TAN["d0"], min(ING["d1"], len(rain)-1)
best = {}
for c, j in D:
    dd = int(cat[c]["day"][j]); mg = float(cat[c]["mag"][j])
    if lo <= dd <= hi and (dd not in best or mg > best[dd]): best[dd] = mg
cnt = {"ww": 0, "wc": 0, "dw": 0, "dc": 0}
for dd in best:
    r0, t0 = w(pre, dd), w(preT, dd)/30; n = rb = tb = 0
    for j in range(max(lo, dd-45), min(hi, dd+45)+1):
        if j in best: continue
        rj, tj = w(pre, j), w(preT, j)/30; n += 1
        rb += 1 if rj < r0 else 0.5 if rj == r0 else 0; tb += 1 if tj < t0 else 0.5 if tj == t0 else 0
    cnt[("w" if rb/n > 0.5 else "d") + ("w" if tb/n > 0.5 else "c")] += 1
print("square days", len(best), cnt, "right", cnt["ww"]+cnt["wc"], "left", cnt["dw"]+cnt["dc"])
