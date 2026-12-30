"""Strong quakes, geometry and a forecast test for Campi Flegrei (INGV catalogue, 2020-2026)."""
import sys
import warnings
from pathlib import Path
import numpy as np
import pandas as pd
import statsmodels.api as sm
from sklearn.metrics import roc_auc_score
from sklearn.preprocessing import SplineTransformer

warnings.filterwarnings("ignore")
OUT = Path(sys.argv[1])
rng = np.random.default_rng(11)

tab = pd.read_csv(OUT / "daily.csv", parse_dates=["date"]).set_index("date")
wx = pd.read_csv(OUT / "weather_full.csv", parse_dates=["date"]).set_index("date")
q = pd.read_csv(OUT / "ingv.csv", parse_dates=["time"])
q = q[(q.time >= "2020-01-01") & (q.md >= 1.0)].reset_index(drop=True)
q["date"] = q.time.dt.floor("D")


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
W["rain_1_10"] = wsum(wx.rain, 1, 10)
W["rain_11_30"] = wsum(wx.rain, 11, 30)
W["rain_31_90"] = wsum(wx.rain, 31, 90)
W["tanom_7"] = wsum(wx.tanom, 1, 7) / 7
W["tanom_30"] = wsum(wx.tanom, 1, 30) / 30
W["recharge_1_30"] = wsum(pd.Series(recharge(wx.rain.values, wx.et0.values), index=wx.index), 1, 30)

P = {"RITE (Pozzuoli harbour)": (40.8213, 14.1212), "Solfatara-Pisciarelli": (40.8290, 14.1450)}


def km(lat, lon, ref):
    return np.hypot((lat - ref[0]) * 111.2, (lon - ref[1]) * 111.2 * np.cos(np.radians(ref[0])))


print("=== Largest events, INGV catalogue 2020-2026 (Md >= 3.5) ===")
big = q[q.md >= 3.5].sort_values("time")
for _, r in big.iterrows():
    print(f"  {r.time:%Y-%m-%d %H:%M}  Md {r.md:.1f}  depth {r.depth:.1f} km  "
          f"{km(r.lat, r.lon, P['RITE (Pozzuoli harbour)']):.1f} km from RITE, "
          f"{km(r.lat, r.lon, P['Solfatara-Pisciarelli']):.1f} km from Solfatara")

# --- 1. weather before M>=3 days vs matched days -----------------------------
print("\n=== Weather before Md>=3 days vs matched days within +-45 days ===")
days = tab.loc["2020-01-01":"2026-12-25"]
ev_days = sorted(set(q[q.md >= 3.0].date))
active = set(q.date)
vars_ = list(W.columns)
diffs_all, diffs_act = {v: [] for v in vars_}, {v: [] for v in vars_}
pools_all, pools_act = [], []
for d in ev_days:
    win = days.loc[d - pd.Timedelta(days=45): d + pd.Timedelta(days=45)].index
    win_all = [x for x in win if x not in ev_days]
    win_act = [x for x in win_all if x in active]
    pools_all.append(win_all)
    pools_act.append(win_act)
print(f"  {len(ev_days)} days with an Md>=3 event; matched pools: all days (median {int(np.median([len(p) for p in pools_all]))}), "
      f"active days without Md>=3 (median {int(np.median([len(p) for p in pools_act]))})")


def epoch_test(pools, label):
    print(f"  -- against {label}")
    for v in vars_:
        ev = W.loc[ev_days, v].values
        ctrl_mean = np.array([W.loc[p, v].mean() for p in pools])
        obs = np.mean(ev - ctrl_mean)
        # null: replace each event day by a random day from its own pool
        nulls = []
        for _ in range(5000):
            pick = np.array([W.loc[p[rng.integers(len(p))], v] for p in pools]) if len(pools) else np.array([])
            nulls.append(np.mean(pick - ctrl_mean))
        nulls = np.array(nulls)
        p2 = (1 + (np.abs(nulls) >= abs(obs)).sum()) / (1 + len(nulls))
        unit = "C" if "tanom" in v else "mm"
        print(f"    {v:14s} event days {ev.mean():7.1f} {unit}   matched {ctrl_mean.mean():7.1f} {unit}   "
              f"difference {obs:+6.1f}   two-sided p = {p2:.3f}")


