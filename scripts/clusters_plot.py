import json, numpy as np, pandas as pd, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
d = json.load(open('site/data.json')); T0 = pd.Timestamp('2000-01-01')
def cat(k):
    c = d['catalogues'][k]
    df = pd.DataFrame({'t': np.array(c['t']), 'lat': np.array(c['lat'])/1e4, 'lon': np.array(c['lon'])/1e4, 'dep': np.array(c['dep'])/(1000 if d.get('depUnit') == 'm' else 100), 'mag': np.array(c['mag'])/100})
    df['time'] = T0 + pd.to_timedelta(df.t, unit='min'); df['x']=(df.lon-14.1212)*84.2; df['y']=(df.lat-40.8213)*111.2
    return df
tan, ing = cat('tan'), cat('ingv')
fig, axs = plt.subplots(1, 3, figsize=(18, 6.4))
for ax, (nm, df, extra) in zip(axs, [('Detailed 2022 to Mar 2025', tan, None), ('INGV 2018 to Mar 2025', ing[ing.time <= tan.time.max()], None), ('INGV after Mar 2025', ing[ing.time > tan.time.max()], None)]):
    ax.scatter(df.x, df.y, s=1, c='#C4C6C8', alpha=.4)
    s = df[df.mag >= 2.5]
    sc = ax.scatter(s.x, s.y, s=(s.mag-2)*40, c=s.dep, cmap='viridis_r', vmin=0, vmax=4, edgecolor='k', marker='D')
    ax.set_title(f'{nm}: {len(s)} of M>=2.5'); ax.set_xlim(-5,5); ax.set_ylim(-4,4); ax.set_aspect('equal'); ax.grid(alpha=.3)
    ax.plot(0,0,'r+', ms=12)
plt.colorbar(sc, ax=axs, label='depth km')
plt.savefig('out/fig/clusters_raw.png', dpi=80)
