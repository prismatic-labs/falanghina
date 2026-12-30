"""Does rain, temperature, or their combination change Campi Flegrei earthquake rates?

Model: daily counts ~ Negative Binomial GLM with
  baseline  = B-spline time trend (stands in for uplift) + annual harmonics
              + day of week + recent activity (swarm clustering)
  weather   = blocks added on top, tested one block at a time:
     R  rain in lag windows 0, 1-3, 4-10, 11-30, 31-90 days
     T  temperature anomaly (vs calendar-day climatology), past 7 and 30 days
     RT R and T plus rain x temperature-anomaly interactions
     Q  net recharge (bucket model: rain minus evapotranspiration, 100 mm soil store)
Null: each year's weather replaced by the same calendar days of a random donor year
(1950 onward, outside the analysis span), so seasonality is kept and only the
year-specific weather is broken. p = share of surrogates with a deviance gain at
least as large as the real one.
"""
import sys
import warnings
from pathlib import Path
import numpy as np
import pandas as pd
import statsmodels.api as sm
from sklearn.preprocessing import SplineTransformer

warnings.filterwarnings("ignore")
OUT = Path(sys.argv[1])
NPERM = int(sys.argv[2]) if len(sys.argv) > 2 else 200
rng = np.random.default_rng(7)

tab = pd.read_csv(OUT / "daily.csv", parse_dates=["date"]).set_index("date")
wx_all = pd.read_csv(OUT / "weather_full.csv", parse_dates=["date"]).set_index("date")


def recharge(rain, et0, cap=100.0):
    s, out = cap / 2, np.zeros(len(rain))
    for i, (p, e) in enumerate(zip(rain, et0)):
        s = max(s + p - e, 0.0)
        if s > cap:
            out[i], s = s - cap, cap
    return out


def wsum(s, a, b):
    return s.shift(a).rolling(b - a + 1).sum()


def weather_feats(w):
    """w: daily frame with rain, et0, tanom. Returns feature blocks."""
    r = w["rain"] / 10.0  # per 10 mm
    f = pd.DataFrame(index=w.index)
    f["r0"], f["r1_3"], f["r4_10"] = r, wsum(r, 1, 3), wsum(r, 4, 10)
    f["r11_30"], f["r31_90"] = wsum(r, 11, 30), wsum(r, 31, 90)
    f["ta7"], f["ta30"] = wsum(w["tanom"], 1, 7) / 7, wsum(w["tanom"], 1, 30) / 30
    f["r1_10_x_ta7"] = (f["r1_3"] + f["r4_10"]) * f["ta7"]
    f["r11_30_x_ta30"] = f["r11_30"] * f["ta30"]
    q = pd.Series(recharge(w["rain"].values, w["et0"].values), index=w.index) / 10.0
    f["q1_30"], f["q31_120"] = wsum(q, 1, 30), wsum(q, 31, 120)
    return f


BLOCKS = {
    "R": ["r0", "r1_3", "r4_10", "r11_30", "r31_90"],
    "T": ["ta7", "ta30"],
    "RT": ["r0", "r1_3", "r4_10", "r11_30", "r31_90", "ta7", "ta30", "r1_10_x_ta7", "r11_30_x_ta30"],
    "Q": ["q1_30", "q31_120"],
}


def baseline(y, knot_days=180, seasonal=True):
    idx = y.index
    t = ((idx - idx[0]).days.values).reshape(-1, 1).astype(float)
    nk = max(int(len(idx) / knot_days), 3)
    B = SplineTransformer(n_knots=nk, degree=3, include_bias=False).fit_transform(t)
    X = pd.DataFrame(B, index=idx, columns=[f"s{i}" for i in range(B.shape[1])])
    if seasonal:
        doy = 2 * np.pi * idx.day_of_year.values / 365.25
        for k in (1, 2):
            X[f"sin{k}"], X[f"cos{k}"] = np.sin(k * doy), np.cos(k * doy)
    for d in range(1, 7):
        X[f"dow{d}"] = (idx.dayofweek == d).astype(float)
    X["ar1"] = np.log1p(y.shift(1))
    X["ar7"] = np.log1p(wsum(y, 2, 7))
    return sm.add_constant(X)


_START = {}


def fit(y, X, alpha, base=None):
    fam = sm.families.Binomial() if alpha is None else sm.families.NegativeBinomial(alpha=alpha)
    sp = None
    if base is not None:
        sp = np.concatenate([base.params.values, np.zeros(X.shape[1] - len(base.params))])
    try:
        m = sm.GLM(y, X, family=fam).fit(maxiter=200, start_params=sp)
        if np.isfinite(m.deviance):
            return m
    except ValueError:
        pass
    return sm.GLM(y, X, family=fam).fit(method="lbfgs", maxiter=2000, start_params=sp)


