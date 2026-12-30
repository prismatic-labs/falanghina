"""Two refinements to site/data.json that need the source files at full precision. Run after prep_site.py and add_ov.py.

1. Depths in metres. prep_site.py and add_ov.py store depth in hundredths of a km; the counts in the story
   (shallower than 1.5 km, deeper than 2 km...) then depend on that rounding. Here every catalogue gets its depth in metres.
2. One match between the Observatory's strong quakes and the detailed catalogue, made once, here, for both pages.
   data.json keeps times to the minute, so matching in the browser picked neighbours in the same minute. Here a source
   quake (Osservatorio Vesuviano catalogue for 2022 and 2023, INGV event service from 2024, Md 2.5 or more, during the
   detailed catalogue) matches a detailed-catalogue quake when it is within WINDOW seconds and MAX_KM horizontally.
   With two or more candidates, the largest wins only if it is at least GAP units of ML above the next; otherwise the
   quake keeps the source's own location. A detailed-catalogue quake is matched at most once (the nearest in time keeps it).
   The result is DATA.match = {ov: [[ov index, tan index], ...], ingv: [[ingv index, tan index], ...]}.

Usage: python -I scripts/add_precision.py <out dir> <gossip_all.parquet> <site/data.json> [--write]
Without --write it only prints the report.
"""
import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd

OUT, GOSSIP, SITE_JSON = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
WRITE = "--write" in sys.argv
WINDOW, MAX_KM, GAP = 2.0, 2.5, 1.0
KX, KY = 84.2, 111.2
T0 = pd.Timestamp("2000-01-01")
d = json.load(open(SITE_JSON))
if d.get("depUnit") == "m":
    sys.exit("data.json already has depths in metres: run prep_site.py and add_ov.py first")


def frame(df, tcol, lat, lon, dep, mag):
    """The same filtering and order as cat() in prep_site.py, kept at full precision."""
    df = df.dropna(subset=[lat, lon, dep, mag]).sort_values(tcol).reset_index(drop=True)
    return pd.DataFrame({"time": df[tcol], "lat": df[lat], "lon": df[lon], "dep": df[dep], "mag": df[mag]})


def check(f, c, name):
    """Every row must be the one already in data.json before anything is changed."""
    assert len(f) == len(c["t"]), (name, len(f), len(c["t"]))
    assert ((f.time - T0).dt.total_seconds() // 60).astype(int).tolist() == c["t"], name + " t"
    assert (f.lat * 1e4).round().astype(int).tolist() == c["lat"], name + " lat"
    assert (f.lon * 1e4).round().astype(int).tolist() == c["lon"], name + " lon"
    assert np.floor(f.mag * 100 + 1e-6).astype(int).tolist() == c["mag"], name + " mag"
    assert (f.dep * 100).round().astype(int).tolist() == c["dep"], name + " dep"
    print(f"{name}: {len(f)} rows match data.json")


tan = pd.read_csv(OUT / "tan_events.csv", parse_dates=["time"])
tan = frame(tan[tan.ML > -9], "time", "LAT", "LON", "DEPTH", "ML")
ing = pd.read_csv(OUT / "ingv.csv", parse_dates=["time"])
ing = frame(ing[ing.time >= "2018-01-01"], "time", "lat", "lon", "depth", "md")
g = pd.read_parquet(GOSSIP, columns=["time", "md", "lat", "lon", "depth_km"])
g["time"] = g["time"].dt.tz_convert(None)
g = g[(g.time >= "2022-01-01") & (g.time < "2024-01-01") & (g.md >= 2.5)]
ov = frame(g, "time", "lat", "lon", "depth_km", "md")
check(tan, d["catalogues"]["tan"], "tan"); check(ing, d["catalogues"]["ingv"], "ingv"); check(ov, d["ov"], "ov")

# ---------- matching ----------
tt = tan.time.values.astype("datetime64[ns]").astype(np.int64) / 1e9
tx, ty = (tan.lon.values - 14.1212) * KX, (tan.lat.values - 40.8213) * KY
t_lo, t_hi = tt.min(), tt.max()
src = []  # (catalogue, index, time in s, x, y, mag, depth)
for name, f, keep in [("ov", ov, ov.mag >= 2.5), ("ingv", ing, (ing.mag >= 2.5) & (ing.time >= "2024-01-01"))]:
    s = f.time.values.astype("datetime64[ns]").astype(np.int64) / 1e9
    for j in np.flatnonzero(keep.values):
        if t_lo - WINDOW <= s[j] <= t_hi + WINDOW:
            src.append((name, int(j), s[j], (f.lon[j] - 14.1212) * KX, (f.lat[j] - 40.8213) * KY, f.mag[j], f.dep[j], f.time[j]))
claims, report = {}, []
for k, (name, j, s, x, y, mag, dep, when) in enumerate(src):
    lo, hi = np.searchsorted(tt, s - WINDOW), np.searchsorted(tt, s + WINDOW, side="right")
    cand = [i for i in range(lo, hi) if np.hypot(tx[i] - x, ty[i] - y) <= MAX_KM]
    status, pick = "none", None
    if len(cand) == 1:
        status, pick = "one", cand[0]
    elif len(cand) > 1:
        ml = sorted(cand, key=lambda i: -tan.mag[i])
        if tan.mag[ml[0]] - tan.mag[ml[1]] >= GAP:
            status, pick = "largest", ml[0]
        else:
            status = "ambiguous"
    report.append(dict(cat=name, j=j, time=when, md=mag, src_dep=dep, status=status, n=len(cand), tan=pick,
                       dt=None if pick is None else round(tt[pick] - s, 2), tan_ml=None if pick is None else round(tan.mag[pick], 2),
                       tan_dep=None if pick is None else tan.dep[pick],
                       cands="; ".join(f"{tt[i] - s:+.2f}s ML{tan.mag[i]:.2f} {tan.dep[i]:.3f}km" for i in cand)))
    if pick is not None:
        claims.setdefault(pick, []).append(k)
for i, ks in claims.items():  # a detailed-catalogue quake is matched at most once
    if len(ks) > 1:
        best = min(ks, key=lambda k: abs(report[k]["dt"]))
        for k in ks:
            if k != best:
                report[k].update(status="taken", tan=None)
r = pd.DataFrame(report)
print(f"\nsource quakes Md>=2.5 during the detailed catalogue: {len(r)}")
print(r.status.value_counts().to_string())
print("\nMd 3 or more:")
print(r[r.md >= 3][["cat", "time", "md", "src_dep", "status", "n", "dt", "tan_ml", "tan_dep", "cands"]].to_string())
print("\nnot matched one-to-one (Md 2.5 or more):")
print(r[r.status != "one"][["cat", "time", "md", "status", "cands"]].to_string())

if WRITE:
    for c, f in [(d["catalogues"]["tan"], tan), (d["catalogues"]["ingv"], ing), (d["ov"], ov)]:
        c["dep"] = (f.dep * 1000).round().astype(int).tolist()
    d["depUnit"] = "m"
    m = r[r.tan.notna()]
    d["match"] = {"note": f"source quake to detailed catalogue, within {WINDOW:g} s and {MAX_KM:g} km, made by scripts/add_precision.py",
                  "ov": [[int(a), int(b)] for a, b in zip(m[m.cat == "ov"].j, m[m.cat == "ov"].tan)],
                  "ingv": [[int(a), int(b)] for a, b in zip(m[m.cat == "ingv"].j, m[m.cat == "ingv"].tan)]}
    SITE_JSON.write_text(json.dumps(d, separators=(",", ":")))
    print(f"\nwrote {SITE_JSON}: depths in metres, {len(m)} matches")
