"""Are the largest Campi Flegrei quakes bunched in late spring and summer? Usage: python season_big.py"""
import numpy as np, pandas as pd
rng = np.random.default_rng(3)
ing = pd.read_csv('out/ingv_zones.csv', parse_dates=['time'])
tan = pd.read_csv('out/tan_zones.csv', parse_dates=['time'])
A, B = pd.Timestamp('2024-01-01'), pd.Timestamp('2026-12-26')   # Observatory magnitudes in the INGV service from 2024
i24 = ing[(ing.time >= A) & (ing.time < B)].copy()
doy = lambda t: t.dt.dayofyear.values

def maxwin(d, w):
    d = np.sort(d); dd = np.concatenate([d, d + 365])
    return max(np.searchsorted(dd, x + w, 'left') - k for k, x in enumerate(d))
def rayleigh(d):
    a = 2 * np.pi * d / 365.25; R = np.hypot(np.cos(a).sum(), np.sin(a).sum()) / len(a); n = len(a)
    z = n * R**2; p = np.exp(-z) * (1 + (2*z - z**2) / (4*n) - (24*z - 132*z**2 + 76*z**3 - 9*z**4) / (288*n**2))
    mean = (np.degrees(np.arctan2(np.sin(a).sum(), np.cos(a).sum())) % 360) / 360 * 365.25
    return R, min(1, p), (pd.Timestamp('2001-01-01') + pd.Timedelta(days=int(mean))).strftime('%d %b')

pool = i24[i24.mag >= 1.5]
print(f'INGV 2024 to 2026: {len(pool)} quakes of Md 1.5 or more (the pool for the shuffle test)')
for thr in [4.0, 3.5]:
    big = i24[i24.mag >= thr].copy()
    big = big.sort_values('mag', ascending=False).drop_duplicates(big.time.dt.date.astype(str) if False else None) if False else big
    # one quake per day (the largest), so a swarm counts once
    big = big.assign(day=big.time.dt.date).sort_values('mag', ascending=False).drop_duplicates('day')
    d = doy(big.time); n = len(d)
    print(f'\n== Md {thr} or more: {n} days with one; months {np.bincount(big.time.dt.month, minlength=13)[1:].tolist()}')
    R, p, mean = rayleigh(d); print(f'  Rayleigh: R {R:.2f}, p {p:.3f}, mean date {mean}')
    for w in [61, 92, 122]:
        obs = maxwin(d, w)
        uni = np.array([maxwin(rng.integers(1, 366, n), w) for _ in range(20000)])
        pd_days = pool.assign(day=pool.time.dt.date).drop_duplicates('day')   # shuffle: which active days carry the big ones
        sh = np.array([maxwin(doy(pd_days.time.sample(n, random_state=int(s))), w) for s in rng.integers(0, 2**31, 4000)])
        print(f'  busiest {w}-day stretch of the calendar holds {obs} of {n}: chance with even timing {np.mean(uni >= obs):.3f}, '
              f'with the timing of all active days {np.mean(sh >= obs):.3f}')
    mj = big.time.dt.month.isin([5, 6, 7]).sum()
    act = pool.assign(day=pool.time.dt.date).drop_duplicates('day')
    share = act.time.dt.month.isin([5, 6, 7]).mean()
    from scipy.stats import binomtest
    print(f'  May to July: {mj} of {n}; share of all active days in May to July {share:.2f}; binomial p (fixed window, not corrected for choosing it) {binomtest(mj, n, share, alternative="greater").pvalue:.4f}')

# all quakes by calendar month, 2024 to 2026, per year covered
print('\nQuakes of Md 1.5 or more per month of the year, 2024 to 2026 (sum over years):', pool.groupby(pool.time.dt.month).size().reindex(range(1, 13), fill_value=0).tolist())
print('Detailed catalogue ML>=1, by month (Jan 2022 to Mar 2025):', tan[tan.mag >= 1].groupby(tan.time.dt.month).size().reindex(range(1, 13)).tolist())

# the strong-quake set used on the page: detailed catalogue in 2022-2023, Observatory magnitudes from 2024
s1 = tan[(tan.time < A) & (tan.mag >= 3)][['time', 'mag']]; s2 = i24[i24.mag >= 3][['time', 'mag']]
S = pd.concat([s1, s2]); S = S.assign(day=S.time.dt.date).sort_values('mag', ascending=False).drop_duplicates('day')
warm = S.time.dt.month.isin(range(4, 10)).sum()
print(f'\nDays with a quake of magnitude 3 or more, 2022 to 2026: {len(S)}, of them April to September {warm}')
p1 = tan[(tan.time < A) & (tan.mag >= 1.5)]; p2 = i24[i24.mag >= 1.5]
P = pd.concat([p1[['time']], p2[['time']]]); P = P.assign(day=P.time.dt.date).drop_duplicates('day')
shw = np.array([P.time.sample(len(S), random_state=int(s)).dt.month.isin(range(4, 10)).sum() for s in rng.integers(0, 2**31, 20000)])
print(f'  share of all active days in April to September {P.time.dt.month.isin(range(4, 10)).mean():.2f}; chance of {warm} or more with that timing {np.mean(shw >= warm):.3f}')
print('  by year (days, of them Apr-Sep):', S.groupby(S.time.dt.year).apply(lambda g: (len(g), int(g.time.dt.month.isin(range(4, 10)).sum()))).to_dict())