def season_test(y, Xb, alpha, nperm):
    """Deviance gain from annual harmonics, against harmonics with a random phase in each year."""
    cols = ["sin1", "cos1", "sin2", "cos2"]
    X0 = Xb.drop(columns=cols)
    b0 = fit(y, X0, alpha)
    g = b0.deviance - fit(y, Xb, alpha, b0).deviance
    nl = []
    doy = 2 * np.pi * y.index.day_of_year.values / 365.25
    yrs = y.index.year.values
    for _ in range(nperm):
        ph = {yr: rng.uniform(0, 2 * np.pi) for yr in np.unique(yrs)}
        a = doy + np.array([ph[v] for v in yrs])
        Xs = X0.copy()
        for k in (1, 2):
            Xs[f"sin{k}"], Xs[f"cos{k}"] = np.sin(k * a), np.cos(k * a)
        nl.append(b0.deviance - fit(y, Xs, alpha, b0).deviance)
    nl = np.array(nl)
    p = (1 + (nl >= g).sum()) / (1 + len(nl))
    m = fit(y, Xb, alpha, b0)
    # peak month of the fitted seasonal cycle
    t = np.arange(365)
    a = 2 * np.pi * t / 365.25
    cyc = sum(m.params[f"sin{k}"] * np.sin(k * a) + m.params[f"cos{k}"] * np.cos(k * a) for k in (1, 2))
    peak = pd.Timestamp("2001-01-01") + pd.Timedelta(days=int(np.argmax(cyc)))
    low = pd.Timestamp("2001-01-01") + pd.Timedelta(days=int(np.argmin(cyc)))
    print(f"  seasonality: deviance gain {g:.1f}, null 95% {np.percentile(nl, 95):.1f}, p = {p:.3f}; "
          f"fitted peak {peak:%d %b}, trough {low:%d %b}, peak/trough rate ratio {np.exp(cyc.max() - cyc.min()):.2f}")


def surrogate(span_years, pool):
    """Weather series where each year is copied from a random donor year (calendar-aligned)."""
    days = pd.date_range(f"{span_years[0]}-01-01", f"{span_years[-1]}-12-31")
    donors = dict(zip(span_years, rng.choice(pool, size=len(span_years))))
    dy = np.array([donors[v] for v in days.year])
    dd = days.day.values.copy()
    leap = (dy % 4 == 0) & ((dy % 100 != 0) | (dy % 400 == 0))
    dd[(days.month == 2) & (days.day == 29) & ~leap] = 28
    src = pd.to_datetime(pd.DataFrame({"year": dy, "month": days.month.values, "day": dd}))
    blk = wx_all.loc[src.values, ["rain", "et0", "tanom"]].copy()
    blk.index = days
    return blk


def ml_alpha(y, X):
    best = None
    for a in np.exp(np.linspace(np.log(0.05), np.log(100), 30)):
        try:
            ll = sm.GLM(y, X, family=sm.families.NegativeBinomial(alpha=a)).fit(maxiter=200).llf
        except ValueError:
            continue
        if best is None or ll > best[1]:
            best = (a, ll)
    return best[0]


