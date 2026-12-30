"""Do the strong-quake clusters at Campi Flegrei behave differently? Usage: python clusters.py"""
import json, numpy as np, pandas as pd
from sklearn.cluster import KMeans
d = json.load(open('site/data.json')); T0 = pd.Timestamp('2000-01-01')
def cat(k):
    c = d['catalogues'][k]
    df = pd.DataFrame({'t': np.array(c['t']), 'lat': np.array(c['lat'])/1e4, 'lon': np.array(c['lon'])/1e4, 'dep': np.array(c['dep'])/(1000 if d.get('depUnit') == 'm' else 100), 'mag': np.array(c['mag'])/100})
    df['time'] = T0 + pd.to_timedelta(df.t, unit='min'); df['x']=(df.lon-14.1212)*84.2; df['y']=(df.lat-40.8213)*111.2
    df['r'] = np.hypot(df.x, df.y); df['az'] = (np.degrees(np.arctan2(df.x, df.y)) + 360) % 360
    return df
tan, ing = cat('tan'), cat('ingv')
tan_end = tan.time.max()
s = tan[tan.mag >= 2.5]
km = KMeans(3, n_init=50, random_state=0).fit(s[['x','y']].values)
cen = km.cluster_centers_; caz = (np.degrees(np.arctan2(cen[:,0], cen[:,1])) + 360) % 360
order = np.argsort(caz); caz = caz[order]; cen = cen[order]
print('centres (x,y km), azimuth:', [(np.round(c,2).tolist(), round(a)) for c, a in zip(cen, caz)])
bounds = [(caz[i] + caz[(i+1) % 3] + (360 if i == 2 else 0)) / 2 % 360 for i in range(3)]
print('sector boundaries', np.round(bounds, 1))
def zone(az):
    z = np.zeros(len(az), int)
    for i in range(3):
        lo, hi = bounds[i-1], bounds[i]
        m = ((az >= lo) & (az < hi)) if lo < hi else ((az >= lo) | (az < hi))
        z[m] = i
    return z
tan['z'] = zone(tan.az.values); ing['z'] = zone(ing.az.values)
names = {}
for i in range(3):
    names[i] = f'Z{i} az {caz[i]:.0f}'
tan.to_csv('out/tan_zones.csv', index=False); ing.to_csv('out/ingv_zones.csv', index=False)
json.dump({'bounds': [float(b) for b in bounds], 'caz': [float(a) for a in caz], 'cen': cen.tolist()}, open('out/zones.json', 'w'))

def bval(m, mc):
    m = m[m >= mc]; return np.log10(np.e) / (m.mean() - (mc - 0.005)), len(m)
print('\n=== Detailed catalogue, Jan 2022 to Mar 2025, ML>=0 ===')
t0 = tan[tan.mag >= 0]
for i in range(3):
    z = t0[t0.z == i]
    b5, n5 = bval(z.mag.values, 0.5); b1, n1 = bval(z.mag.values, 1.0)
    st = z[z.mag >= 2.5]
    daily = z.set_index('time').resample('D').size()
    top = np.sort(daily.values)[::-1]; share_top5 = top[:max(1, int(len(top)*0.05))].sum() / top.sum()
    print(f'{names[i]}: n {len(z)}, ML>=2.5 {len(st)}, ML>=3 {(z.mag>=3).sum()}, max {z.mag.max():.2f}, '
          f'b(Mc0.5) {b5:.2f} n{n5}, b(Mc1.0) {b1:.2f} n{n1}, depth median all {z.dep.median():.2f} [IQR {z.dep.quantile(.25):.2f}-{z.dep.quantile(.75):.2f}], '
          f'strong {st.dep.median():.2f}, r median {z.r.median():.2f}, top5% days hold {share_top5:.0%} of quakes')
# bootstrap b-value differences
rng = np.random.default_rng(1)
mags = {i: t0[(t0.z == i) & (t0.mag >= 0.5)].mag.values for i in range(3)}
for i in range(3):
    bs = [bval(rng.choice(mags[i], len(mags[i])), 0.5)[0] for _ in range(500)]
    print(f'  {names[i]} b 95% CI {np.percentile(bs, 2.5):.2f} to {np.percentile(bs, 97.5):.2f}')

print('\n--- yearly counts (detailed to Mar 2025, then INGV Md>=2.5 after) ---')
for i in range(3):
    z = t0[t0.z == i]
    y_all = z.groupby(z.time.dt.year).size().to_dict()
    y_s = z[z.mag >= 2.5].groupby(z.time.dt.year).size().to_dict()
    zi = ing[(ing.z == i) & (ing.time > tan_end) & (ing.mag >= 2.5)]
    print(f'{names[i]}: all {y_all} | ML>=2.5 {y_s} | INGV Md>=2.5 after Mar 2025 {zi.groupby(zi.time.dt.year).size().to_dict()}, max {zi.mag.max() if len(zi) else None}')
print('\n--- median depth by half-year (detailed) ---')
t0 = t0.assign(h=t0.time.dt.year.astype(str) + 'H' + ((t0.time.dt.month > 6) + 1).astype(str))
print(t0.pivot_table(index='h', columns='z', values='dep', aggfunc='median').round(2).rename(columns=names))
print(t0.pivot_table(index='h', columns='z', values='mag', aggfunc='size').rename(columns=names))

print('\n--- do the zones fire together? correlation of log(1+daily count), detailed ---')
dd = t0.groupby([t0.time.dt.floor('D'), 'z']).size().unstack(fill_value=0)
dd = dd.reindex(pd.date_range(dd.index.min(), dd.index.max()), fill_value=0)
print(np.log1p(dd).corr().round(2).rename(index=names, columns=names))
# after removing the slow trend (90-day rolling mean)
l = np.log1p(dd); r = l - l.rolling(91, center=True, min_periods=30).mean()
print('detrended:'); print(r.corr().round(2).rename(index=names, columns=names))
dd.to_csv('out/tan_zone_daily.csv')

print('\n--- INGV whole record, Md>=2.5 by zone ---')
for i in range(3):
    z = ing[(ing.z == i) & (ing.mag >= 2.5)]
    print(f'{names[i]}: n {len(z)}, max {z.mag.max():.1f}, median depth {z.dep.median():.2f}, by year {z.groupby(z.time.dt.year).size().to_dict()}')
print('\nINGV Md>=4 events:')
print(ing[ing.mag >= 4][['time','mag','dep','x','y','r','az','z']].round(2).to_string())
print('\nDetailed ML>=3.5 events:')
print(tan[tan.mag >= 3.5][['time','mag','dep','x','y','r','az','z']].round(2).to_string())
