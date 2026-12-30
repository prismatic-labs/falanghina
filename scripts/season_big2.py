"""Seasonal bunching of the largest quakes, against a null that keeps each year's own clustering."""
import warnings; warnings.filterwarnings('ignore')
import numpy as np, pandas as pd
rng = np.random.default_rng(5)
def R_of(d):
    a = 2 * np.pi * d / 365.25; return np.hypot(np.cos(a).sum(), np.sin(a).sum()) / len(a)
def mean_date(d):
    a = 2 * np.pi * d / 365.25; m = (np.degrees(np.arctan2(np.sin(a).sum(), np.cos(a).sum())) % 360) / 360 * 365.25
    return (pd.Timestamp('2001-01-01') + pd.Timedelta(days=int(m))).strftime('%d %b')
def rotation_test(t, nsim=20000):
    """Rotate each calendar year's quakes by its own random offset: keeps the bunching within a year, breaks the alignment between years."""
    d = t.dt.day_of_year.values.astype(float); y = t.dt.year.values; ys = np.unique(y)
    obs = R_of(d); cnt = 0
    for _ in range(nsim):
        off = dict(zip(ys, rng.uniform(0, 365.25, len(ys))))
        cnt += R_of((d + np.array([off[v] for v in y])) % 365.25) >= obs
    return obs, cnt / nsim, mean_date(d), len(ys)
def one_per_day(df):
    return df.assign(day=df.time.dt.date).sort_values('mag', ascending=False).drop_duplicates('day')
ing = pd.read_csv('out/ingv_zones.csv', parse_dates=['time'])
i24 = ing[(ing.time >= '2024-01-01') & (ing.time < '2026-12-26')]
for thr in [4.0, 3.5]:
    b = one_per_day(i24[i24.mag >= thr]); R, p, m, ny = rotation_test(b.time)
    print(f'INGV 2024-2026, Md>={thr}: {len(b)} days, R {R:.2f}, mean date {m}, chance with each year rotated at random {p:.3f} ({ny} years)')
sth = pd.read_csv('out/sth.csv', parse_dates=['time'])
mcol = [c for c in sth.columns if c.lower() in ('md', 'mag')][0]
for thr in [2.0, 2.5]:
    b = one_per_day(sth[(sth.time >= '2005-01-01') & (sth[mcol] >= thr)].rename(columns={mcol: 'mag'}))
    R, p, m, ny = rotation_test(b.time)
    print(f'STH station 2005-2021, Md>={thr}: {len(b)} days, months {np.bincount(b.time.dt.month, minlength=13)[1:].tolist()}, R {R:.2f}, mean date {m}, chance {p:.3f} ({ny} years)')
i18 = ing[(ing.time >= '2018-01-01') & (ing.time < '2024-01-01')]
for thr in [2.0, 2.5]:
    b = one_per_day(i18[i18.mag >= thr]); R, p, m, ny = rotation_test(b.time)
    print(f'INGV 2018-2023 (bulletin magnitudes), M>={thr}: {len(b)} days, months {np.bincount(b.time.dt.month, minlength=13)[1:].tolist()}, R {R:.2f}, mean date {m}, chance {p:.3f}')
