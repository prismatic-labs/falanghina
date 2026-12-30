"""Inside the new phase (2024 to 2026): are quakes in late spring and summer bigger on the whole than at other times?"""
import warnings; warnings.filterwarnings('ignore')
import numpy as np, pandas as pd
rng = np.random.default_rng(11)
ing = pd.read_csv('out/ingv_zones.csv', parse_dates=['time']); tan = pd.read_csv('out/tan_zones.csv', parse_dates=['time'])
def bval(m, mc, dm):
    m = m[m >= mc - 1e-9]; return np.log10(np.e) / (m.mean() - (mc - dm / 2)), len(m)
# when did the phase change? size mix and depth by half-year, detailed catalogue
t0 = tan[tan.mag >= 0.5]
h = t0.time.dt.year.astype(str) + np.where(t0.time.dt.month <= 6, ' H1', ' H2')
print('Detailed catalogue by half-year: b-value (ML>=0.5), median depth, largest')
for k, g in t0.groupby(h):
    print(f'  {k}: b {bval(g.mag.values, 0.5, 0.01)[0]:.2f}  n {len(g)}  depth {g.dep.median():.2f}  max {g.mag.max():.2f}')
i24 = ing[(ing.time >= '2024-01-01') & (ing.time < '2026-12-26')]
print('\nINGV Md, 2024 to 2026, events by magnitude bin:', np.histogram(i24.mag, bins=np.arange(0.0, 5.01, 0.5))[0].tolist())
for mc in [1.0, 1.5]:
    m = i24[i24.mag >= mc - 1e-9]
    d = m.time.dt.day_of_year.values; y = m.time.dt.year.values; mags = m.mag.values
    summer = (d >= 121) & (d < 213)  # 1 May to 31 July
    bs, ns = bval(mags[summer], mc, 0.1); bo, no = bval(mags[~summer], mc, 0.1)
    obs = bo - bs
    # null: each year gets its own randomly placed 92-day 'summer'; keeps each year's bursts intact
    ys = np.unique(y); null = []
    for _ in range(5000):
        st = dict(zip(ys, rng.integers(1, 366, len(ys))))
        s0 = np.array([st[v] for v in y]); inwin = ((d - s0) % 365) < 92
        if inwin.sum() < 20 or (~inwin).sum() < 20: continue
        null.append(bval(mags[~inwin], mc, 0.1)[0] - bval(mags[inwin], mc, 0.1)[0])
    null = np.array(null)
    print(f'\nMd >= {mc}: May to July b {bs:.2f} (n {ns}), rest of the year b {bo:.2f} (n {no}); difference {obs:.2f}; '
          f'share of randomly placed windows with a difference this large {np.mean(null >= obs):.3f}')
    for yr in ys:
        sel = y == yr
        if sel.sum() > 30:
            a = bval(mags[sel & summer], mc, 0.1); b = bval(mags[sel & ~summer], mc, 0.1)
            print(f'   {yr}: May-Jul b {a[0]:.2f} (n {a[1]}), rest b {b[0]:.2f} (n {b[1]})')
# the detailed catalogue: summer 2024 against the rest of its record from 2024 on (one summer only)
t24 = tan[(tan.time >= '2024-01-01') & (tan.mag >= 0.5)]
sm = t24.time.dt.month.isin([5, 6, 7])
print(f'\nDetailed catalogue 2024 to Mar 2025, ML>=0.5: May-Jul 2024 b {bval(t24[sm].mag.values, 0.5, 0.01)[0]:.2f} (n {sm.sum()}), rest b {bval(t24[~sm].mag.values, 0.5, 0.01)[0]:.2f} (n {(~sm).sum()})')
