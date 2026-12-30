"""Test 3: is the rain hint before strong quakes really storms? For each day, rain, air pressure and waves over the 7 days before it,
ranked against the same calendar window in the other years 2000-2025 (waves: the same calendar month in the other years available),
ties half. Quake days against all days of the period, null from shifting all quake dates together (5,000), two-sided.
Matching: each quake day's rain percentile minus the average of all days in its third of pressure (and waves within thirds of rain)."""
import json, datetime as dt, sys, pathlib, numpy as np, pandas as pd
R = pathlib.Path(__file__).resolve().parents[1]  # the project folder
w = json.load(open(R / "data/weather.json"))["daily"]
rain = pd.Series(w["precipitation_sum"], index=pd.to_datetime(w["time"]))
ph = json.load(open(R / "data/downloads/storms/pressure.json"))["hourly"]
P = pd.Series(ph["pressure_msl"], index=pd.to_datetime(ph["time"]), dtype=float); G = pd.Series(ph["wind_gusts_10m"], index=P.index, dtype=float)
drop24 = (P.shift(24) - P)                                   # fall over the previous 24 hours, hPa
mj = json.load(open(R / "data/downloads/storms/marine.json"))["daily"]; wave = pd.Series(mj["wave_height_max"], index=pd.to_datetime(mj["time"]), dtype=float)
day = pd.DataFrame({"rain": rain, "pmean": P.resample("D").mean(), "pmin": P.resample("D").min(), "pdrop": drop24.resample("D").max(), "gust": G.resample("D").max(), "wave": wave}).loc["2000-01-01":"2026-12-27"]
day = day[~((day.index.month == 2) & (day.index.day == 29))]
win = pd.DataFrame({"rain": day.rain.rolling(7).sum(), "pmean": day.pmean.rolling(7).mean(), "pmin": day.pmin.rolling(7).min(),
                    "pdrop": day.pdrop.rolling(7).max(), "gust": day.gust.rolling(7).max(), "wave": day.wave.rolling(7, min_periods=6).max()}).shift(1)
print("wave days available", int(win.wave.notna().sum()), "from", win.wave.first_valid_index().date())
def pct_calendar(s):
    df = pd.DataFrame({"v": s, "y": s.index.year, "md": s.index.strftime("%m-%d")}); piv = df[(df.y >= 2000) & (df.y <= 2025)].pivot(index="md", columns="y", values="v")
    out = pd.Series(np.nan, index=s.index)
    for t, v, y, md in zip(df.index, df.v, df.y, df.md):
        if t.year < 2021 or np.isnan(v): continue
        ref = piv.loc[md].drop(y, errors="ignore").dropna().values; out[t] = (ref < v).mean() + 0.5 * (ref == v).mean()
    return out
def pct_month(s):
    out = pd.Series(np.nan, index=s.index); ok = s.dropna()
    for t, v in ok.items():
        ref = ok[(ok.index.month == t.month) & (ok.index.year != t.year)].values; out[t] = (ref < v).mean() + 0.5 * (ref == v).mean()
    return out
pct = pd.DataFrame({k: pct_calendar(win[k]) for k in ("rain", "pmean", "pmin", "pdrop", "gust")}); pct["wave"] = pct_month(win.wave)
# the strong quakes as the site lists them: Osservatorio Vesuviano magnitudes throughout (its own catalogue for 2022 and 2023,
# the INGV event service from 2024). The event service alone gives the national bulletin magnitudes until 2023, usually 0.8 lower,
# and would miss the 4.2 of 27 September and the 4.0 of 2 October 2023.
d = json.load(open(R / "site/data.json")); T0 = dt.datetime(2000, 1, 1)
cat = lambda c: pd.DataFrame({"t": [T0 + dt.timedelta(minutes=x) for x in c["t"]], "mag": np.array(c["mag"]) / 100})
ov, ev = cat(d["ov"]), cat(d["catalogues"]["ingv"])
q = pd.concat([ov[ov.t < "2024-01-01"], ev[ev.t >= "2024-01-01"]], ignore_index=True)
rng = np.random.default_rng(7)
def shifted(stat, idx, n):
    return np.array([stat((idx + k) % n) for k in rng.integers(30, n - 30, 5000)])
for mmin, start in ((4.0, "2023-06-01"), (3.5, "2023-01-01"), (3.0, "2022-01-01")):
    per = pct.loc[start:"2026-12-27"]; days = pd.DatetimeIndex(sorted(set(q[(q.mag >= mmin) & (q.t >= start)].t.dt.normalize())))
    days = days[~((days.month == 2) & (days.day == 29))]; idx = per.index.get_indexer(days); idx = idx[idx >= 0]; n = len(per)
    print(f"\n=== Md >= {mmin}: {len(idx)} quake days, {start} to 2026-12-27 ===")
    for k in ("rain", "pmean", "pmin", "pdrop", "gust", "wave"):
        col = per[k].values; base = np.nanmean(col); obs = np.nanmean(col[idx]); sims = shifted(lambda ii: np.nanmean(col[ii]), idx, n)
        p = np.mean(np.abs(sims - np.mean(sims)) >= abs(obs - np.mean(sims)))
        print(f"{k:6s}: quake days {obs:.2f} | all days {base:.2f} | p {p:.3f}" + ("   (exploratory)" if k == "gust" else ""))
    # matching
    for a, b in (("rain", "pmean"), ("wave", "rain")):
        third = pd.qcut(per[b], 3, labels=False); base_t = per[a].groupby(third).transform("mean").values; diff = per[a].values - base_t
        obs = np.nanmean(diff[idx]); sims = shifted(lambda ii: np.nanmean(diff[ii]), idx, n); p = np.mean(np.abs(sims - np.mean(sims)) >= abs(obs - np.mean(sims)))
        raw = np.nanmean(per[a].values[idx]) - np.nanmean(per[a].values)
        print(f"{a} within thirds of {b}: difference {obs:+.2f} (unmatched {raw:+.2f}) | p {p:.3f}")