epoch_test(pools_all, "all nearby days (does weather precede M3 days?)")
epoch_test([p for p in pools_act], "nearby active days without an M3 (does weather make quakes bigger?)")

# --- 2. magnitude fraction: P(Md >= 2.5 | event) ------------------------------
print("\n=== Share of events reaching Md>=2.5, logistic on time spline + weather ===")
e = q.join(W, on="date").dropna(subset=vars_)
t = ((e.time - e.time.min()).dt.days.values).reshape(-1, 1).astype(float)
B = SplineTransformer(n_knots=14, degree=3, include_bias=False).fit_transform(t)
X0 = sm.add_constant(pd.DataFrame(B, index=e.index))
yb = (e.md >= 2.5).astype(float)
m0 = sm.GLM(yb, X0, family=sm.families.Binomial()).fit()
cols = ["rain_1_10", "rain_11_30", "rain_31_90", "tanom_30"]
Xw = pd.concat([X0, e[cols] / np.array([10, 10, 10, 1]), (e.rain_11_30 / 10 * e.tanom_30).rename("rain11_30_x_tanom30")], axis=1)
m1 = sm.GLM(yb, Xw, family=sm.families.Binomial()).fit()
lr = 2 * (m1.llf - m0.llf)
from scipy.stats import chi2
print(f"  {len(e)} events, {int(yb.sum())} at Md>=2.5; LR {lr:.1f} on 5 df, p = {chi2.sf(lr, 5):.3f}")
ci = m1.conf_int()
for c in cols + ["rain11_30_x_tanom30"]:
    print(f"    {c:22s} odds ratio {np.exp(m1.params[c]):.3f} [{np.exp(ci.loc[c, 0]):.3f}, {np.exp(ci.loc[c, 1]):.3f}]"
          f" per {'1 C' if c == 'tanom_30' else '10 mm' if 'x' not in c else 'unit'}")

# --- 3. rain x temperature grid: observed vs expected M>=2.5 days -------------
print("\n=== Rain (past 30 days) x temperature anomaly (past 30 days): Md>=2.5 days, observed / expected ===")
d = days.copy()
d["y"] = (d["ingv_m2.5"] > 0).astype(float)
d["act"] = np.log1p(wsum(d["ingv_m1.0"], 1, 30))
d = d.join(W).dropna(subset=["rain_1_10", "rain_11_30", "tanom_30", "act"])
# expected probability of an Md>=2.5 day = share of such days within +-45 days (excluding the day itself)
roll = d.y.rolling(91, center=True, min_periods=60)
d["exp"] = (roll.sum() - d.y) / (roll.count() - 1)
d = d.dropna(subset=["exp"])
r30 = d.rain_1_10 + d.rain_11_30
d["rbin"] = pd.qcut(r30, 3, labels=["dry", "middle", "wet"])
d["tbin"] = pd.qcut(d.tanom_30, 3, labels=["cool", "normal", "warm"])
g = d.groupby(["rbin", "tbin"], observed=True).agg(obs=("y", "sum"), exp=("exp", "sum"), n=("y", "size"))
g["ratio"] = g.obs / g.exp
print(g.round(2).to_string())
print(f"  rain terciles (mm in past 30 days): {np.round(r30.quantile([1/3, 2/3]).values, 0)}; "
      f"temperature anomaly terciles (C): {np.round(d.tanom_30.quantile([1/3, 2/3]).values, 2)}")
g.to_csv(OUT / "grid_rain_temp.csv")

