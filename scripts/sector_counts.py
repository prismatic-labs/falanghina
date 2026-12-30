import json, math, sys
import numpy as np, pandas as pd
KX, KY, R0 = 84.2, 111.2, (40.8213, 14.1212)
def xy(lat, lon): return (np.asarray(lon) - R0[1]) * KX, (np.asarray(lat) - R0[0]) * KY
def table(x, y, dep, label, mask=None):
    r = np.hypot(x, y); az = (np.degrees(np.arctan2(x, y)) + 360) % 360
    m = (r >= 1.5) & (r < 3.6) & (dep < 3.8)
    if mask is not None: m &= mask
    b = np.minimum(11, (az[m] // 30).astype(int))
    c = np.bincount(b, minlength=12)
    print(f"{label:34s}", " ".join(f"{v:5d}" for v in c), "  total", m.sum())
d = json.load(open("site/data.json"))
print(" " * 34, " ".join(f"{a:>5d}" for a in range(0, 360, 30)), "  (sector start, degrees clockwise from north)")
t = d["catalogues"]["tan"]
x, y = xy(np.array(t["lat"]) / 1e4, np.array(t["lon"]) / 1e4); dep = np.array(t["dep"]) / (1000 if d.get("depUnit") == "m" else 100); mag = np.array(t["mag"]) / 100
table(x, y, dep, "detailed 2022-01..2025-03, M>=0", mag >= 0)
g = pd.read_parquet(sys.argv[1])
g["time"] = pd.to_datetime(g["time"], utc=True)
gx, gy = xy(g["lat"].values, g["lon"].values); gd = g["depth_km"].values; gm = g["md"].values; yr = g["time"].dt.year.values
for a, b in [(1983, 1985), (1985, 2005), (2005, 2018), (2018, 2022), (2022, 2025), (2025, 2027)]:
    table(gx, gy, gd, f"OV {a}-{b-1}, Md>=0.5", (yr >= a) & (yr < b) & (gm >= 0.5))
table(gx, gy, gd, "OV 1983-2026, Md>=2.5", gm >= 2.5)
for name, la, lo in [("Monte Nuovo", 40.836, 14.088), ("Arco Felice", 40.832, 14.105), ("Toiano", 40.845, 14.095), ("Lucrino", 40.828, 14.083), ("Solfatara", 40.827, 14.139)]:
    X, Y = xy(la, lo); print(name, "r %.1f km, az %.0f" % (math.hypot(X, Y), (math.degrees(math.atan2(X, Y)) + 360) % 360))
