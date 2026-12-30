"""Did the quakes deepen within each zone, or did the mix shift towards the deeper west zone?

Same data as the story: the detailed catalogue of Tan and colleagues (January 2022 to 20 March 2025), magnitude 0 or more,
split into the site's three zones by the boundaries in site/data.json. The story compares the first half of 2022 with the
second half of 2024; so does this test. Usage, from the project folder: python -I depth/depth_by_zone.py
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd

R = Path(__file__).resolve().parents[1]
d = json.load(open(R / "site/data.json"))
c = d["catalogues"]["tan"]
T0 = pd.Timestamp("2000-01-01")
q = pd.DataFrame({"time": T0 + pd.to_timedelta(np.array(c["t"]), unit="min"), "lat": np.array(c["lat"]) / 1e4,
                  "lon": np.array(c["lon"]) / 1e4, "dep": np.array(c["dep"]) / (1000 if d.get("depUnit") == "m" else 100), "mag": np.array(c["mag"]) / 100})
q["x"] = (q.lon - 14.1212) * 84.2; q["y"] = (q.lat - 40.8213) * 111.2
az = (np.degrees(np.arctan2(q.x, q.y)) + 360) % 360
B = d["zones"]["bounds"]; NAMES = d["zones"]["names"]
q["z"] = 0
for i in range(3):  # the same rule as zoneOf in story.js
    lo, hi = B[(i + 2) % 3], B[i]
    q.loc[((az >= lo) & (az < hi)) if lo < hi else ((az >= lo) | (az < hi)), "z"] = i
q["half"] = q.time.dt.year.astype(str) + "H" + np.where(q.time.dt.month > 6, "2", "1")
q["day"] = q.time.dt.floor("D")

def wmedian(v, w):
    o = np.argsort(v); v, w = v[o], w[o]; cw = np.cumsum(w)
    return v[np.searchsorted(cw, cw[-1] / 2)]

def reweight(src, target_shares):
    """Weights that give the src quakes the zone shares of another period."""
    s = src.z.value_counts(normalize=True)
    return src.z.map(lambda z: target_shares[z] / s[z]).values

def run(q, label, nboot=2000):
    print(f"\n===== {label}: {len(q)} quakes =====")
    tab = q.pivot_table(index="half", columns="z", values="dep", aggfunc=["size", "median"])
    tab["all", "n"] = q.groupby("half").size(); tab["all", "median"] = q.groupby("half").dep.median()
    tab["west share", ""] = q[q.z == 2].groupby("half").size() / q.groupby("half").size()
    print(tab.round(2).rename(columns=dict(enumerate(NAMES)), level=1).to_string())
    a, b = q[q.half == "2022H1"], q[q.half == "2024H2"]
    sa, sb = a.z.value_counts(normalize=True), b.z.value_counts(normalize=True)
    m_a, m_b = a.dep.median(), b.dep.median()
    mix_only = wmedian(a.dep.values, reweight(a, sb))  # 2022 depths in each zone, 2024 mix of zones
    within_only = wmedian(b.dep.values, reweight(b, sa))  # 2024 depths in each zone, 2022 mix of zones
    print(f"median depth 2022H1 {m_a:.2f} km, 2024H2 {m_b:.2f} km, change {m_b - m_a:+.2f}")
    print(f"  with 2022H1 depths in each zone but the 2024H2 mix of zones: {mix_only:.2f} km ({mix_only - m_a:+.2f})")
    print(f"  with 2024H2 depths in each zone but the 2022H1 mix of zones: {within_only:.2f} km ({within_only - m_a:+.2f})")
    print(f"  zone shares 2022H1 {dict(sa.sort_index().round(3))}, 2024H2 {dict(sb.sort_index().round(3))}")
    # the same split on means, where the two parts add up exactly
    za = a.groupby("z").dep.mean(); zb = b.groupby("z").dep.mean()
    within = ((sa + sb) / 2 * (zb - za)).sum(); mix = ((sb - sa) * (za + zb) / 2).sum()
    print(f"mean depth change {b.dep.mean() - a.dep.mean():+.3f} km = within zones {within:+.3f} + mix of zones {mix:+.3f}")
    # uncertainty: quakes come in swarms, so resample whole days, separately in each half-year
    rng = np.random.default_rng(0)
    ga, gb = [g for _, g in a.groupby("day")], [g for _, g in b.groupby("day")]
    boots = []
    for _ in range(nboot):
        A = pd.concat([ga[k] for k in rng.integers(0, len(ga), len(ga))])
        Bq = pd.concat([gb[k] for k in rng.integers(0, len(gb), len(gb))])
        row = [Bq.dep.median() - A.dep.median(),
               wmedian(Bq.dep.values, reweight(Bq, A.z.value_counts(normalize=True))) - A.dep.median()]
        row += [Bq[Bq.z == i].dep.median() - A[A.z == i].dep.median() for i in range(3)]
        boots.append(row)
    boots = np.array(boots)
    names = ["all quakes", "within zones (2022H1 mix)"] + [f"zone {n}" for n in NAMES]
    point = [m_b - m_a, within_only - m_a] + [b[b.z == i].dep.median() - a[a.z == i].dep.median() for i in range(3)]
    print("change in median depth, 2022H1 to 2024H2, with 95% interval from resampling days:")
    for n, p, col in zip(names, point, boots.T):
        print(f"  {n:28s} {p:+.2f} km  [{np.nanpercentile(col, 2.5):+.2f}, {np.nanpercentile(col, 97.5):+.2f}]")

run(q[q.mag >= 0], "magnitude 0 or more, as in the story")
# small deep quakes are harder to record than small shallow ones; if the network found more of them over time,
# the catalogue would deepen with no change underground. Above magnitude 1 the catalogue is close to complete.
run(q[q.mag >= 1], "magnitude 1 or more, check against changes in detection")
