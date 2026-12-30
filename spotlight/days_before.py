"""Spotlight: rain and temperature on each of the 14 days before the strongest quakes, day by day.
Quakes: OV catalogue (site data.json 'ov') for 2023, INGV event service with OV magnitudes from 2024; one entry per day (the largest).
Rain: daily ERA5 rain (data.json weather.rain, mm x10) as the difference from the mean of the same calendar day (+-7 days) in the other
years 2000-2025. Temperature: data.json weather.tanom, the difference from the 1991-2020 normal of each calendar day (C x100).
Comparison: the same numbers for all days of 2023-06 to 2026-12, and with all quake dates shifted together (5,000 times)."""
import json, datetime as dt, numpy as np
d = json.load(open("site/data.json")); D0 = dt.date(2000, 1, 1); T0 = dt.datetime(2000, 1, 1)
rain = np.array(d["weather"]["rain"]) / 10; tan = np.array(d["weather"]["tanom"]) / 100; N = len(rain)
days = np.array([D0 + dt.timedelta(days=i) for i in range(N)])
# rain normal for each day: mean over the other years of the same calendar day +-7 days
doy = np.array([x.timetuple().tm_yday for x in days]); yrs = np.array([x.year for x in days])
ranom = np.full(N, np.nan)
for i in range(N):
    if yrs[i] < 2022: continue
    m = (np.abs(((doy - doy[i] + 182) % 365) - 182) <= 7) & (yrs != yrs[i]) & (yrs <= 2025)
    ranom[i] = rain[i] - rain[m].mean()
q = {}
for src in (d["ov"], d["catalogues"]["ingv"]):
    for t, m in zip(src["t"], src["mag"]):
        day = (T0 + dt.timedelta(minutes=t)).date()
        if (src is d["ov"] and day.year == 2023) or (src is not d["ov"] and day.year >= 2024): q[day] = max(q.get(day, 0), m / 100)
rng = np.random.default_rng(8); K = 14
lo, hi = (dt.date(2023, 6, 1) - D0).days, N - 1
for thr in (4.0, 3.9, 3.8):
    qd = sorted(k for k, v in q.items() if v >= thr - 1e-9); idx = np.array([(k - D0).days for k in qd])
    def prof(ix):  # mean over quakes of each day before (1..K)
        R = np.array([ranom[ix - k] for k in range(1, K + 1)]); Tm = np.array([tan[ix - k] for k in range(1, K + 1)]); return np.nanmean(R, axis=1), np.nanmean(Tm, axis=1)
    r_obs, t_obs = prof(idx); span = hi - lo
    sims = [prof(lo + ((idx - lo + s) % span)) for s in rng.integers(30, span - 30, 5000)]
    rs = np.array([s[0] for s in sims]); ts = np.array([s[1] for s in sims])
    # one number per variable for the whole fortnight, so there is one test each: the mean over days 1 to 14
    for name, obs, sim in (("rain mm/day vs normal", r_obs, rs), ("temp C vs normal", t_obs, ts)):
        tot, simtot = obs.mean(), sim.mean(axis=1); p = np.mean(np.abs(simtot - simtot.mean()) >= abs(tot - simtot.mean()))
        print(f"Md >= {thr} ({len(idx)} days) {name}: days 1-14 mean {tot:+.2f} (shifted dates average {simtot.mean():+.2f}, 90% range {np.quantile(simtot, .05):+.2f} to {np.quantile(simtot, .95):+.2f}), p {p:.3f}")
        print("   by day before (1 = the day before):", " ".join(f"{v:+.1f}" for v in obs))
    print("   quake days:", ", ".join(f"{k:%d %b %y} {q[k]:.1f}" for k in qd))

print("\n== check of the bunching 2 to 4 days before (Md >= 4), noticed after looking ==")
qd = sorted(k for k, v in q.items() if v >= 4.0 - 1e-9); idx = np.array([(k - D0).days for k in qd]); span = hi - lo
wet = lambda ix: np.array([(rain[i - 4:i - 1] >= 1).any() for i in ix])     # rain of 1 mm or more on day 2, 3 or 4 before
obs = wet(idx).sum(); allp = wet(np.arange(lo, hi)).mean()
sims = np.array([wet(lo + ((idx - lo + s) % span)).sum() for s in rng.integers(30, span - 30, 5000)])
print(f"quakes with 1 mm or more on day 2, 3 or 4 before: {obs} of {len(idx)}; ordinary days {allp:.0%}; shifted dates 90% range {np.quantile(sims, .05):.0f} to {np.quantile(sims, .95):.0f}; p {np.mean(sims >= obs):.2f} (one-sided)")
for k in qd:
    i = (k - D0).days; print(f"  {k:%d %b %y} {q[k]:.1f}: rain days -14..-1 " + " ".join(f"{v:.0f}" for v in rain[i - 14:i]) + " | temp vs normal " + " ".join(f"{v:+.0f}" for v in tan[i - 14:i]))
