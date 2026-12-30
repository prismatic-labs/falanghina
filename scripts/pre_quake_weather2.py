"""Same question with the right control: are the days before strong quakes wetter or warmer for their season than ordinary days
of the same years? Each day gets a percentile (its N-day rain or mean temperature against the same calendar window in 2000-2025,
other years); quake days are compared with all days of the quake period, and with the quake dates shifted in time (which keeps
their clustering), 5,000 times."""
import json, datetime as dt, sys
import numpy as np, pandas as pd
site, wpath = sys.argv[1], sys.argv[2]
d = json.load(open(f"{site}/data.json")); w = json.load(open(wpath))["daily"]
W = pd.DataFrame({"rain": w["precipitation_sum"], "temp": w["temperature_2m_mean"]}, index=pd.to_datetime(w["time"]))
W = W[~((W.index.month == 2) & (W.index.day == 29))]
pct = {}
for col in ("rain", "temp"):
    for n in (7, 30, 90):
        r = W[col].rolling(n).sum().shift(1) if col == "rain" else W[col].rolling(n).mean().shift(1)
        df = pd.DataFrame({"v": r, "y": r.index.year, "md": r.index.strftime("%m-%d")})
        piv = df[(df.y >= 2000) & (df.y <= 2025)].pivot(index="md", columns="y", values="v")
        out = pd.Series(np.nan, index=r.index)
        for t, v, y, md in zip(df.index, df.v, df.y, df.md):
            if t.year < 2019: continue
            ref = piv.loc[md].drop(y, errors="ignore").values
            out[t] = (ref < v).mean() + 0.5 * (ref == v).mean()   # ties count half, so dry spells are not called dry by default
        pct[(col, n)] = out
T0 = dt.datetime(2000, 1, 1); ing = d["catalogues"]["ingv"]
q = pd.DataFrame({"time": [T0 + dt.timedelta(minutes=t) for t in ing["t"]], "mag": np.array(ing["mag"]) / 100})
rng = np.random.default_rng(1)
for mmin, start in ((4.0, "2023-06-01"), (3.5, "2023-01-01"), (3.0, "2022-01-01")):
    days = pd.DatetimeIndex(sorted(set(q[(q.mag >= mmin) & (q.time >= "2019-01-01")].time.dt.normalize())))
    days = days[~((days.month == 2) & (days.day == 29))]
    per = pd.date_range(start, "2026-12-27")
    print(f"\n=== M>={mmin}: {len(days)} quake days, period {start} to 2026-12-27 ===")
    for col in ("rain", "temp"):
        for n in (7, 30, 90):
            s = pct[(col, n)]; obs = s.reindex(days).mean(); base = s.reindex(per).mean()
            # shift all quake days together by a random offset, wrapping inside the period
            span = len(per); idx = np.array([per.get_loc(x) for x in days if x in per])
            sims = np.array([s.reindex(per[(idx + k) % span]).mean() for k in rng.integers(30, span - 30, 5000)])
            p = (np.sum(np.abs(sims - base) >= abs(obs - base)) + 1) / (len(sims) + 1)
            print(f"{col:4s} {n:3d} d before: quake days pct {obs:.2f} | all days {base:.2f} | shifted dates 90% range {np.quantile(sims, .05):.2f} to {np.quantile(sims, .95):.2f} | p {p:.2f}")
