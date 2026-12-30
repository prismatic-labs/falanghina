"""Robustness of the 7-day rain hint before M>=4 quakes: other window lengths, and each quake's rain in the week before."""
import json, datetime as dt, sys
import numpy as np, pandas as pd
site, wpath = sys.argv[1], sys.argv[2]
d = json.load(open(f"{site}/data.json")); w = json.load(open(wpath))["daily"]
R = pd.Series(w["precipitation_sum"], index=pd.to_datetime(w["time"])); R = R[~((R.index.month == 2) & (R.index.day == 29))]
T0 = dt.datetime(2000, 1, 1); ing = d["catalogues"]["ingv"]
q = pd.DataFrame({"time": [T0 + dt.timedelta(minutes=t) for t in ing["t"]], "mag": np.array(ing["mag"]) / 100})
days = pd.DatetimeIndex(sorted(set(q[q.mag >= 4].time.dt.normalize()))); per = pd.date_range("2023-06-01", "2026-12-27")
rng = np.random.default_rng(2)
for n in (3, 5, 7, 10, 14, 21):
    r = R.rolling(n).sum().shift(1); df = pd.DataFrame({"v": r, "y": r.index.year, "md": r.index.strftime("%m-%d")})
    piv = df[(df.y >= 2000) & (df.y <= 2025)].pivot(index="md", columns="y", values="v")
    s = pd.Series({t: (lambda ref: (ref < v).mean() + 0.5 * (ref == v).mean())(piv.loc[md].drop(y, errors="ignore").values) for t, v, y, md in zip(df.index, df.v, df.y, df.md) if t >= per[0]})
    obs, base = s.reindex(days).mean(), s.reindex(per).mean(); span = len(per); idx = np.array([per.get_loc(x) for x in days])
    sims = np.array([s.reindex(per[(idx + k) % span]).mean() for k in rng.integers(30, span - 30, 5000)])
    p = (np.sum(np.abs(sims - base) >= abs(obs - base)) + 1) / 5001
    print(f"{n:2d} days: quake days pct {obs:.2f} vs all days {base:.2f}, p {p:.3f}" + ("   rain in the week before: " + ", ".join(f"{x:%d %b %y} {R[x - pd.Timedelta(days=7): x - pd.Timedelta(days=1)].sum():.0f} mm" for x in days) if n == 7 else ""))
