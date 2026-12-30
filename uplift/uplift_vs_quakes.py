"""Test 1: does the speed of uplift at Pozzuoli harbour (GNSS station RITE) drive the quakes?
RITE daily vertical position 2000-2024 (Zenodo 17132077, via rite_uplift.parquet); quakes from the Osservatorio Vesuviano
catalogue (gossip_all.parquet, Md >= 0.5, complete for the whole period); LICO and FRUL (NGL, outside the main uplift) as a check
on seasonal signals common to the whole region."""
import sys, numpy as np, pandas as pd
# the pozzuoli-bradyseism data folder, beside this repository
P = str(__import__("pathlib").Path(__file__).resolve().parents[2] / "website/pozzuoli-bradyseism/data") + "/"
u = pd.read_parquet(P + "rite_uplift.parquet"); u["date"] = pd.to_datetime(u.date); u = u.set_index("date").uplift_mm
g = pd.read_parquet(P + "gossip_all.parquet"); g["t"] = pd.to_datetime(g.time).dt.tz_convert(None)
rng = np.random.default_rng(3)

def monthly_speed(s):
    """mm per month from a straight-line fit to the daily positions of each calendar month (at least 15 days)"""
    out = {}
    for m, x in s.groupby(s.index.to_period("M")):
        if x.notna().sum() < 15: continue
        d = (x.index - x.index[0]).days.values; out[m] = np.polyfit(d, x.values, 1)[0] * 30.44
    return pd.Series(out)

v = monthly_speed(u.loc["2005":"2024"])
q = g[(g.t >= "2005-01-01") & (g.t < "2025-01-01")]
n05 = q[q.md >= 0.5].groupby(q.t.dt.to_period("M")).size().reindex(v.index, fill_value=0)
n10 = q[q.md >= 1.0].groupby(q.t.dt.to_period("M")).size().reindex(v.index, fill_value=0)
M = pd.DataFrame({"v": v, "n05": n05, "n10": n10}); M["yr"] = [p.year for p in M.index]; M["mo"] = [p.month for p in M.index]

print("== 1. per year: uplift, quakes, quakes per cm of uplift (Md >= 0.5) ==")
Y = M.groupby("yr").agg(up=("v", "sum"), n=("n05", "sum"), n1=("n10", "sum"))
Y["per_cm"] = (Y.n / (Y.up / 10)).where(Y.up > 5)
print(Y.round(1).to_string())

print("\n== 2. month to month: within each year, are faster months busier? ==")
# anomalies within each year take out the long build-up that raises both together
A = M.copy(); A["va"] = A.v - A.groupby("yr").v.transform("mean"); A["la"] = np.log1p(A.n05) - A.groupby("yr").n05.transform(lambda s: np.log1p(s).mean())
A = A[A.yr >= 2012]  # before 2012 there are too few quakes per month for a rate
for lag in (-3, -2, -1, 0, 1, 2, 3):
    # lag > 0: speed leads the quakes by `lag` months
    r = A.va.shift(lag).corr(A.la); print(f"speed leads by {lag:+d} months: r = {r:+.2f}")
r0 = A.va.corr(A.la); null = []
for _ in range(5000):  # shuffle the months inside each year
    null.append(A.groupby("yr").va.transform(lambda s: s.sample(frac=1, random_state=rng.integers(1e9)).values).corr(A.la))
print(f"same month r = {r0:+.2f}, p (shuffled within years) = {np.mean(np.abs(null) >= abs(r0)):.3f}, n months {len(A)}")

print("\n== 3. seasons: average speed by calendar month, as a difference from that year's average (mm/month) ==")
sa = A.groupby("mo").va.agg(["mean", "sem"]).round(1); print(sa.T.to_string())
la = A.groupby("mo").la.mean().round(2); print("quake rate, log difference from the year's average:", la.to_dict())
def seasonal(path, name, start="2005", end="2024"):
    t = pd.read_csv(path, sep=r"\s+"); d = pd.to_datetime(t["YYMMMDD"], format="%y%b%d"); s = pd.Series((t["u0(m)"] + t["____up(m)"]).values * 1000, index=d).loc[start:end]
    vv = monthly_speed(s); a = pd.DataFrame({"v": vv, "yr": [p.year for p in vv.index], "mo": [p.month for p in vv.index]})
    a["va"] = a.v - a.groupby("yr").v.transform("mean"); a = a[a.yr >= 2012]
    print(f"{name}: speed by month", a.groupby("mo").va.mean().round(1).to_dict(), "| mean speed", round(vv.loc["2012":].mean(), 1), "mm/month")
seasonal("data/LICO.tenv3", "LICO (8.6 km)"); seasonal("data/FRUL.tenv3", "FRUL (10.8 km)")
print("RITE: mean speed", round(v.loc["2012":].mean(), 1), "mm/month")

print("\n== 4. strong quakes: speed in the month before, against all months of the same year ==")
for mmin, a0 in ((3.0, "2019"), (2.5, "2015")):
    s = q[(q.md >= mmin) & (q.t >= a0)].copy(); s["day"] = s.t.dt.normalize(); s = s.drop_duplicates("day")
    vd = (u.rolling(30).mean() - u.rolling(30).mean().shift(30)).loc[a0:"2024"]  # 30-day mean against the 30 days before it, mm/month
    vy = vd - vd.groupby(vd.index.year).transform("mean")
    obs = vy.reindex(s.day - pd.Timedelta(days=1)).mean(); per = vy.dropna(); idx = np.searchsorted(per.index.values, (s.day - pd.Timedelta(days=1)).values)
    idx = idx[idx < len(per)]; sims = np.array([per.values[(idx + k) % len(per)].mean() for k in rng.integers(30, len(per) - 30, 5000)])
    print(f"Md >= {mmin} since {a0}: {len(s)} days; speed in the 30 days before, vs that year's average: {obs:+.1f} mm/month; shifted dates 90% range {np.quantile(sims, .05):+.1f} to {np.quantile(sims, .95):+.1f}; p {np.mean(np.abs(sims) >= abs(obs)):.2f}")
