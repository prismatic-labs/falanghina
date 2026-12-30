"""Strong quakes vs weather on one magnitude scale: Tan et al. (2025) catalogue, Jan 2022 to Mar 2025."""
import sys
import warnings
from pathlib import Path
import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy.stats import chi2
from sklearn.preprocessing import SplineTransformer

warnings.filterwarnings("ignore")
OUT = Path(sys.argv[1])
rng = np.random.default_rng(5)
wx = pd.read_csv(OUT / "weather_full.csv", parse_dates=["date"]).set_index("date")
c = pd.read_csv(OUT / "tan_events.csv", parse_dates=["time"])
c = c[c.ML >= 0].copy()
c["date"] = c.time.dt.floor("D")
days = pd.date_range("2022-01-21", "2025-03-20")


def wsum(s, a, b):
    return s.shift(a).rolling(b - a + 1).sum()


def recharge(rain, et0, cap=100.0):
    s, out = cap / 2, np.zeros(len(rain))
    for i, (p, e) in enumerate(zip(rain, et0)):
        s = max(s + p - e, 0.0)
        if s > cap:
            out[i], s = s - cap, cap
    return out


W = pd.DataFrame(index=wx.index)
W["rain_1_10"], W["rain_11_30"], W["rain_31_90"] = wsum(wx.rain, 1, 10), wsum(wx.rain, 11, 30), wsum(wx.rain, 31, 90)
W["tanom_7"], W["tanom_30"] = wsum(wx.tanom, 1, 7) / 7, wsum(wx.tanom, 1, 30) / 30
W["recharge_1_30"] = wsum(pd.Series(recharge(wx.rain.values, wx.et0.values), index=wx.index), 1, 30)

for thr in (2.5, 3.0):
    ev_days = sorted(set(c[c.ML >= thr].date))
    active = set(c[c.ML >= 1.0].date)
    pools_all, pools_act = [], []
    for d in ev_days:
        win = [x for x in days[(days >= d - pd.Timedelta(days=45)) & (days <= d + pd.Timedelta(days=45))] if x not in ev_days]
        pools_all.append(win)
        pools_act.append([x for x in win if x in active] or win)
    print(f"\n=== ML>={thr}: {len(ev_days)} event days, weather before them vs matched days within +-45 days ===")
    for pools, label in [(pools_all, "all nearby days"), (pools_act, "nearby days with an ML>=1 event but no strong one")]:
        print(f"  -- against {label}")
        for v in W.columns:
            ev = W.loc[ev_days, v].values
            cm = np.array([W.loc[p, v].mean() for p in pools])
            obs = np.mean(ev - cm)
            vals = [W.loc[p, v].values for p in pools]
            nulls = np.array([np.mean([x[rng.integers(len(x))] for x in vals] - cm) for _ in range(5000)])
            p2 = (1 + (np.abs(nulls) >= abs(obs)).sum()) / (1 + len(nulls))
            u = "C" if "tanom" in v else "mm"
            print(f"    {v:14s} strong-quake days {ev.mean():7.1f} {u}   matched {cm.mean():7.1f} {u}   diff {obs:+6.1f}   p = {p2:.3f}")

# share of ML>=0 events that reach ML>=2.5, with weather
e = c.join(W, on="date").dropna(subset=list(W.columns))
t = ((e.time - e.time.min()).dt.days.values).reshape(-1, 1).astype(float)
B = SplineTransformer(n_knots=8, degree=3, include_bias=False).fit_transform(t)
X0 = sm.add_constant(pd.DataFrame(B, index=e.index))
for thr in (2.0, 2.5):
    yb = (e.ML >= thr).astype(float)
    m0 = sm.GLM(yb, X0, family=sm.families.Binomial()).fit()
    Xw = pd.concat([X0, e[["rain_1_10", "rain_11_30", "rain_31_90"]] / 10, e[["tanom_30"]],
                    (e.rain_11_30 / 10 * e.tanom_30).rename("rain11_30_x_tanom30")], axis=1)
    m1 = sm.GLM(yb, Xw, family=sm.families.Binomial()).fit()
    lr = 2 * (m1.llf - m0.llf)
    ci = m1.conf_int()
    print(f"\n=== Share of ML>=0 events reaching ML>={thr} ({int(yb.sum())} of {len(e)}): LR {lr:.1f} on 5 df, p = {chi2.sf(lr, 5):.3f} ===")
    for k in ["rain_1_10", "rain_11_30", "rain_31_90", "tanom_30", "rain11_30_x_tanom30"]:
        print(f"    {k:22s} odds ratio {np.exp(m1.params[k]):.3f} [{np.exp(ci.loc[k, 0]):.3f}, {np.exp(ci.loc[k, 1]):.3f}]")

# rain x temperature grid for ML>=2.5 days, expectation from +-45 day neighbours
d = pd.DataFrame(index=days)
d["y"] = d.index.isin(set(c[c.ML >= 2.5].date)).astype(float)
roll = d.y.rolling(91, center=True, min_periods=60)
d["exp"] = (roll.sum() - d.y) / (roll.count() - 1)
d = d.join(W).dropna()
r30 = d.rain_1_10 + d.rain_11_30
d["rain"] = pd.qcut(r30, 3, labels=["dry", "middle", "wet"])
d["temp"] = pd.qcut(d.tanom_30, 3, labels=["cool", "normal", "warm"])
g = d.groupby(["rain", "temp"], observed=True).agg(obs=("y", "sum"), exp=("exp", "sum"), days=("y", "size"))
g["obs/exp"] = g.obs / g.exp
print("\n=== ML>=2.5 days by past-30-day rain and temperature anomaly (expected from neighbouring days) ===")
print(g.round(2).to_string())
g.to_csv(OUT / "grid_rain_temp_tan.csv")

# geometry on relocated hypocentres
print("\n=== Geometry, relocated hypocentres (ML>=0) ===")
for lab, s in [("ML 0-1.9", c[c.ML < 2]), ("ML 2-2.9", c[(c.ML >= 2) & (c.ML < 3)]), ("ML >= 3", c[c.ML >= 3])]:
    print(f"  {lab:9s} n {len(s):5d}  median depth {s.DEPTH.median():.2f} km  (p10 {s.DEPTH.quantile(.1):.2f}, p90 {s.DEPTH.quantile(.9):.2f})")
for lab, lo, hi in [("< 1.5 km", -1, 1.5), ("1.5-2.5 km", 1.5, 2.5), (">= 2.5 km", 2.5, 99)]:
    s = c[(c.DEPTH >= lo) & (c.DEPTH < hi)]
    m = s.ML.round(1)
    m = m[m >= 0.5]
    b = np.log10(np.e) / (m.mean() - 0.45)
    print(f"  depth {lab:10s}: n {len(s):5d}, share reaching ML>=2.5 {100 * (s.ML >= 2.5).mean():.2f}%, b-value (Mc 0.5) {b:.2f} +- {b / np.sqrt(len(m)):.2f}")
for yr, s in c.groupby(c.time.dt.year):
    m = s.ML.round(1)
    m = m[m >= 0.5]
    b = np.log10(np.e) / (m.mean() - 0.45)
    print(f"  {yr}: b-value (Mc 0.5) {b:.2f} +- {b / np.sqrt(len(m)):.2f}, n {len(m)}, median depth {s.DEPTH.median():.2f} km")
