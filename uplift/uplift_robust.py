"""Robustness of test 1: (a) speed before strong quakes against the local trend (the 90 days either side), not the year's average;
(b) the one-month lead of speed over the quake rate, with a null that keeps the lag; (c) the strong quakes of 2023-24 one by one."""
import numpy as np, pandas as pd
# the pozzuoli-bradyseism data folder, beside this repository
P = str(__import__("pathlib").Path(__file__).resolve().parents[2] / "website/pozzuoli-bradyseism/data") + "/"
u = pd.read_parquet(P + "rite_uplift.parquet"); u["date"] = pd.to_datetime(u.date); u = u.set_index("date").uplift_mm.asfreq("D").interpolate(limit=10)
g = pd.read_parquet(P + "gossip_all.parquet"); g["t"] = pd.to_datetime(g.time).dt.tz_convert(None)
rng = np.random.default_rng(4)
sm = u.rolling(30, min_periods=20).mean()
v30 = (sm - sm.shift(30))                                  # mm per month over the 30 days before each day (ends the day before, after the shift below)
loc = v30.rolling(181, center=True, min_periods=120).mean()  # the local trend: average speed over the 90 days either side
va = (v30 - loc).shift(1)                                  # speed before the day, minus the local trend
def test(days, per, label):
    s = va.loc[per[0]:per[1]].dropna(); idx = np.searchsorted(s.index.values, days.values); ok = (idx < len(s)) & (s.index.values[np.minimum(idx, len(s) - 1)] == days.values)
    obs = s.values[idx[ok]].mean(); sims = np.array([s.values[(idx[ok] + k) % len(s)].mean() for k in rng.integers(30, len(s) - 30, 5000)])
    print(f"{label}: {ok.sum()} days, speed before vs local trend {obs:+.1f} mm/month, shifted 90% range {np.quantile(sims, .05):+.1f} to {np.quantile(sims, .95):+.1f}, p {np.mean(np.abs(sims - sims.mean()) >= abs(obs - sims.mean())):.3f}")
for mmin, a0 in ((3.0, "2019-01-01"), (2.5, "2015-01-01"), (2.0, "2015-01-01")):
    s = g[(g.md >= mmin) & (g.t >= a0) & (g.t < "2024-10-01")]; days = pd.DatetimeIndex(sorted(set(s.t.dt.normalize())))
    test(days, (a0, "2024-10-01"), f"Md >= {mmin} from {a0[:4]}")
print("\nstrong quakes of 2023-24, speed over the 30 days before (mm/month) and the local trend:")
for t, m in g[(g.md >= 4.0) & (g.t >= "2023-01-01") & (g.t < "2025-01-01")][["t", "md"]].values:
    d = pd.Timestamp(t).normalize(); print(f"  {d:%Y-%m-%d} Md {m:.1f}: speed {v30.shift(1).get(d, np.nan):.1f}, local trend {loc.shift(1).get(d, np.nan):.1f}")
# (b) monthly lead
def monthly_speed(s):
    out = {}
    for m, x in s.groupby(s.index.to_period("M")):
        x = x.dropna()
        if len(x) < 15: continue
        out[m] = np.polyfit((x.index - x.index[0]).days.values, x.values, 1)[0] * 30.44
    return pd.Series(out)
v = monthly_speed(u.loc["2012":"2024"]); q = g[(g.t >= "2012-01-01") & (g.t < "2025-01-01")]
for thr, a0 in ((0.5, 2012), (1.0, 2012), (0.5, 2018)):
    n = q[q.md >= thr].groupby(q.t.dt.to_period("M")).size().reindex(v.index, fill_value=0)
    A = pd.DataFrame({"v": v, "n": n}); A["yr"] = [p.year for p in A.index]; A = A[A.yr >= a0]
    A["va"] = A.v - A.groupby("yr").v.transform("mean"); A["la"] = np.log1p(A.n) - A.groupby("yr").n.transform(lambda s: np.log1p(s).mean())
    res = []
    for lag in (0, 1):
        r = A.va.shift(lag).corr(A.la)
        # null: circularly shift the whole speed series by a random number of months (keeps its own persistence), recompute at the same lag
        null = [pd.Series(np.roll(A.va.values, k), index=A.index).shift(lag).corr(A.la) for k in rng.integers(6, len(A) - 6, 5000)]
        res.append(f"lag {lag}: r {r:+.2f} p {np.mean(np.abs(null) >= abs(r)):.3f}")
    print(f"Md >= {thr} from {a0}: " + " | ".join(res) + f" | n {len(A)}")