# --- 4. geometry ----------------------------------------------------------------
print("\n=== Geometry ===")
q["dist_rite"] = km(q.lat, q.lon, P["RITE (Pozzuoli harbour)"])
q["dist_solf"] = km(q.lat, q.lon, P["Solfatara-Pisciarelli"])
q["yr"] = q.time.dt.year
print("  depth by year (km): median, 10th and 90th percentile, and share deeper than 3 km")
for yr, s in q.groupby("yr"):
    print(f"    {yr}: n {len(s):4d}  median {s.depth.median():.2f}  p10 {s.depth.quantile(.1):.2f}  p90 {s.depth.quantile(.9):.2f}"
          f"  >3 km {100 * (s.depth > 3).mean():4.1f}%   max Md {s.md.max():.1f}")
for lab, s in [("Md 1.0-2.4", q[q.md < 2.5]), ("Md 2.5-2.9", q[(q.md >= 2.5) & (q.md < 3)]), ("Md >= 3.0", q[q.md >= 3])]:
    print(f"  {lab:10s}: n {len(s):4d}  median depth {s.depth.median():.2f} km  median distance to Solfatara {s.dist_solf.median():.2f} km"
          f"  to RITE {s.dist_rite.median():.2f} km  offshore (south of 40.815) {100 * (s.lat < 40.815).mean():.0f}%")


def bval(m, mc, dm=0.1):
    m = m[m >= mc - 1e-9]
    return np.log10(np.e) / (m.mean() - (mc - dm / 2)), len(m)


# completeness: max curvature per year
print("  b-value (Aki maximum likelihood), Mc = 1.3:")
for yr, s in q.groupby("yr"):
    h = s.md.round(1).value_counts().sort_index()
    b, n = bval(s.md.round(1), 1.3)
    print(f"    {yr}: modal Md {h.idxmax():.1f}  b = {b:.2f} (n {n}, +- {b / np.sqrt(n):.2f})")
for lab, s in [("depth < 1.5 km", q[q.depth < 1.5]), ("1.5-2.5 km", q[(q.depth >= 1.5) & (q.depth < 2.5)]), ("depth >= 2.5 km", q[q.depth >= 2.5])]:
    b, n = bval(s.md.round(1), 1.3)
    print(f"    {lab:16s}: b = {b:.2f} (n {n}, +- {b / np.sqrt(n):.2f})")

# rolling b-value as a precursor: b over previous 150 events vs share of Md>=3 among next 150
qs = q.sort_values("time").reset_index(drop=True)
mags = qs.md.round(1).values
rows = []
for i in range(150, len(qs) - 150, 25):
    b, _ = bval(mags[i - 150:i], 1.3)
    nxt = mags[i:i + 150]
    rows.append((b, (nxt >= 3).mean()))
rb = pd.DataFrame(rows, columns=["b_prev", "share_m3_next"])
from scipy.stats import spearmanr
rho, pv = spearmanr(rb.b_prev, rb.share_m3_next)
nov = []
for i in range(150, len(qs) - 150, 150):
    nov.append((bval(mags[i - 150:i], 1.3)[0], (mags[i:i + 150] >= 3).mean(), qs.time.iloc[i]))
nov = pd.DataFrame(nov, columns=["b", "m3", "t"])
r2, p2 = spearmanr(nov.b, nov.m3)
nov["yr"] = nov.t.dt.year
within = nov.groupby("yr").filter(lambda g: len(g) >= 3)
wr = within.groupby("yr")[["b", "m3"]].transform(lambda x: x.rank())
r3, p3 = spearmanr(wr.b, wr.m3)
print(f"  non-overlapping windows: rho {r2:.2f} (p {p2:.3f}, n {len(nov)}); ranks within the same year: rho {r3:.2f} (p {p3:.3f}, n {len(within)})")
print(f"  rolling b over previous 150 events vs share of Md>=3 in next 150: Spearman rho {rho:.2f} "
      f"(p {pv:.3f}, overlapping windows so p is optimistic), {len(rb)} windows")

