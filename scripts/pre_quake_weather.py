"""Was it unusually wet or warm before the strong quakes? For each quake, rain and mean temperature in the N days before it,
ranked against the same calendar window in every other year 2000-2025 (this removes the season and most of the warming trend)."""
import json, datetime as dt, sys
import numpy as np, pandas as pd
site, wpath = sys.argv[1], sys.argv[2]
d = json.load(open(f"{site}/data.json")); w = json.load(open(wpath))["daily"]
W = pd.DataFrame({"rain": w["precipitation_sum"], "temp": w["temperature_2m_mean"]}, index=pd.to_datetime(w["time"]))
T0 = dt.datetime(2000, 1, 1); ing = d["catalogues"]["ingv"]
q = pd.DataFrame({"time": [T0 + dt.timedelta(minutes=t) for t in ing["t"]], "mag": np.array(ing["mag"]) / 100})
def rank(day, n, col):
    agg = (lambda s: s.sum()) if col == "rain" else (lambda s: s.mean())
    own = agg(W[col][day - pd.Timedelta(days=n): day - pd.Timedelta(days=1)])
    ref = []
    for y in range(2000, 2026):
        if y == day.year: continue
        try: dy = day.replace(year=y)
        except ValueError: dy = day.replace(year=y, day=28)
        ref.append(agg(W[col][dy - pd.Timedelta(days=n): dy - pd.Timedelta(days=1)]))
    ref = np.array(ref); return own, (ref < own).mean()
for mmin in (4.0, 3.5, 3.0):
    s = q[(q.mag >= mmin) & (q.time >= "2019-01-01")].copy(); s["day"] = s.time.dt.normalize()
    s = s.sort_values("mag", ascending=False).drop_duplicates("day").sort_values("time")
    print(f"\n=== M>={mmin}: {len(s)} quake days ===")
    for n in (7, 30, 90):
        r = np.array([rank(x, n, "rain")[1] for x in s.day]); t = np.array([rank(x, n, "temp")[1] for x in s.day])
        print(f"{n:3d} days before: wetter than usual {np.sum(r > 0.5):3d}/{len(s)} (median pct {np.median(r):.2f}) | warmer than usual {np.sum(t > 0.5):3d}/{len(s)} (median pct {np.median(t):.2f})")
    if mmin == 4.0:
        for _, x in s.iterrows():
            rr, rp = rank(x.day, 30, "rain"); tt, tp = rank(x.day, 30, "temp")
            print(f"  {x.time:%Y-%m-%d} M{x.mag:.1f}: rain 30d {rr:6.1f} mm (wetter than {rp:.0%} of other years) | temp 30d {tt:5.1f} C (warmer than {tp:.0%})")