def run(name, y, start, end, pool, knot_days=180, seasonal=True, binary=False):
    y = y.loc[start:end]
    if binary:
        y = (y > 0).astype(float)
    years = list(range(pd.Timestamp(start).year - 1, pd.Timestamp(end).year + 1))
    real = weather_feats(wx_all.loc[f"{years[0]}-01-01":f"{years[-1]}-12-31"]).loc[y.index]
    Xb = baseline(y, knot_days, seasonal)
    ok = Xb.notna().all(axis=1) & real.notna().all(axis=1)
    y, Xb, real = y[ok], Xb[ok], real[ok]
    alpha = None if binary else ml_alpha(y, Xb)
    base = fit(y, Xb, alpha)
    res = {}
    for b, cols in BLOCKS.items():
        m = fit(y, pd.concat([Xb, real[cols]], axis=1), alpha, base)
        res[b] = {"gain": base.deviance - m.deviance, "model": m}
    null = {b: [] for b in BLOCKS}
    for _ in range(NPERM):
        sw = weather_feats(surrogate(years, pool)).loc[y.index]
        for b, cols in BLOCKS.items():
            m = fit(y, pd.concat([Xb, sw[cols].fillna(0)], axis=1), alpha, base)
            null[b].append(base.deviance - m.deviance)
    print(f"\n=== {name}: {start} to {end}, {len(y)} days, {int(y.sum())} events, "
          f"{'binary active-day model' if binary else f'NB alpha {alpha:.2f}'}, knots every {knot_days} d, seasonal terms {seasonal}, active days {int((y > 0).sum())} ===")
    if seasonal:
        season_test(y, Xb, alpha, NPERM)
    for b in BLOCKS:
        g, nl = res[b]["gain"], np.array(null[b])
        p = (1 + (nl >= g).sum()) / (1 + len(nl))
        print(f"  block {b:2s}: deviance gain {g:7.1f}  null median {np.median(nl):6.1f}  "
              f"null 95% {np.percentile(nl, 95):6.1f}  permutation p = {p:.3f}")
    m = res["RT"]["model"]
    ci = m.conf_int()
    print(f"  {'odds' if binary else 'rate'} ratios from block RT (per 10 mm rain, per 1 C anomaly, per unit of the product):")
    for c in BLOCKS["RT"]:
        print(f"    {c:15s} {np.exp(m.params[c]):.3f}  [{np.exp(ci.loc[c, 0]):.3f}, {np.exp(ci.loc[c, 1]):.3f}]")
    mq, ciq = res["Q"]["model"], res["Q"]["model"].conf_int()
    for c in BLOCKS["Q"]:
        print(f"    {c:15s} {np.exp(mq.params[c]):.3f}  [{np.exp(ciq.loc[c, 0]):.3f}, {np.exp(ciq.loc[c, 1]):.3f}]  (recharge, per 10 mm)")
    return res


if __name__ == "__main__":
    which = sys.argv[3] if len(sys.argv) > 3 else "all"
    vesu = pd.read_csv(OUT / "vesuvius_daily.csv", parse_dates=["date"]).set_index("date")["n"]
    sth_all = pd.read_csv(OUT / "sth_daily_all.csv", parse_dates=["date"]).set_index("date")["n"]
    pool_early = list(range(1950, 2004))
    pool_late = list(range(1950, 2019))
    if which == "tan":
        tan = pd.read_csv(OUT / "tan_daily.csv", parse_dates=["date"]).set_index("date")
        a, b = "2022-01-21", "2025-03-20"
        run("CF machine-learning catalogue (Tan et al. 2025), ML>=0 counts", tan["m0.0"], a, b, pool_late)
        run("CF ML catalogue, ML>=1.0 counts", tan["m1.0"], a, b, pool_late)
        run("CF ML catalogue, shallow < 1.5 km, ML>=0", tan["shallow_m0"], a, b, pool_late)
        run("CF ML catalogue, middle 1.5-2.5 km, ML>=0", tan["mid_m0"], a, b, pool_late)
        run("CF ML catalogue, deep >= 2.5 km, ML>=0", tan["deep_m0"], a, b, pool_late)
        run("CF ML catalogue, any ML>=2.5 event", tan["m2.5"], a, b, pool_late, binary=True)
    if which in ("all", "cf"):
        run("Campi Flegrei, STH catalogue, any event", sth_all, "2005-01-01", "2021-12-31", pool_early, binary=True)
        run("Campi Flegrei, INGV catalogue, Md>=1.0 counts", tab["ingv_m1.0"], "2020-01-01", "2026-12-25", pool_late)
        run("Campi Flegrei, INGV catalogue, Md>=1.0 any event", tab["ingv_m1.0"], "2020-01-01", "2026-12-25", pool_late, binary=True)
    if which in ("all", "ctrl"):
        run("Vesuvius control, OVO catalogue, any event", vesu, "2005-01-01", "2021-12-31", pool_early, binary=True)
    if which in ("all", "sens"):
        run("CF INGV Md>=1.0 counts, knots every 90 d", tab["ingv_m1.0"], "2020-01-01", "2026-12-25", pool_late, knot_days=90)
        run("CF INGV Md>=1.0 counts, knots every 365 d", tab["ingv_m1.0"], "2020-01-01", "2026-12-25", pool_late, knot_days=365)
        run("CF INGV Md>=1.5 counts", tab["ingv_m1.5"], "2020-01-01", "2026-12-25", pool_late)
        run("CF INGV Md>=2.5 any event", tab["ingv_m2.5"], "2020-01-01", "2026-12-25", pool_late, binary=True)
        run("CF STH any event, no seasonal terms", sth_all, "2005-01-01", "2021-12-31", pool_early, seasonal=False, binary=True)