# --- 5. depth classes: does rain response differ with depth? ------------------
print("\n=== Rain response by depth class (NB GLM, rate ratio per 100 mm of rain in the window) ===")
for lab, lo, hi in [("shallow < 1.5 km", -9, 1.5), ("middle 1.5-2.5 km", 1.5, 2.5), ("deep >= 2.5 km", 2.5, 99)]:
    c = q[(q.depth >= lo) & (q.depth < hi)].groupby("date").size().reindex(days.index).fillna(0)
    dd = pd.DataFrame({"y": c}).join(W)
    dd["ar1"], dd["ar7"] = np.log1p(c.shift(1)), np.log1p(wsum(c, 2, 7))
    dd = dd.dropna()
    tt = ((dd.index - dd.index[0]).days.values).reshape(-1, 1).astype(float)
    Bs = SplineTransformer(n_knots=14, degree=3, include_bias=False).fit_transform(tt)
    doy = 2 * np.pi * dd.index.day_of_year.values / 365.25
    Xd = pd.DataFrame(Bs, index=dd.index)
    Xd["sin"], Xd["cos"], Xd["ar1"], Xd["ar7"] = np.sin(doy), np.cos(doy), dd.ar1, dd.ar7
    for v in ["rain_1_10", "rain_11_30", "rain_31_90"]:
        Xd[v] = dd[v] / 100
    Xd = sm.add_constant(Xd)
    md = sm.GLM(dd.y, Xd, family=sm.families.NegativeBinomial(alpha=1.0)).fit()
    ci = md.conf_int()
    s = "  ".join(f"{v} {np.exp(md.params[v]):.2f} [{np.exp(ci.loc[v, 0]):.2f}-{np.exp(ci.loc[v, 1]):.2f}]"
                  for v in ["rain_1_10", "rain_11_30", "rain_31_90"])
    print(f"  {lab:18s} n {int(c.sum()):4d}: {s}")

# --- 6. forecast test: train to mid-2024, test after -------------------------
print("\n=== Out-of-sample forecast: train 2020-01 to 2024-06, test 2024-07 to 2026-12 ===")
f = days[["ingv_m1.0", "ingv_m2.5", "ingv_m3.0"]].copy()
y1 = f["ingv_m1.0"]
F = pd.DataFrame(index=f.index)
F["a1"], F["a7"] = np.log1p(y1.shift(1)), np.log1p(wsum(y1, 2, 7))
F["a30"], F["a90"] = np.log1p(wsum(y1, 8, 30)), np.log1p(wsum(y1, 31, 90))
doy = 2 * np.pi * f.index.day_of_year.values / 365.25
F["sin"], F["cos"] = np.sin(doy), np.cos(doy)
F = F.join(W[["rain_1_10", "rain_11_30", "rain_31_90", "tanom_7", "tanom_30"]] / np.array([100, 100, 100, 1, 1]))
F["rxt"] = F.rain_11_30 * F.tanom_30
F = sm.add_constant(F.dropna())
base_cols = ["const", "a1", "a7", "a30", "a90", "sin", "cos"]
wcols = base_cols + ["rain_1_10", "rain_11_30", "rain_31_90", "tanom_7", "tanom_30", "rxt"]
# geometry features from the events before each day: rolling b-value, median depth, deep share
qs_t = qs.time.values.astype("datetime64[ns]")
bprev, dmed, dshare = [], [], []
for day in F.index:
    i = np.searchsorted(qs_t, np.datetime64(day, "ns"))
    m_ = mags[max(0, i - 150):i]
    dep = qs.depth.values[max(0, i - 50):i]
    bprev.append(bval(m_, 1.3)[0] if (m_ >= 1.3).sum() >= 30 else np.nan)
    dmed.append(np.median(dep) if len(dep) >= 20 else np.nan)
    dshare.append((qs.depth.values[max(0, i - 100):i] >= 2.5).mean() if i >= 40 else np.nan)
F["b150"], F["depth50"], F["deep100"] = bprev, dmed, dshare
F = F.dropna()
gcols = base_cols + ["b150", "depth50", "deep100"]
print(f"  rows with geometry features: {len(F)} days from {F.index[0]:%Y-%m-%d}")
tr, te = F.loc[:"2024-06-30"].index, F.loc["2024-07-01":].index
for target, fam in [("ingv_m1.0", "nb"), ("ingv_m2.5", "bin"), ("ingv_m3.0", "bin")]:
    yy = f[target].reindex(F.index)
    if fam == "bin":
        yy = (yy > 0).astype(float)
        family = sm.families.Binomial()
    else:
        family = sm.families.NegativeBinomial(alpha=1.5)
    out = []
    for cols_ in (base_cols, wcols, gcols):
        m = sm.GLM(yy[tr], F.loc[tr, cols_], family=family).fit()
        mu = m.predict(F.loc[te, cols_])
        if fam == "bin":
            ll = np.mean(yy[te] * np.log(mu) + (1 - yy[te]) * np.log(1 - mu))
            auc = roc_auc_score(yy[te], mu)
            out.append(f"log-lik/day {ll:.4f}, AUC {auc:.3f}")
        else:
            ll = family.loglike_obs(yy[te].values, mu.values).mean()
            out.append(f"log-lik/day {ll:.4f}")
    print(f"  {target}: test positives {int((f[target].reindex(te) > 0).sum())} days")
    print(f"    activity-only model:      {out[0]}")
    print(f"    activity + weather model: {out[1]}")
    print(f"    activity + geometry model (b-value, depths): {out[2]}")
    if fam == "bin":
        mg_ = sm.GLM(yy[tr], F.loc[tr, gcols], family=family).fit()
        ci_ = mg_.conf_int()
        print("      geometry coefficients (training fit): " + ", ".join(
            f"{c} OR {np.exp(mg_.params[c]):.2f} [{np.exp(ci_.loc[c, 0]):.2f}-{np.exp(ci_.loc[c, 1]):.2f}]" for c in ["b150", "depth50", "deep100"]))

# --- 7. long-term: rain before the uplift episodes ------------------------------
print("\n=== Rain before uplift onsets (ERA5 at the caldera; pre-1979 values less reliable) ===")
import json
w40 = pd.DataFrame(json.load(open(Path(sys.argv[2]) / "weather_1940.json"))["daily"])
w40 = pd.Series(w40.precipitation_sum.values, index=pd.to_datetime(w40.time))
ann = pd.concat([w40, wx.rain]).resample("YS").sum()
ann.index = ann.index.year
ann = ann.loc[1940:2025]
print("  mean annual rain 1940-2025:", round(ann.mean()), "mm; sd", round(ann.std()))
three = ann.rolling(3).sum()  # sum of years y-2..y
pcts = []
for onset in [1950, 1969, 1982, 2005, 2012]:
    if onset - 1 in three.index and not np.isnan(three.get(onset - 1, np.nan)):
        v = three.loc[onset - 1]
        pct = (three.dropna() < v).mean() * 100
        pcts.append(pct)
        print(f"  onset {onset}: rain in the 3 years before = {v:.0f} mm ({pct:.0f}th percentile of all 3-year windows)")
    else:
        print(f"  onset {onset}: annual rain that year {ann.loc[onset]:.0f} mm (no earlier data for a 3-year window)")
thr = three.dropna().values
sim = np.array([np.mean([(thr < v).mean() * 100 for v in rng.choice(thr, len(pcts))]) for _ in range(20000)])
print(f"  mean percentile over {len(pcts)} onsets: {np.mean(pcts):.0f}; chance of a mean this high from random years: {(sim >= np.mean(pcts)).mean():.2f}")
ann.to_csv(OUT / "annual_rain.csv")
